'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AuthModal from '@/components/AuthModal';
import SavedHostelsCart from '@/components/SavedHostelsCart';
import StudentBookingsCart from '@/components/StudentBookingsCart';
import FaIcon from '@/components/FaIcon';
import { useAuth } from '@/lib/auth-context';

const ADMIN_EMAILS = [
  'hostelconnectuganda@gmail.com',
  'faridzimula602@gmail.com',
  'bongolealvin24@gmail.com',
  'wakhunguben4@gmail.com',
];

const ROLE_LABEL: Record<string, string> = {
  student: 'Student',
  custodian: 'Custodian',
  broker: 'Campus Broker',
  admin: 'Administrator',
};

type SheetKind = null | 'edit' | 'privacy';

export default function ProfilePage() {
  const router = useRouter();
  const { currentUser, logout, updateUserProfile } = useAuth();

  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [sheet, setSheet] = useState<SheetKind>(null);
  const [savedCount, setSavedCount] = useState(0);
  const [bookingsCount, setBookingsCount] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  // Edit profile form
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editBusiness, setEditBusiness] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const role = currentUser?.role || 'student';
  const isSeller = role === 'custodian' || role === 'broker';
  const isAdmin = Boolean(
    currentUser &&
      (role === 'admin' ||
        ADMIN_EMAILS.includes(String(currentUser.email || '').trim().toLowerCase()))
  );

  const initials = (currentUser?.name || 'HC')
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  // Live counts for Saved & Bookings tiles
  useEffect(() => {
    const shortlistKey = currentUser?.id
      ? `hostel_connect_shortlist_${currentUser.id}`
      : 'hostel_connect_shortlist_guest';

    const refresh = () => {
      try {
        const saved = JSON.parse(localStorage.getItem(shortlistKey) || '[]');
        setSavedCount(Array.isArray(saved) ? saved.length : 0);
      } catch {
        setSavedCount(0);
      }
      try {
        const bookings = JSON.parse(localStorage.getItem('hc_student_bookings_list') || '[]');
        setBookingsCount(Array.isArray(bookings) ? bookings.length : 0);
      } catch {
        setBookingsCount(0);
      }
    };

    refresh();
    window.addEventListener('hc_saved_updated', refresh);
    window.addEventListener('hc_bookings_updated', refresh);
    return () => {
      window.removeEventListener('hc_saved_updated', refresh);
      window.removeEventListener('hc_bookings_updated', refresh);
    };
  }, [currentUser?.id]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const openAuth = (mode: 'login' | 'register') => {
    setAuthMode(mode);
    setIsAuthOpen(true);
  };

  const openEdit = () => {
    if (!currentUser) return openAuth('login');
    setEditName(currentUser.name || '');
    setEditPhone(currentUser.phone || '');
    setEditBusiness(currentUser.businessName || '');
    setSheet('edit');
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await updateUserProfile({
      name: editName,
      phone: editPhone,
      ...(isSeller ? { businessName: editBusiness } : {}),
    });
    setSaving(false);
    if (res.success) {
      setSheet(null);
      showToast('Profile updated');
    } else {
      showToast(res.error || 'Could not update profile');
    }
  };

  const handleAvatarUpload = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const up = await fetch('/api/v1/upload', { method: 'POST', body: fd });
      const data = await up.json();
      if (!data?.success || !data.url) throw new Error(data?.error || 'Upload failed');
      const res = await updateUserProfile({ avatarUrl: data.url });
      showToast(res.success ? 'Profile photo updated' : res.error || 'Could not save photo');
    } catch (err: any) {
      showToast(err?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleShare = async () => {
    const shareData = {
      title: 'Hostel Connect Uganda',
      text: 'Find verified student hostels near your campus on Hostel Connect Uganda.',
      url: typeof window !== 'undefined' ? window.location.origin : '',
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareData.url);
        showToast('App link copied');
      }
    } catch {
      // user cancelled share
    }
  };

  const openSaved = () => {
    if (savedCount === 0) {
      showToast('No saved hostels yet — tap ♥ on any hostel');
      return;
    }
    window.dispatchEvent(new Event('hc_open_saved'));
  };

  const openBookings = () => {
    if (!currentUser) return openAuth('login');
    if (bookingsCount === 0) {
      showToast('No bookings yet — book a room to see it here');
      return;
    }
    window.dispatchEvent(new Event('hc_open_bookings'));
  };

  // Role-aware portal card (List/Upload Hostel shown ONLY to brokers; Admin Panel for admins)
  const hostCard = isAdmin
    ? {
        title: 'Admin Panel',
        subtitle: 'Approve listings, manage users, payments and reports.',
        href: '/admin',
        icon: 'fa-solid fa-shield-halved',
      }
    : role === 'broker'
      ? {
          title: 'Upload a Hostel',
          subtitle: 'Add a new hostel with photos, rooms, pricing and location details.',
          href: '/seller?tab=add',
          icon: 'fa-solid fa-circle-plus',
        }
      : role === 'custodian'
        ? {
            title: 'Custodian Portal',
            subtitle: 'Manage your hostel availability, rooms and student leads.',
            href: '/seller',
            icon: 'fa-solid fa-hotel',
          }
        : null;

  // Second tile (role aware)
  const secondTile = isSeller || isAdmin
    ? {
        label: isAdmin ? 'Admin Panel' : 'My Listings',
        icon: isAdmin ? 'fa-solid fa-chart-line' : 'fa-solid fa-building',
        onClick: () => router.push(isAdmin ? '/admin' : '/seller'),
        badge: null as number | null,
      }
    : {
        label: 'My Bookings',
        icon: 'fa-solid fa-calendar-check',
        onClick: openBookings,
        badge: bookingsCount || null,
      };

  const MenuRow = ({
    icon,
    label,
    onClick,
    href,
    danger,
  }: {
    icon: string;
    label: string;
    onClick?: () => void;
    href?: string;
    danger?: boolean;
  }) => {
    const inner = (
      <>
        <span className="w-7 flex items-center justify-center shrink-0">
          <FaIcon
            icon={icon}
            className={`text-[19px] ${danger ? 'text-rose-600' : 'text-slate-800'}`}
          />
        </span>
        <span
          className={`flex-1 text-left text-[15px] ${danger ? 'text-rose-600 font-medium' : 'text-slate-900'}`}
        >
          {label}
        </span>
        {!danger && <FaIcon icon="fa-solid fa-chevron-right" className="text-xs text-slate-400" />}
      </>
    );
    const cls =
      'w-full flex items-center gap-4 py-4 active:bg-slate-50 transition rounded-lg';
    return href ? (
      <Link href={href} className={cls}>
        {inner}
      </Link>
    ) : (
      <button type="button" onClick={onClick} className={cls}>
        {inner}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-white md:bg-[#f7f8fc] flex flex-col font-sans">
      {/* Desktop navbar */}
      <div className="hidden md:block">
        <Navbar onOpenAuth={(mode) => openAuth(mode || 'login')} />
      </div>

      {/* Hidden drawer instances so tiles can open Saved & Bookings */}
      <div className="contents">
        <SavedHostelsCart hideTrigger />
        <StudentBookingsCart hideTrigger />
      </div>

      <main
        className="flex-1 w-full max-w-xl mx-auto px-5 pb-10"
        style={{ paddingTop: 'calc(0.75rem + env(safe-area-inset-top))' }}
      >
        {/* Header: bell (left) • centered Profile title • Hostel Connect logo (right) */}
        <div className="grid grid-cols-[44px_1fr_44px] items-center mb-5 md:pt-4">
          <button
            type="button"
            onClick={() => showToast("You're all caught up — no new notifications")}
            aria-label="Notifications"
            className="w-11 h-11 rounded-full bg-[#0f3a98] hover:bg-[#0a2666] shadow-sm flex items-center justify-center active:scale-95 transition"
          >
            <FaIcon icon="fa-solid fa-bell" className="text-[17px] text-white" />
          </button>

          <h1 className="text-center text-[26px] font-semibold text-slate-900 tracking-tight">
            Profile
          </h1>

          <Link href="/" aria-label="Hostel Connect home" className="justify-self-end">
            <img
              src="/icons/icon-192x192.png"
              alt="Hostel Connect"
              className="w-11 h-11 rounded-full object-contain"
            />
          </Link>
        </div>

        {/* Identity card */}
        {currentUser ? (
          <button
            type="button"
            onClick={openEdit}
            className="w-full bg-white rounded-3xl shadow-[0_6px_24px_rgba(15,23,42,0.08)] border border-slate-100 py-8 px-6 flex flex-col items-center text-center active:scale-[0.99] transition"
          >
            <div className="relative">
              <div className="w-[104px] h-[104px] rounded-full bg-[#e8effc] overflow-hidden flex items-center justify-center">
                {currentUser.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-[40px] font-semibold text-[#0f3a98]">{initials}</span>
                )}
              </div>
              {currentUser.isVerified && (
                <span className="absolute bottom-1 right-1 w-7 h-7 rounded-full bg-[#0f3a98] border-[3px] border-white flex items-center justify-center">
                  <FaIcon icon="fa-solid fa-check" className="text-[10px] text-white" />
                </span>
              )}
            </div>
            <h2 className="mt-4 text-[26px] font-semibold text-slate-900 leading-tight">
              {currentUser.name}
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              {ROLE_LABEL[role] || 'Member'}
              {currentUser.university ? ` • ${currentUser.university}` : ''}
            </p>
          </button>
        ) : (
          <div className="w-full bg-white rounded-3xl shadow-[0_6px_24px_rgba(15,23,42,0.08)] border border-slate-100 py-8 px-6 flex flex-col items-center text-center">
            <div className="w-[104px] h-[104px] rounded-full bg-[#0f3a98] flex items-center justify-center shadow-sm">
              <FaIcon icon="fa-solid fa-user" className="text-[38px] text-white" />
            </div>
            <h2 className="mt-4 text-[24px] font-semibold text-slate-900">Guest</h2>
            <p className="text-sm text-slate-500 mt-1 max-w-xs">
              Log in to save hostels, book rooms and track your bookings.
            </p>
            <div className="grid grid-cols-2 gap-2.5 w-full mt-5">
              <button
                type="button"
                onClick={() => openAuth('login')}
                className="h-11 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] text-white text-sm font-semibold transition active:scale-95"
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => openAuth('register')}
                className="h-11 rounded-xl border border-slate-300 text-slate-900 text-sm font-semibold hover:bg-slate-50 transition active:scale-95"
              >
                Sign up
              </button>
            </div>
          </div>
        )}

        {/* Two feature tiles */}
        <div className="grid grid-cols-2 gap-3.5 mt-4">
          <button
            type="button"
            onClick={openSaved}
            className="relative bg-white rounded-3xl shadow-[0_6px_24px_rgba(15,23,42,0.08)] border border-slate-100 pt-7 pb-5 px-3 flex flex-col items-center gap-3 active:scale-[0.98] transition"
          >
            {savedCount > 0 && (
              <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-[#0f3a98] text-white text-[10px] font-bold">
                {savedCount}
              </span>
            )}
            <div className="w-20 h-20 rounded-full bg-red-600 flex items-center justify-center shadow-sm">
              <FaIcon icon="fa-solid fa-heart" className="text-[34px] text-white" />
            </div>
            <span className="text-[15px] font-medium text-slate-900">Saved Hostels</span>
          </button>

          <button
            type="button"
            onClick={secondTile.onClick}
            className="relative bg-white rounded-3xl shadow-[0_6px_24px_rgba(15,23,42,0.08)] border border-slate-100 pt-7 pb-5 px-3 flex flex-col items-center gap-3 active:scale-[0.98] transition"
          >
            {secondTile.badge && (
              <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-[#0f3a98] text-white text-[10px] font-bold">
                {secondTile.badge}
              </span>
            )}
            <div className="w-20 h-20 rounded-full bg-[#0f3a98] flex items-center justify-center shadow-sm">
              <FaIcon icon={secondTile.icon} className="text-[32px] text-[#ffbe00]" />
            </div>
            <span className="text-[15px] font-medium text-slate-900">{secondTile.label}</span>
          </button>
        </div>

        {/* Portal / Upload card (only visible to brokers, custodians & admins) */}
        {hostCard && (
          <Link
            href={hostCard.href}
            className="mt-4 bg-white rounded-3xl shadow-[0_6px_24px_rgba(15,23,42,0.08)] border border-slate-100 p-5 flex items-center gap-4 active:scale-[0.99] transition"
          >
            <div className="w-16 h-16 rounded-2xl bg-[#0f3a98] flex items-center justify-center shrink-0">
              <FaIcon icon={hostCard.icon} className="text-[26px] text-[#ffbe00]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-[17px] font-semibold text-slate-900">{hostCard.title}</h3>
              <p className="text-[13px] text-slate-500 leading-snug mt-0.5">{hostCard.subtitle}</p>
            </div>
          </Link>
        )}

        {/* Settings list */}
        <div className="mt-6">
          <MenuRow icon="fa-solid fa-gear" label="Account settings" onClick={openEdit} />
          <MenuRow icon="fa-regular fa-circle-question" label="Get help" href="/contact" />
          <MenuRow icon="fa-regular fa-user" label="View profile" onClick={openEdit} />
          <MenuRow icon="fa-regular fa-hand" label="Privacy" onClick={() => setSheet('privacy')} />
        </div>

        <div className="my-3 h-px bg-slate-200" />

        <div>
          <MenuRow icon="fa-solid fa-magnifying-glass" label="Browse hostels" href="/hostels" />
          {!isSeller && !isAdmin && (
            <MenuRow icon="fa-solid fa-user-plus" label="Refer a custodian" onClick={handleShare} />
          )}
          <MenuRow icon="fa-solid fa-share-nodes" label="Share Hostel Connect" onClick={handleShare} />
          {currentUser && (
            <MenuRow
              icon="fa-solid fa-repeat"
              label="Switch account"
              onClick={() => openAuth('login')}
            />
          )}
          {currentUser ? (
            <MenuRow
              icon="fa-solid fa-arrow-right-from-bracket"
              label="Log out"
              danger
              onClick={() => {
                logout();
                showToast('Logged out');
              }}
            />
          ) : (
            <MenuRow
              icon="fa-solid fa-arrow-right-to-bracket"
              label="Log in"
              onClick={() => openAuth('login')}
            />
          )}
        </div>

        <p className="text-center text-[11px] text-slate-400 mt-8">
          Hostel Connect Uganda • v1.0
        </p>
      </main>

      {/* Edit profile bottom sheet */}
      {sheet === 'edit' && currentUser && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center"
          onClick={() => setSheet(null)}
        >
          <form
            onSubmit={handleSaveProfile}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 space-y-4 animate-in slide-in-from-bottom duration-200"
            style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}
          >
            <div className="w-10 h-1.5 rounded-full bg-slate-200 mx-auto sm:hidden" />
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">Personal information</h3>
              <button
                type="button"
                onClick={() => setSheet(null)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center"
                aria-label="Close"
              >
                <FaIcon icon="fa-solid fa-xmark" className="text-sm text-slate-600" />
              </button>
            </div>

            {/* Avatar changer */}
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-[#e8effc] overflow-hidden flex items-center justify-center shrink-0">
                {currentUser.avatarUrl ? (
                  <img src={currentUser.avatarUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-xl font-semibold text-[#0f3a98]">{initials}</span>
                )}
              </div>
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-60"
              >
                {uploading ? 'Uploading...' : 'Change photo'}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleAvatarUpload(f);
                  e.target.value = '';
                }}
              />
            </div>

            <label className="block">
              <span className="text-xs font-medium text-slate-600">Full name</span>
              <input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
                className="mt-1 w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f3a98]/30 focus:border-[#0f3a98]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600">Phone number</span>
              <input
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="mt-1 w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f3a98]/30 focus:border-[#0f3a98]"
              />
            </label>
            {isSeller && (
              <label className="block">
                <span className="text-xs font-medium text-slate-600">Business name</span>
                <input
                  value={editBusiness}
                  onChange={(e) => setEditBusiness(e.target.value)}
                  className="mt-1 w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f3a98]/30 focus:border-[#0f3a98]"
                />
              </label>
            )}
            {currentUser.email && (
              <div className="text-xs text-slate-500">
                Email: <span className="font-medium text-slate-700">{currentUser.email}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full h-12 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] text-white text-sm font-semibold disabled:opacity-60 transition"
            >
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </form>
        </div>
      )}

      {/* Privacy sheet */}
      {sheet === 'privacy' && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center"
          onClick={() => setSheet(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 space-y-3 animate-in slide-in-from-bottom duration-200"
            style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}
          >
            <div className="w-10 h-1.5 rounded-full bg-slate-200 mx-auto sm:hidden" />
            <h3 className="text-lg font-semibold text-slate-900">Privacy</h3>
            <ul className="space-y-2.5 text-[13px] text-slate-600 leading-relaxed">
              <li className="flex gap-2.5">
                <FaIcon icon="fa-solid fa-lock" className="text-[#0f3a98] mt-1 text-xs" />
                Your phone number is only shared with a custodian or broker after you choose to contact or book.
              </li>
              <li className="flex gap-2.5">
                <FaIcon icon="fa-solid fa-location-dot" className="text-[#0f3a98] mt-1 text-xs" />
                Exact hostel locations are protected until a booking is unlocked.
              </li>
              <li className="flex gap-2.5">
                <FaIcon icon="fa-solid fa-scale-balanced" className="text-[#0f3a98] mt-1 text-xs" />
                We handle your data under the Uganda Data Protection and Privacy Act, 2019.
              </li>
            </ul>
            <Link
              href="/contact"
              className="block text-center w-full h-11 leading-[44px] rounded-xl border border-slate-300 text-sm font-medium text-slate-800"
            >
              Request data deletion
            </Link>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed left-1/2 -translate-x-1/2 bottom-24 md:bottom-8 z-[60] px-4 py-2.5 rounded-full bg-slate-900 text-white text-xs font-medium shadow-lg">
          {toast}
        </div>
      )}

      <AuthModal isOpen={isAuthOpen} initialMode={authMode} onClose={() => setIsAuthOpen(false)} />

      <Footer />
    </div>
  );
}


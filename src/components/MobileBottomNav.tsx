'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import FaIcon from './FaIcon';
import AuthModal from './AuthModal';

const ADMIN_EMAILS = [
  'hostelconnectuganda@gmail.com',
  'faridzimula602@gmail.com',
  'bongolealvin24@gmail.com',
  'wakhunguben4@gmail.com',
];

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { currentUser, logout } = useAuth();
  const [accountSheetOpen, setAccountSheetOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  const canAccessAdmin = Boolean(
    currentUser &&
      (currentUser.role === 'admin' ||
        ADMIN_EMAILS.includes(String(currentUser.email || '').trim().toLowerCase()))
  );

  const isHome = pathname === '/';
  const isHostels = pathname === '/hostels' || pathname.startsWith('/hostels/');
  const isPortal = pathname.startsWith('/seller') || pathname.startsWith('/admin');
  const isContact = pathname.startsWith('/contact');

  const portalHref = canAccessAdmin ? '/admin' : '/seller';
  const portalLabel = canAccessAdmin
    ? 'Admin'
    : currentUser?.role === 'custodian' || currentUser?.role === 'broker'
      ? 'Portal'
      : 'List';
  const portalIcon = canAccessAdmin ? 'fa-solid fa-shield-halved' : 'fa-solid fa-hotel';

  const initials = (currentUser?.name || 'HC')
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <>
      {/* Fixed Native-Style Bottom Navigation Bar (Mobile & Installed App) */}
      <nav
        aria-label="Mobile Navigation"
        className="mobile-bottom-nav md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-6px_24px_rgba(15,58,152,0.08)]"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="grid grid-cols-5 h-16 max-w-lg mx-auto px-1">
          {/* Home */}
          <Link
            href="/"
            onClick={() => setAccountSheetOpen(false)}
            className={`flex flex-col items-center justify-center gap-0.5 transition-colors active:scale-95 ${
              isHome ? 'text-[#0f3a98]' : 'text-slate-500'
            }`}
          >
            <span
              className={`w-10 h-7 rounded-full flex items-center justify-center transition-colors ${
                isHome ? 'bg-[#e8effc]' : ''
              }`}
            >
              <FaIcon icon="fa-solid fa-house" className="text-[15px]" />
            </span>
            <span className={`text-[10px] leading-tight ${isHome ? 'font-semibold' : 'font-medium'}`}>
              Home
            </span>
          </Link>

          {/* Hostels */}
          <Link
            href="/hostels"
            onClick={() => setAccountSheetOpen(false)}
            className={`flex flex-col items-center justify-center gap-0.5 transition-colors active:scale-95 ${
              isHostels ? 'text-[#0f3a98]' : 'text-slate-500'
            }`}
          >
            <span
              className={`w-10 h-7 rounded-full flex items-center justify-center transition-colors ${
                isHostels ? 'bg-[#e8effc]' : ''
              }`}
            >
              <FaIcon icon="fa-solid fa-building" className="text-[15px]" />
            </span>
            <span className={`text-[10px] leading-tight ${isHostels ? 'font-semibold' : 'font-medium'}`}>
              Hostels
            </span>
          </Link>

          {/* Portal / List */}
          <Link
            href={portalHref}
            onClick={() => setAccountSheetOpen(false)}
            className={`flex flex-col items-center justify-center gap-0.5 transition-colors active:scale-95 ${
              isPortal ? 'text-[#0f3a98]' : 'text-slate-500'
            }`}
          >
            <span
              className={`w-10 h-7 rounded-full flex items-center justify-center transition-colors ${
                isPortal ? 'bg-[#e8effc]' : ''
              }`}
            >
              <FaIcon icon={portalIcon} className="text-[15px]" />
            </span>
            <span className={`text-[10px] leading-tight ${isPortal ? 'font-semibold' : 'font-medium'}`}>
              {portalLabel}
            </span>
          </Link>

          {/* Support */}
          <Link
            href="/contact"
            onClick={() => setAccountSheetOpen(false)}
            className={`flex flex-col items-center justify-center gap-0.5 transition-colors active:scale-95 ${
              isContact ? 'text-[#0f3a98]' : 'text-slate-500'
            }`}
          >
            <span
              className={`w-10 h-7 rounded-full flex items-center justify-center transition-colors ${
                isContact ? 'bg-[#e8effc]' : ''
              }`}
            >
              <FaIcon icon="fa-solid fa-headset" className="text-[15px]" />
            </span>
            <span className={`text-[10px] leading-tight ${isContact ? 'font-semibold' : 'font-medium'}`}>
              Support
            </span>
          </Link>

          {/* Account */}
          <button
            type="button"
            onClick={() => {
              if (currentUser) {
                setAccountSheetOpen((prev) => !prev);
              } else {
                setAuthMode('login');
                setAuthModalOpen(true);
              }
            }}
            className={`flex flex-col items-center justify-center gap-0.5 transition-colors active:scale-95 ${
              accountSheetOpen ? 'text-[#0f3a98]' : 'text-slate-500'
            }`}
          >
            {currentUser ? (
              <span
                className={`w-7 h-7 rounded-full overflow-hidden flex items-center justify-center text-[10px] font-semibold border-2 transition ${
                  accountSheetOpen
                    ? 'border-[#0f3a98] bg-[#0f3a98] text-white'
                    : 'border-blue-200 bg-[#0f3a98] text-white'
                }`}
              >
                {currentUser.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  initials
                )}
              </span>
            ) : (
              <span className="w-10 h-7 rounded-full flex items-center justify-center">
                <FaIcon icon="fa-solid fa-circle-user" className="text-[16px]" />
              </span>
            )}
            <span className={`text-[10px] leading-tight ${accountSheetOpen ? 'font-semibold' : 'font-medium'}`}>
              {currentUser ? 'Account' : 'Sign In'}
            </span>
          </button>
        </div>
      </nav>

      {/* Native-Style Account Bottom Sheet */}
      {accountSheetOpen && currentUser && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex items-end"
          onClick={() => setAccountSheetOpen(false)}
        >
          <div
            className="w-full bg-white rounded-t-3xl shadow-2xl p-5 space-y-4 animate-in slide-in-from-bottom duration-200"
            style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drag handle */}
            <div className="w-10 h-1.5 rounded-full bg-slate-200 mx-auto" />

            {/* User summary */}
            <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#edf2fc]/80 border border-blue-200/80">
              <div className="w-12 h-12 rounded-full bg-[#0f3a98] text-white flex items-center justify-center font-semibold text-sm overflow-hidden shrink-0 border-2 border-white shadow-xs">
                {currentUser.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-[#0f3a98] flex items-center gap-1.5 truncate">
                  <span className="truncate">{currentUser.name}</span>
                  {currentUser.isVerified && (
                    <FaIcon icon="fa-solid fa-circle-check" className="text-xs text-[#0f3a98] shrink-0" />
                  )}
                </div>
                <div className="flex items-center gap-1.5 mt-0.5 text-xs">
                  <span className="px-2 py-0.5 rounded-md bg-white border border-blue-200 text-[#0f3a98] font-semibold capitalize text-[11px]">
                    {currentUser.role}
                  </span>
                  {currentUser.university && (
                    <span className="text-slate-500 truncate text-[11px]">{currentUser.university}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Quick links */}
            <div className="grid grid-cols-2 gap-2.5">
              {(currentUser.role === 'custodian' || currentUser.role === 'broker') && (
                <Link
                  href="/seller"
                  onClick={() => setAccountSheetOpen(false)}
                  className="col-span-2 py-2.5 px-4 rounded-xl bg-[#0f3a98] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-xs"
                >
                  <FaIcon icon="fa-solid fa-hotel" className="text-[#ffbe00]" />
                  <span>{currentUser.role === 'custodian' ? 'Open Custodian Portal' : 'Open Broker Portal'}</span>
                </Link>
              )}
              {canAccessAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setAccountSheetOpen(false)}
                  className="col-span-2 py-2.5 px-4 rounded-xl bg-[#0f3a98] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-xs"
                >
                  <FaIcon icon="fa-solid fa-shield-halved" className="text-[#ffbe00]" />
                  <span>Open Admin Panel</span>
                </Link>
              )}
              <button
                type="button"
                onClick={() => {
                  setAccountSheetOpen(false);
                  setAuthMode('login');
                  setAuthModalOpen(true);
                }}
                className="py-2.5 px-3 rounded-xl bg-[#e8effc] text-[#0f3a98] text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <FaIcon icon="fa-solid fa-repeat" className="text-[11px]" />
                <span>Switch Account</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  logout();
                  setAccountSheetOpen(false);
                }}
                className="py-2.5 px-3 rounded-xl border border-rose-200 text-rose-600 bg-rose-50/50 text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <FaIcon icon="fa-solid fa-right-from-bracket" className="text-[11px]" />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auth Modal triggered directly from bottom nav when signed out or switching */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        initialMode={authMode}
      />
    </>
  );
}


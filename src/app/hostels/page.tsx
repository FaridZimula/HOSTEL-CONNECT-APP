'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import AuthModal from '@/components/AuthModal';
import Footer from '@/components/Footer';
import FaIcon from '@/components/FaIcon';
import { Hostel } from '@/types';
import { INITIAL_HOSTELS } from '@/lib/data-store';
import { useAuth } from '@/lib/auth-context';
import { normalizeCampusName } from '@/lib/campus-gates';
import { expandHostelsToRoomCards, formatUGX } from '@/lib/utils';

type CategoryKey = 'all' | 'featured' | 'flash-bookings' | 'just-for-you' | 'custodians';

const CATEGORY_META: Record<CategoryKey, { title: string; subtitle: string }> = {
  all: {
    title: 'Hostels',
    subtitle: 'Verified student hostels and rooms near your campus.',
  },
  featured: {
    title: 'Featured Hostels',
    subtitle: 'Top-rated student rooms close to campus.',
  },
  'flash-bookings': {
    title: 'Flash Bookings',
    subtitle: 'Limited-time affordable rooms — book before they fill up.',
  },
  'just-for-you': {
    title: 'Just For You',
    subtitle: 'Hostels picked for your campus & budget.',
  },
  custodians: {
    title: 'Custodian Hostels',
    subtitle: 'Direct listings from verified custodians — no broker.',
  },
};

function CategoryHostelsContent() {
  const { currentUser } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();

  const rawCategory = (searchParams.get('category') || 'all').toLowerCase();
  const activeCategory: CategoryKey =
    rawCategory === 'featured' ||
    rawCategory === 'flash-bookings' ||
    rawCategory === 'just-for-you' ||
    rawCategory === 'custodians'
      ? rawCategory
      : 'all';
  const campusParam = searchParams.get('campus') || '';
  const initialQuery = searchParams.get('q') || '';
  const lockedStudentCampus =
    currentUser?.role === 'student' ? normalizeCampusName(currentUser.university) : '';
  const effectiveCampus = lockedStudentCampus || campusParam;

  const [hostels, setHostels] = useState<Hostel[]>(INITIAL_HOSTELS);
  const [shortlist, setShortlist] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [sortBy, setSortBy] = useState<'recommended' | 'price_asc' | 'price_desc' | 'rating'>('recommended');
  const [showFilters, setShowFilters] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  const shortlistStorageKey = currentUser?.id
    ? `hostel_connect_shortlist_${currentUser.id}`
    : 'hostel_connect_shortlist_guest';

  useEffect(() => {
    fetch('/api/v1/hostels', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (data.success && Array.isArray(data.hostels) && data.hostels.length > 0) {
          setHostels(data.hostels);
        }
      })
      .catch(() => {});

    const syncSaved = async () => {
      if (currentUser?.id) {
        try {
          const res = await fetch(`/api/v1/saved?userId=${encodeURIComponent(currentUser.id)}`, {
            cache: 'no-store',
          });
          const data = await res.json();
          if (data?.success && Array.isArray(data.saved)) {
            const keys = data.saved.map((s: any) =>
              s.roomId ? `${s.hostelId}:${s.roomId}` : s.hostelId
            );
            setShortlist(keys);
            return;
          }
        } catch {}
      }
      try {
        const saved = localStorage.getItem(shortlistStorageKey);
        if (saved) setShortlist(JSON.parse(saved));
      } catch {}
    };
    syncSaved();
  }, [currentUser?.id, shortlistStorageKey]);

  const handleToggleShortlist = (e: React.MouseEvent, hostel: Hostel, room?: any) => {
    e.preventDefault();
    e.stopPropagation();
    const saveKey = room ? `${hostel.id}:${room.id}` : hostel.id;
    setShortlist((prev) => {
      const next = prev.includes(saveKey)
        ? prev.filter((id) => id !== saveKey)
        : [...prev, saveKey];
      try {
        localStorage.setItem(shortlistStorageKey, JSON.stringify(next));
        window.dispatchEvent(new Event('hc_saved_updated'));
      } catch {}
      if (currentUser?.id) {
        fetch('/api/v1/saved', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: currentUser.id,
            hostelId: hostel.id,
            roomId: room?.id || '',
          }),
        }).catch(() => {});
      }
      return next;
    });
  };

  const hasFlashBookings = useMemo(() => {
    return hostels.some((h) => {
      if (h.approvalStatus === 'pending' || h.approvalStatus === 'rejected') return false;
      if (effectiveCampus && !h.campus.toLowerCase().includes(effectiveCampus.toLowerCase())) {
        return false;
      }
      return h.rooms?.some((r) => r.rentUgx >= 300000 && r.rentUgx <= 600000);
    });
  }, [hostels, effectiveCampus]);

  const categoryHostels = useMemo(() => {
    return hostels.filter((h) => {
      if (h.approvalStatus === 'pending' || h.approvalStatus === 'rejected') return false;

      if (effectiveCampus && !h.campus.toLowerCase().includes(effectiveCampus.toLowerCase())) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          h.name.toLowerCase().includes(q) ||
          h.area.toLowerCase().includes(q) ||
          h.campus.toLowerCase().includes(q) ||
          (h.description || '').toLowerCase().includes(q);
        if (!match) return false;
      }

      if (activeCategory === 'featured') return h.ratingAvg >= 4.5;
      if (activeCategory === 'flash-bookings') {
        return h.rooms?.some((r) => r.rentUgx >= 300000 && r.rentUgx <= 600000);
      }
      if (activeCategory === 'just-for-you') return h.status !== 'claimed';
      if (activeCategory === 'custodians') return h.status === 'claimed';
      return true;
    });
  }, [hostels, activeCategory, effectiveCampus, searchQuery]);

  const roomCards = useMemo(() => {
    let cards = expandHostelsToRoomCards(categoryHostels);
    if (activeCategory === 'flash-bookings') {
      cards = cards.filter(
        (c) => c.room && c.room.rentUgx >= 300000 && c.room.rentUgx <= 600000
      );
    }

    if (sortBy === 'price_asc') {
      cards.sort((a, b) => (a.room?.rentUgx ?? Infinity) - (b.room?.rentUgx ?? Infinity));
    } else if (sortBy === 'price_desc') {
      cards.sort((a, b) => (b.room?.rentUgx ?? 0) - (a.room?.rentUgx ?? 0));
    } else if (sortBy === 'rating' || activeCategory === 'featured') {
      cards.sort((a, b) => (b.hostel.ratingAvg || 0) - (a.hostel.ratingAvg || 0));
    } else if (activeCategory === 'flash-bookings') {
      cards.sort((a, b) => (a.room?.rentUgx ?? Infinity) - (b.room?.rentUgx ?? Infinity));
    }
    return cards;
  }, [categoryHostels, activeCategory, sortBy]);

  const meta = CATEGORY_META[activeCategory];

  const handleCategorySwitch = (key: CategoryKey) => {
    const params = new URLSearchParams();
    if (key !== 'all') params.set('category', key);
    if (effectiveCampus) params.set('campus', effectiveCampus);
    const qs = params.toString();
    router.push(qs ? `/hostels?${qs}` : '/hostels');
  };

  return (
    <div className="min-h-screen bg-[#f7f8fc] flex flex-col font-sans">
      {/* Desktop Navbar */}
      <div className="hidden md:block">
        <Navbar
          onOpenAuth={(mode) => {
            setAuthMode(mode || 'login');
            setIsAuthOpen(true);
          }}
        />
      </div>

      {/* Native-Style Mobile App Top Header */}
      <header
        className="md:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="h-14 px-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined' && window.history.length > 1) {
                router.back();
              } else {
                router.push('/');
              }
            }}
            aria-label="Go back"
            className="w-9 h-9 rounded-full flex items-center justify-center text-slate-800 hover:bg-slate-100 active:scale-95 transition"
          >
            <FaIcon icon="fa-solid fa-arrow-left" className="text-base" />
          </button>

          <h1 className="text-[16px] font-semibold text-slate-900 truncate max-w-[200px]">
            {effectiveCampus ? `${meta.title} • ${effectiveCampus}` : meta.title}
          </h1>

          <div className="w-9" />
        </div>
      </header>

      <main className="flex-1 max-w-5xl mx-auto w-full px-3.5 sm:px-6 py-4 sm:py-6 space-y-4">
        {/* Desktop title */}
        <div className="hidden md:flex items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-[#0f3a98] tracking-tight">
              {effectiveCampus ? `${meta.title} • ${effectiveCampus}` : meta.title}
            </h1>
            <p className="text-xs text-slate-500 mt-1">{meta.subtitle}</p>
          </div>
          <span className="text-xs font-medium text-slate-500">
            {roomCards.length} listing{roomCards.length === 1 ? '' : 's'}
          </span>
        </div>

        {/* Search Input + Filter Sliders Button (matching mobile reference UI) */}
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1">
            <FaIcon
              icon="fa-solid fa-magnifying-glass"
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search hostels, areas, campus..."
              className="w-full h-11 pl-10 pr-9 rounded-xl bg-white border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-[#0f3a98]/30 focus:border-[#0f3a98] transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <FaIcon icon="fa-solid fa-circle-xmark" className="text-sm" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            aria-label="Toggle filters and sorting"
            className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 transition active:scale-95 ${
              showFilters || sortBy !== 'recommended' || activeCategory !== 'all'
                ? 'bg-[#0f3a98] border-[#0f3a98] text-white shadow-sm'
                : 'bg-white border-slate-200 text-[#0f3a98] hover:border-[#0f3a98]'
            }`}
          >
            <FaIcon icon="fa-solid fa-sliders" className="text-sm" />
          </button>
        </div>

        {/* Collapsible Filter & Sort Panel */}
        {showFilters && (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-xs space-y-3 animate-in fade-in slide-in-from-top-2 duration-150">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">Category</span>
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as 'recommended' | 'price_asc' | 'price_desc' | 'rating'
                  )
                }
                aria-label="Sort hostels"
                className="px-2.5 py-1.5 rounded-lg bg-[#f7f8fc] border border-slate-200 text-xs font-medium text-[#0f3a98] focus:outline-none focus:ring-2 focus:ring-[#0f3a98]/30"
              >
                <option value="recommended">Sort: Recommended</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              {(
                [
                  { key: 'all', label: 'All Hostels' },
                  { key: 'featured', label: 'Featured' },
                  ...(hasFlashBookings
                    ? [{ key: 'flash-bookings' as CategoryKey, label: 'Flash Bookings' }]
                    : []),
                  { key: 'just-for-you', label: 'Just For You' },
                  { key: 'custodians', label: 'Custodians' },
                ] as { key: CategoryKey; label: string }[]
              ).map((tab) => {
                const active = activeCategory === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => handleCategorySwitch(tab.key)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition shrink-0 ${
                      active
                        ? 'bg-[#0f3a98] text-white shadow-xs'
                        : 'bg-slate-50 text-slate-600 border border-slate-200 hover:border-[#0f3a98] hover:text-[#0f3a98]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Horizontal App List Cards (matching reference screenshot) */}
        {roomCards.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
            <FaIcon icon="fa-solid fa-hotel" className="text-4xl text-slate-300 mx-auto" />
            <h3 className="font-semibold text-slate-800 text-base">No hostels found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Try clearing your search or switching to another category.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSortBy('recommended');
                handleCategorySwitch('all');
              }}
              className="px-4 py-2 rounded-xl bg-[#0f3a98] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <FaIcon icon="fa-solid fa-rotate-left" className="text-xs" />
              <span>View All Hostels</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {roomCards.map((entry) => {
              const { hostel, room, roomIndex } = entry;
              const saveKey = room ? `${hostel.id}:${room.id}` : hostel.id;
              const isSaved = shortlist.includes(saveKey);
              const detailHref = room
                ? `/hostels/${hostel.id}?room=${encodeURIComponent(room.id)}`
                : `/hostels/${hostel.id}`;
              const bookHref = room
                ? `/hostels/${hostel.id}?room=${encodeURIComponent(room.id)}&book=1`
                : `/hostels/${hostel.id}?book=1`;

              const photoUrl =
                hostel.photos?.[roomIndex]?.url ||
                hostel.photos?.find((p) => p.isCover)?.url ||
                hostel.photos?.[0]?.url ||
                'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=600&q=80';

              const displayTitle = room ? `${room.name}` : hostel.name;
              const displayRent =
                room?.rentUgx ??
                (hostel.rooms?.length
                  ? Math.min(...hostel.rooms.map((r) => r.rentUgx))
                  : 0);
              const snippet =
                hostel.description?.trim() ||
                `${hostel.area} • ${hostel.distanceCampusApprox || hostel.campus}`;

              return (
                <div
                  key={entry.cardKey}
                  onClick={() => router.push(detailHref)}
                  className="bg-white rounded-2xl border border-slate-100 p-3 flex items-center gap-3.5 shadow-[0_2px_12px_rgba(15,58,152,0.05)] hover:border-[#0f3a98]/30 hover:shadow-md transition cursor-pointer active:scale-[0.99]"
                >
                  {/* Left Square Thumbnail */}
                  <div className="relative w-[94px] h-[94px] sm:w-[104px] sm:h-[104px] rounded-xl overflow-hidden bg-slate-100 shrink-0">
                    <img
                      src={photoUrl}
                      alt={displayTitle}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    {hostel.status === 'claimed' && (
                      <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-[#0f3a98]/90 text-white text-[9px] font-semibold backdrop-blur-xs">
                        Verified
                      </span>
                    )}
                  </div>

                  {/* Right Details Column */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between min-h-[94px] sm:min-h-[104px] py-0.5">
                    <div>
                      {/* Title + Circular Save Button */}
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="text-[14px] sm:text-[15px] font-semibold text-slate-900 leading-snug truncate">
                          {displayTitle}
                        </h2>
                        <button
                          type="button"
                          onClick={(e) => handleToggleShortlist(e, hostel, room)}
                          aria-label={isSaved ? 'Remove from saved' : 'Save hostel'}
                          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition active:scale-90 ${
                            isSaved
                              ? 'bg-[#0f3a98] text-white shadow-xs'
                              : 'bg-slate-200/80 text-slate-500 hover:bg-slate-300/80'
                          }`}
                        >
                          <FaIcon
                            icon={isSaved ? 'fa-solid fa-heart' : 'fa-regular fa-heart'}
                            className="text-[11px]"
                          />
                        </button>
                      </div>

                      {/* Rating + Area */}
                      <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-500">
                        <FaIcon icon="fa-solid fa-star" className="text-[#ffbe00] text-[10px]" />
                        <span className="font-semibold text-slate-700">
                          {(hostel.ratingAvg || 4.5).toFixed(1)}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="truncate">
                          {hostel.ratingCount > 0
                            ? `Reviews (${hostel.ratingCount})`
                            : hostel.area}
                        </span>
                      </div>

                      {/* 1-Line Description Snippet */}
                      <p className="text-[11px] text-slate-500 line-clamp-1 mt-1">
                        {snippet}
                      </p>
                    </div>

                    {/* Price + Book Now Pill Button */}
                    <div className="flex items-center justify-between gap-2 mt-2">
                      <div className="min-w-0 truncate">
                        <span className="text-[13px] sm:text-[14px] font-bold text-slate-900">
                          {formatUGX(displayRent)}
                        </span>
                        <span className="text-[11px] font-medium text-[#0f3a98]">/sem</span>
                      </div>

                      <Link
                        href={bookHref}
                        onClick={(e) => e.stopPropagation()}
                        className="px-3.5 py-1.5 rounded-lg bg-[#0f3a98] hover:bg-[#0a2666] text-white text-[11px] font-semibold shadow-2xs transition active:scale-95 whitespace-nowrap shrink-0"
                      >
                        Book now
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <AuthModal
        isOpen={isAuthOpen}
        initialMode={authMode}
        onClose={() => setIsAuthOpen(false)}
      />

      <Footer />
    </div>
  );
}

export default function CategoryHostelsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f7f8fc] flex items-center justify-center text-sm text-slate-500">
          Loading hostels...
        </div>
      }
    >
      <CategoryHostelsContent />
    </Suspense>
  );
}

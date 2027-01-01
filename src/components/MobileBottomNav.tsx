'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import FaIcon from './FaIcon';

const ADMIN_EMAILS = [
  'hostelconnectuganda@gmail.com',
  'faridzimula602@gmail.com',
  'bongolealvin24@gmail.com',
  'wakhunguben4@gmail.com',
];

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { currentUser } = useAuth();

  const canAccessAdmin = Boolean(
    currentUser &&
      (currentUser.role === 'admin' ||
        ADMIN_EMAILS.includes(String(currentUser.email || '').trim().toLowerCase()))
  );

  const isBroker = currentUser?.role === 'broker';
  const showMiddleTab = canAccessAdmin || isBroker;
  const middleHref = canAccessAdmin ? '/admin' : '/seller?tab=add';
  const middleLabel = canAccessAdmin ? 'Admin' : 'List';
  const middleIconActive = canAccessAdmin ? 'fa-solid fa-user-shield' : 'fa-solid fa-square-plus';
  const middleIconInactive = canAccessAdmin ? 'fa-solid fa-user-shield' : 'fa-regular fa-square-plus';

  const initials = (currentUser?.name || 'HC')
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const tabs = [
    {
      href: '/',
      label: 'Home',
      activeIcon: 'fa-solid fa-house-chimney',
      inactiveIcon: 'fa-solid fa-house-chimney',
      active: pathname === '/',
    },
    {
      href: '/hostels',
      label: 'Hostels',
      activeIcon: 'fa-solid fa-building-user',
      inactiveIcon: 'fa-regular fa-building',
      active: pathname === '/hostels' || pathname.startsWith('/hostels/'),
    },
    ...(showMiddleTab
      ? [
          {
            href: middleHref,
            label: middleLabel,
            activeIcon: middleIconActive,
            inactiveIcon: middleIconInactive,
            active: canAccessAdmin
              ? pathname.startsWith('/admin')
              : pathname.startsWith('/seller'),
          },
        ]
      : []),
  ];

  const profileActive = pathname.startsWith('/profile');

  return (
    <nav
      aria-label="Mobile Navigation"
      className="mobile-bottom-nav md:hidden fixed left-0 right-0 z-40 px-4 pointer-events-none"
      style={{ bottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}
    >
      <div className="pointer-events-auto max-w-sm mx-auto h-[58px] px-2 rounded-full bg-white/85 backdrop-blur-xl border border-white/90 ring-1 ring-slate-900/[0.07] shadow-[0_10px_32px_rgba(15,23,42,0.14)] flex items-center justify-between gap-1">
        {tabs.map((tab) => (
          <Link
            key={tab.label}
            href={tab.href}
            aria-label={tab.label}
            className={`h-[44px] rounded-full flex items-center justify-center gap-2 transition-all duration-200 active:scale-95 ${
              tab.active
                ? 'bg-[#e8effc] text-[#0f3a98] px-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]'
                : 'w-[48px] text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
            }`}
          >
            <FaIcon icon={tab.active ? tab.activeIcon : tab.inactiveIcon} className="text-[18px] shrink-0" />
            {tab.active && (
              <span className="text-[13px] font-semibold tracking-tight whitespace-nowrap">
                {tab.label}
              </span>
            )}
          </Link>
        ))}

        {/* Profile tab */}
        <Link
          href="/profile"
          aria-label="Profile"
          className={`h-[44px] rounded-full flex items-center justify-center gap-2 transition-all duration-200 active:scale-95 ${
            profileActive
              ? 'bg-[#e8effc] text-[#0f3a98] px-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]'
              : 'w-[48px] text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
          }`}
        >
          {currentUser ? (
            <span
              className={`w-7 h-7 rounded-full overflow-hidden flex items-center justify-center text-[10px] font-semibold border-2 bg-[#0f3a98] text-white shrink-0 ${
                profileActive ? 'border-[#0f3a98]' : 'border-slate-300'
              }`}
            >
              {currentUser.avatarUrl ? (
                <img src={currentUser.avatarUrl} alt={currentUser.name} className="w-full h-full object-cover" />
              ) : (
                initials
              )}
            </span>
          ) : (
            <FaIcon
              icon={profileActive ? 'fa-solid fa-user' : 'fa-regular fa-user'}
              className="text-[18px] shrink-0"
            />
          )}
          {profileActive && (
            <span className="text-[13px] font-semibold tracking-tight whitespace-nowrap">
              Profile
            </span>
          )}
        </Link>
      </div>
    </nav>
  );
}

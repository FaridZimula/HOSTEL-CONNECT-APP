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
  const middleIcon = canAccessAdmin ? 'fa-solid fa-shield-halved' : 'fa-solid fa-circle-plus';

  const initials = (currentUser?.name || 'HC')
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const tabs = [
    { href: '/', label: 'Home', icon: 'fa-solid fa-house', active: pathname === '/' },
    {
      href: '/hostels',
      label: 'Hostels',
      icon: 'fa-solid fa-building',
      active: pathname === '/hostels' || pathname.startsWith('/hostels/'),
    },
    ...(showMiddleTab
      ? [
          {
            href: middleHref,
            label: middleLabel,
            icon: middleIcon,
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
      className="mobile-bottom-nav md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-6px_24px_rgba(15,58,152,0.08)]"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className={`grid ${showMiddleTab ? 'grid-cols-4' : 'grid-cols-3'} h-16 max-w-lg mx-auto px-1`}>
        {tabs.map((tab) => (
          <Link
            key={tab.label}
            href={tab.href}
            className={`flex flex-col items-center justify-center gap-0.5 transition-colors active:scale-95 ${
              tab.active ? 'text-[#0f3a98]' : 'text-slate-500'
            }`}
          >
            <span
              className={`w-10 h-7 rounded-full flex items-center justify-center transition-colors ${
                tab.active ? 'bg-[#e8effc]' : ''
              }`}
            >
              <FaIcon icon={tab.icon} className="text-[15px]" />
            </span>
            <span className={`text-[10px] leading-tight ${tab.active ? 'font-semibold' : 'font-medium'}`}>
              {tab.label}
            </span>
          </Link>
        ))}

        {/* Profile tab */}
        <Link
          href="/profile"
          className={`flex flex-col items-center justify-center gap-0.5 transition-colors active:scale-95 ${
            profileActive ? 'text-[#0f3a98]' : 'text-slate-500'
          }`}
        >
          {currentUser ? (
            <span
              className={`w-7 h-7 rounded-full overflow-hidden flex items-center justify-center text-[10px] font-semibold border-2 bg-[#0f3a98] text-white ${
                profileActive ? 'border-[#0f3a98]' : 'border-blue-200'
              }`}
            >
              {currentUser.avatarUrl ? (
                <img src={currentUser.avatarUrl} alt={currentUser.name} className="w-full h-full object-cover" />
              ) : (
                initials
              )}
            </span>
          ) : (
            <span
              className={`w-10 h-7 rounded-full flex items-center justify-center ${profileActive ? 'bg-[#e8effc]' : ''}`}
            >
              <FaIcon icon="fa-regular fa-circle-user" className="text-[16px]" />
            </span>
          )}
          <span className={`text-[10px] leading-tight ${profileActive ? 'font-semibold' : 'font-medium'}`}>
            Profile
          </span>
        </Link>
      </div>
    </nav>
  );
}

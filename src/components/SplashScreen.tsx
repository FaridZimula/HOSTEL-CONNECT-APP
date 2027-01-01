'use client';

import React, { useEffect, useState } from 'react';

const SPLASH_KEY = 'hc_splash_shown_v1';

export default function SplashScreen() {
  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SPLASH_KEY)) return;
      sessionStorage.setItem(SPLASH_KEY, '1');
    } catch {
      // ignore storage errors
    }

    setVisible(true);

    const fadeTimer = setTimeout(() => setFading(true), 950);
    const hideTimer = setTimeout(() => setVisible(false), 1300);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] bg-white flex flex-col items-center justify-center px-8 transition-opacity duration-350 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <img
        src="/logo.png"
        alt="Hostel Connect Uganda"
        fetchPriority="high"
        className="w-56 sm:w-64 max-w-[75vw] h-auto object-contain animate-in fade-in zoom-in-95 duration-300"
      />
    </div>
  );
}


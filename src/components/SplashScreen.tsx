'use client';

import React, { useEffect, useState } from 'react';

const SPLASH_KEY = 'hc_splash_shown_v2';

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

    // Stay visible for 4 seconds total (3.65s hold + 0.35s fade)
    const fadeTimer = setTimeout(() => setFading(true), 3650);
    const hideTimer = setTimeout(() => setVisible(false), 4000);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] bg-white flex items-center justify-center px-8 transition-opacity duration-350 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <img
        src="/logo.png"
        alt="Hostel Connect Uganda"
        fetchPriority="high"
        className="w-60 sm:w-72 max-w-[78vw] h-auto object-contain"
      />
    </div>
  );
}


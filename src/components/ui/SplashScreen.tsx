import React, { useEffect, useState } from 'react';

export const SplashScreen: React.FC = () => {
  const [visible, setVisible] = useState<boolean>(() => {
    try {
      return !sessionStorage.getItem('dompet_splash_shown');
    } catch {
      return true;
    }
  });
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (!visible) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fadeDelay = prefersReduced ? 200 : 850;
    const hideDelay = prefersReduced ? 250 : 1200;

    const t1 = window.setTimeout(() => setFading(true), fadeDelay);
    const t2 = window.setTimeout(() => {
      setVisible(false);
      try {
        sessionStorage.setItem('dompet_splash_shown', '1');
      } catch {
        // Ignore sessionStorage errors
      }
    }, hideDelay);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[var(--bg-main)] transition-opacity duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-hidden="true"
    >
      <div className="flex flex-col items-center text-center px-6 animate-sheet-in">
        <div className="w-16 h-16 rounded-2xl bg-[var(--accent-blue)] flex items-center justify-center shadow-lg mb-5">
          <svg
            width="36"
            height="36"
            viewBox="0 0 32 32"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M6.5 10.5C6.5 8.84315 7.84315 7.5 9.5 7.5H22.5C24.1569 7.5 25.5 8.84315 25.5 10.5V21.5C25.5 23.1569 24.1569 24.5 22.5 24.5H9.5C7.84315 24.5 6.5 23.1569 6.5 21.5V10.5Z"
              stroke="var(--accent-fg)"
              strokeWidth="2"
            />
            <path
              d="M17.5 16C17.5 15.1716 18.1716 14.5 19 14.5H25.5V17.5H19C18.1716 17.5 17.5 16.8284 17.5 16Z"
              fill="var(--accent-fg)"
            />
          </svg>
        </div>

        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          DOMPET
        </h1>
        <p className="text-xs text-[var(--text-secondary)] mt-1.5 tracking-wide">
          Know Your Money. Control Your Future.
        </p>

        <div className="w-28 h-0.5 rounded-full bg-[var(--bg-tertiary)] overflow-hidden mt-7">
          <div className="h-full w-full bg-[var(--accent-blue)] origin-left animate-pulse" />
        </div>
      </div>
    </div>
  );
};

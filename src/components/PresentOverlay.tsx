'use client';

import { useEffect, useRef, useState } from 'react';

type Props = {
  onExit: () => void;
};

export const PresentOverlay = ({ onExit }: Props) => {
  const [progress, setProgress] = useState(0);
  const timer = useRef<number | null>(null);
  const startAt = useRef<number | null>(null);

  const clearHold = () => {
    if (timer.current) {
      window.clearInterval(timer.current);
      timer.current = null;
    }
    startAt.current = null;
    setProgress(0);
  };

  const handleDown = () => {
    startAt.current = performance.now();

    timer.current = window.setInterval(() => {
      if (!startAt.current) return;
      const elapsed = performance.now() - startAt.current;
      const value = Math.min(1, elapsed / 800);
      setProgress(value);

      if (value >= 1) {
        clearHold();
        onExit();
      }
    }, 16);
  };

  useEffect(() => {
    return () => clearHold();
  }, []);

  return (
    <div className="pointer-events-none absolute bottom-4 right-4 z-30">
      <button
        onPointerDown={handleDown}
        onPointerUp={clearHold}
        onPointerLeave={clearHold}
        className="pointer-events-auto min-w-36 rounded-full border border-white/35 bg-black/55 px-4 py-2 text-sm text-white backdrop-blur"
      >
        Hold to Exit
        <span className="mt-1 block h-1.5 rounded-full bg-white/20">
          <span
            className="block h-full rounded-full bg-cyan transition-[width]"
            style={{ width: `${progress * 100}%` }}
          />
        </span>
      </button>
    </div>
  );
};

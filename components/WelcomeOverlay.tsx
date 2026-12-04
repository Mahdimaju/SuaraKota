"use client";

import { useEffect, useRef } from "react";

interface WelcomeOverlayProps {
  open: boolean;
  sceneName: string;
  onEnterWithAudio: () => void;
  onEnterMuted: () => void;
}

export function WelcomeOverlay({
  open,
  sceneName,
  onEnterWithAudio,
  onEnterMuted,
}: WelcomeOverlayProps) {
  const primaryBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    primaryBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onEnterMuted();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onEnterMuted]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-heading"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--bg-canvas)]/80 p-4"
    >
      <div className="sketch-box w-full max-w-md p-6 sm:p-7">
        {/* Hand-drawn miniature illustration of the riverside cafe diorama */}
        <div className="mb-4 flex justify-center">
          <svg
            width="176"
            height="92"
            viewBox="0 0 176 92"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-[var(--ink-primary)]"
            aria-hidden="true"
          >
            {/* Roof & cafe house */}
            <path d="M36 46L66 22L96 46" />
            <path d="M44 45V72H88V45" />
            {/* Window with warm highlight fill */}
            <rect
              x="53"
              y="52"
              width="20"
              height="13"
              fill="var(--accent-highlight)"
              stroke="var(--ink-primary)"
            />
            <path d="M63 52V65M53 58.5H73" />
            {/* Chimney & smoke */}
            <path d="M48 35V25H55V31" />
            <path d="M51 20C50 15 55 14 54 9" />
            {/* Street lamp */}
            <path d="M118 72V32H109" />
            <circle
              cx="109"
              cy="37"
              r="4"
              fill="var(--accent-primary)"
              stroke="var(--ink-primary)"
            />
            {/* Tree */}
            <path d="M142 72V54" />
            <path d="M132 54C130 43 139 36 146 40C154 41 155 52 148 56C143 58 135 58 132 54Z" />
            {/* River ripples & ground line */}
            <path d="M22 72H154" />
            <path d="M84 80C94 76 104 84 114 80C124 76 134 84 144 80" />
            {/* Rain streaks */}
            <path d="M32 18L29 25M82 14L79 21M128 16L125 23" />
          </svg>
        </div>

        <h2
          id="welcome-heading"
          className="text-center font-display text-3xl leading-tight text-[var(--ink-primary)]"
        >
          Selamat Datang di SuaraKota
        </h2>

        <p className="mt-2 text-center text-sm leading-relaxed text-[var(--ink-secondary)]">
          Ruang ambient 3D untuk{" "}
          <strong className="font-semibold text-[var(--ink-primary)]">
            {sceneName}
          </strong>
          . Klik objek langsung di diorama atau atur 5 lapisan suara di buku
          sketsa untuk menemani sesi fokusmu.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            ref={primaryBtnRef}
            type="button"
            onClick={onEnterWithAudio}
            className="sketch-stamp inline-flex min-h-[48px] w-full items-center justify-center px-5 py-3 text-base font-bold"
          >
            Masuk ke Ruang Fokus
          </button>

          <button
            type="button"
            onClick={onEnterMuted}
            className="sketch-btn inline-flex min-h-[44px] w-full items-center justify-center bg-[var(--bg-canvas)] px-4 py-2 text-sm font-semibold text-[var(--ink-primary)]"
          >
            Masuk Tanpa Suara Dulu
          </button>
        </div>

        <p className="mt-3 text-center font-mono text-xs text-[var(--ink-secondary)]">
          Pintasan: tekan Space kapan saja untuk senyapkan audio.
        </p>
      </div>
    </div>
  );
}

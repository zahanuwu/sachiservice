"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { LOADING_CONFIG, SITE_CONFIG } from "@/config/siteConfig";

interface SplashScreenProps {
  darkMode: boolean;
  mascotUrl?: string;
}

export default function SplashScreen({ darkMode, mascotUrl }: SplashScreenProps) {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(true);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    let fadeTimer: ReturnType<typeof setTimeout> | undefined;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    const stepTime = Math.max(15, Math.floor(LOADING_CONFIG.durationMs / 25));
    const timer = setInterval(() => {
      setProgress((current) => {
        if (current >= 100) {
          clearInterval(timer);
          fadeTimer = setTimeout(() => setFadeOut(true), 120);
          hideTimer = setTimeout(() => setVisible(false), 620);
          return 100;
        }
        return Math.min(100, current + 4);
      });
    }, stepTime);

    return () => {
      clearInterval(timer);
      if (fadeTimer) clearTimeout(fadeTimer);
      if (hideTimer) clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  const customMascot =
    mascotUrl ||
    (darkMode ? LOADING_CONFIG.mascotDarkUrl : LOADING_CONFIG.mascotLightUrl);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`splash-screen fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden px-6 transition-opacity duration-500 ${
        fadeOut ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <svg
        className="splash-clouds absolute inset-x-0 top-0 h-32 w-full"
        viewBox="0 0 1440 180"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 75c70-62 160-53 226 3 48-69 151-75 211-12 63-98 218-80 261 6 65-48 160-28 195 30 55-75 164-77 226-7 58-73 176-61 236-15 44-49 111-48 165-9v109H0z"
          fill="currentColor"
          opacity=".62"
        />
        <path
          d="M0 117c74-48 142-41 205-4 60-58 154-54 207-5 60-69 162-56 210-1 67-46 154-27 192 22 63-48 151-42 206 4 62-55 151-43 205-2 64-37 153-25 215 5v44H0z"
          fill="currentColor"
          opacity=".4"
        />
      </svg>

      <div className="splash-sparkles pointer-events-none absolute inset-0" aria-hidden="true">
        <Sparkles className="absolute left-[13%] top-[24%] h-4 w-4 animate-pulse text-pink-400 dark:text-violet-200" />
        <Sparkles className="absolute right-[15%] top-[33%] h-5 w-5 animate-pulse text-amber-300 dark:text-violet-200" />
        <span className="absolute bottom-[22%] left-[20%] text-lg text-pink-300 dark:text-violet-300">✦</span>
        <span className="absolute bottom-[28%] right-[21%] text-sm text-amber-300 dark:text-violet-200">✧</span>
      </div>

      <div className="splash-label relative mb-2.5 sm:mb-5 rounded-full px-3 py-1 text-[9px] font-black tracking-[0.2em]">
        PIXEL CLOUD · STARTING SOON
      </div>

      <div className="splash-stage relative flex h-24 w-32 sm:h-36 sm:w-44 items-center justify-center">
        <div className="splash-frame absolute inset-1 rounded-[2.4rem]" />
        {customMascot ? (
          <img
            src={customMascot}
            alt="Linh vật Sachi"
            className="relative z-10 h-24 w-24 animate-bounce object-contain p-1.5"
          />
        ) : (
          <div className="relative z-10 text-center">
            <span className="block text-7xl" aria-hidden="true">🐰</span>
            <span className="block text-[9px] font-black tracking-[0.2em] text-pink-500 dark:text-violet-200">
              SACHI
            </span>
          </div>
        )}
        <span className="absolute bottom-1 right-0 z-10 text-2xl" aria-hidden="true">🎀</span>
        <span className="absolute left-1 top-5 text-xl text-pink-400 dark:text-violet-200" aria-hidden="true">✦</span>
        <span className="absolute right-2 top-1 text-base text-amber-300 dark:text-violet-300" aria-hidden="true">✧</span>
      </div>

      <h1 className="splash-title mt-3 text-3xl font-black tracking-tight sm:text-4xl">
        {SITE_CONFIG.brandFirst}{" "}
        <span>{SITE_CONFIG.brandSecond}</span>
      </h1>
      <p className="mt-2 max-w-xs text-center text-xs font-medium text-zinc-500 dark:text-violet-100/65 sm:text-sm">
        {LOADING_CONFIG.tagline}
      </p>

      <div
        className="splash-progress mt-7 h-4 w-60 overflow-hidden rounded-full p-1 sm:w-64"
        role="progressbar"
        aria-label={LOADING_CONFIG.loadingText}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
      >
        <div className="splash-progress-fill h-full rounded-full transition-[width] duration-100" style={{ width: `${progress}%` }} />
      </div>
      <span className="mt-2 text-[10px] font-bold tracking-widest text-pink-500 dark:text-violet-200">
        {LOADING_CONFIG.loadingText} {progress}%
      </span>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { MessageCircle, Minus } from "lucide-react";
import type { AmbientSticker, ShopSettings } from "@/components/storefrontTypes";

export function PixelCatMascot() {
  return (
    <svg viewBox="0 0 128 128" role="img" aria-label="Mèo chibi Sachi" className="h-full w-full" shapeRendering="crispEdges">
      <path d="M22 48V18h24v12h36V18h24v30l8 10v34l-12 14H26L14 92V58z" fill="#fff" stroke="#26202c" strokeWidth="5" strokeLinejoin="round" />
      <path d="M27 43V24h12v19zm62 0V24h12v19z" fill="#f3a5c9" />
      <path d="M30 61h10v13H30zm48 0h10v13H78z" fill="#292331" />
      <path d="M56 77h12v8H56z" fill="#e878a8" />
      <path d="M18 77h14v8H18zm78 0h14v8H96z" fill="#f7b7d2" />
      <path d="M49 91h30v7H49z" fill="#fff" stroke="#26202c" strokeWidth="3" />
      <path d="M49 97h7v8h-7zm23 0h7v8h-7z" fill="#fff" stroke="#26202c" strokeWidth="2" />
      <path d="M9 65h17m76 0h17M13 78h14m74 0h14" fill="none" stroke="#26202c" strokeWidth="3" />
      <path d="M99 18h8v8h-8zm8-8h8v8h-8zm8 8h8v8h-8z" fill="#ffd46a" stroke="#26202c" strokeWidth="2" />
      <path d="M52 112h24" stroke="#f08bb4" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

function greetingForTime(date: Date, greetings: NonNullable<ShopSettings["mascotGreetings"]>) {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return greetings.morning;
  if (hour >= 12 && hour < 18) return greetings.afternoon;
  return greetings.night;
}

export function ChibiMascot({
  imageUrl,
  greetings,
  onOpenChat,
}: {
  imageUrl?: string;
  greetings: NonNullable<ShopSettings["mascotGreetings"]>;
  onOpenChat: () => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileGreetingOpen, setMobileGreetingOpen] = useState(false);
  const [failedImageUrl, setFailedImageUrl] = useState("");
  const [greeting, setGreeting] = useState(greetings.morning);
  const showCustomImage = Boolean(imageUrl && imageUrl !== failedImageUrl);

  useEffect(() => {
    let active = true;
    const updateGreeting = () => {
      if (active) setGreeting(greetingForTime(new Date(), greetings));
    };
    const timer = window.setTimeout(updateGreeting, 0);
    const interval = window.setInterval(updateGreeting, 60_000);
    return () => {
      active = false;
      window.clearTimeout(timer);
      window.clearInterval(interval);
    };
  }, [greetings]);

  return (
    <aside aria-label="Mascot hỗ trợ Sachi" className="fixed bottom-24 right-3 z-30 flex max-w-[calc(100vw-1.5rem)] items-end gap-2 sm:right-5">
      {!collapsed && (
        <div className="relative hidden max-w-[min(13rem,calc(100vw-6rem))] rounded-2xl border border-pink-200 bg-white/95 px-3 py-2.5 pr-8 text-[10px] font-semibold leading-4 text-zinc-700 shadow-lg backdrop-blur dark:border-violet-800 dark:bg-[#211b38]/95 dark:text-violet-100 sm:block">
          {greeting}
          <button type="button" onClick={() => setCollapsed(true)} aria-label="Thu gọn lời chào" className="absolute right-1.5 top-1.5 rounded-full p-1 text-zinc-400 hover:bg-pink-50 dark:hover:bg-white/10">
            <Minus className="h-3 w-3" />
          </button>
        </div>
      )}
      {mobileGreetingOpen && (
        <div className="absolute bottom-full right-0 mb-2 w-[min(13rem,calc(100vw-3rem))] rounded-2xl border border-pink-200 bg-white/95 px-3 py-2.5 pr-8 text-[10px] font-semibold leading-4 text-zinc-700 shadow-lg backdrop-blur dark:border-violet-800 dark:bg-[#211b38]/95 dark:text-violet-100 sm:hidden">
          {greeting}
          <button type="button" onClick={() => setMobileGreetingOpen(false)} aria-label="Thu gọn lời chào" className="absolute right-1.5 top-1.5 rounded-full p-1 text-zinc-400 hover:bg-pink-50 dark:hover:bg-white/10">
            <Minus className="h-3 w-3" />
          </button>
        </div>
      )}
      <button type="button" onClick={onOpenChat} aria-label="Mở chat hỗ trợ Sachi" className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-pink-200 bg-white p-1 shadow-xl transition hover:-translate-y-1 dark:border-violet-800 dark:bg-[#211b38]">
        {showCustomImage ? (
          <img src={imageUrl} alt="Mascot chibi Sachi" className="h-full w-full object-contain" onError={() => imageUrl && setFailedImageUrl(imageUrl)} />
        ) : (
          <PixelCatMascot />
        )}
      </button>
      {collapsed && (
        <button type="button" onClick={() => setCollapsed(false)} aria-label="Mở lời chào mascot" className="absolute -left-1 -top-1 rounded-full border border-pink-200 bg-white p-1.5 text-pink-700 shadow dark:border-violet-800 dark:bg-[#211b38] dark:text-violet-200">
          <MessageCircle className="h-3 w-3" />
        </button>
      )}
      <button
        type="button"
        onClick={() => setMobileGreetingOpen((open) => !open)}
        aria-label={mobileGreetingOpen ? "Thu gọn lời chào" : "Mở lời chào mascot"}
        className="absolute -left-1 -top-1 rounded-full border border-pink-200 bg-white p-1.5 text-pink-700 shadow sm:hidden dark:border-violet-800 dark:bg-[#211b38] dark:text-violet-200"
      >
        <MessageCircle className="h-3 w-3" />
      </button>
    </aside>
  );
}

const stickerPositions = [
  { top: "19%", left: "3%" },
  { top: "35%", right: "3%" },
  { bottom: "24%", left: "4%" },
  { bottom: "18%", right: "5%" },
  { top: "58%", left: "1%" },
  { top: "72%", right: "2%" },
];

export function AmbientGifStickers({ stickers = [] }: { stickers?: AmbientSticker[] }) {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[2] overflow-hidden">
      {stickers.filter((sticker) => sticker.enabled && sticker.url.trim()).map((sticker, index) => (
        <img
          key={sticker.id}
          src={sticker.url}
          alt=""
          className="ambient-sticker absolute object-contain"
          style={{
            ...stickerPositions[index % stickerPositions.length],
            width: `${Math.min(160, Math.max(24, sticker.size))}px`,
            height: `${Math.min(160, Math.max(24, sticker.size))}px`,
            opacity: Math.min(0.45, Math.max(0.05, sticker.opacity / 100)),
            animationDelay: `${(index % 5) * -1.3}s`,
          }}
          loading="lazy"
        />
      ))}
    </div>
  );
}

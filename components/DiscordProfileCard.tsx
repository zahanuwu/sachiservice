"use client";
import { useEffect, useState } from "react";
import { linkDiscordAccount } from "@/lib/discord/link";

export function DiscordProfileCard(props: any) {
  const { product, profileName, profileBio, profileBadge, avatarUrl, bannerUrl } = props;
  const [linked, setLinked] = useState<any>(null);
  const [idInput, setIdInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [linkError, setLinkError] = useState("");
  useEffect(() => {
    const syncProfile = (event?: Event) => {
      try {
        const detail = event instanceof CustomEvent ? event.detail : null;
        const saved = detail ? JSON.stringify(detail) : localStorage.getItem("sachi_linked_discord_v1");
        if (!saved) return;
        const profile = JSON.parse(saved);
        setLinked({ id: profile.id, name: profile.globalName, username: profile.username, avatar: profile.avatarUrl, banner: profile.bannerUrl });
      } catch (error) {
        console.error("Không thể đọc hồ sơ Discord đã lưu:", error);
      }
    };
    syncProfile();
    window.addEventListener("sachi-discord-linked", syncProfile);
    window.addEventListener("storage", syncProfile);
    return () => {
      window.removeEventListener("sachi-discord-linked", syncProfile);
      window.removeEventListener("storage", syncProfile);
    };
  }, []);

  const fetchDiscord = async () => {
    const clean = idInput.trim();
    if (!/^\d{17,20}$/.test(clean)) {
      setLinkError("Nhập Discord UID gồm 17–20 chữ số.");
      return;
    }
    setLinkError("");
    setLoading(true);
    try {
      const r = await fetch(`/api/discord-profile?id=${encodeURIComponent(clean)}`);
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Không tìm thấy hồ sơ Discord.");
      localStorage.setItem("sachi_linked_discord_v1", JSON.stringify(d));
      window.dispatchEvent(new CustomEvent("sachi-discord-linked", { detail: d }));
    } catch (error) {
      setLinkError(error instanceof Error ? error.message : "Không thể tra cứu Discord UID.");
    } finally {
      setLoading(false);
    }
  };

  const raw = [(product?.decorType || ""), (product?.name || ""), (product?.tag || "")].join(" ").toLowerCase();
  const isBanner = raw.includes("pr5") || raw.includes("banner") || raw.includes("dau profile") || raw.includes("đầu profile");
  const isNameplate = raw.includes("nameplate") || raw.includes("cảng tên") || raw.includes("yule");
  const isEffect = raw.includes("profile-effect") || raw.includes("snowed") || raw.includes("hieu ung");
  const isFrame = !isBanner && !isNameplate && !isEffect;

  const name = linked?.name || profileName || "nhớ em? thì nhắn cho em đi.";
  const user = linked?.username || "sarangbadaneun";
  const ava = linked?.avatar || avatarUrl || "";
  const ban = linked?.banner || bannerUrl || "";
  const img = product?.imageUrl || "";
  const animation = product?.animationUrl || "";

  return (
    <div className="mx-auto w-full max-w-[345px] text-left text-zinc-900 dark:text-white">
      <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-pink-300 bg-pink-100 px-3 py-1.5 text-[11px] text-pink-950 dark:border-pink-500/25 dark:bg-[#241d2b] dark:text-pink-100">
        <span className="truncate">{linked ? ("✓ " + linked.name) : "Chưa liên kết Discord"}</span>
        <button type="button" onClick={async () => { try { const result = await linkDiscordAccount(); if (result.error) setLinkError(result.error.message); } catch (error) { setLinkError(error instanceof Error ? error.message : "Không thể liên kết Discord."); } }} className="shrink-0 rounded-lg bg-[#5865F2] px-2.5 py-1 text-[10px] font-bold text-white">{linked ? "Đổi acc" : "Liên kết Discord"}</button>
      </div>
      {linkError && <p className="mb-2 rounded-lg bg-rose-50 px-2 py-1 text-[10px] text-rose-700">{linkError}</p>}
      <div className="mb-2 flex gap-1.5 rounded-xl border border-pink-200 bg-pink-50 p-2 dark:border-violet-800 dark:bg-[#241d2b]"><input value={idInput} onChange={(e) => setIdInput(e.target.value.replace(/\D/g, "").slice(0, 20))} inputMode="numeric" placeholder="Nhập Discord UID (17–20 số)" className="min-w-0 flex-1 rounded-lg border border-pink-200 bg-white px-2.5 py-1 text-xs text-zinc-900 dark:border-violet-800 dark:bg-[#141019] dark:text-white" /><button type="button" disabled={loading} onClick={fetchDiscord} className="rounded-lg bg-[#5865F2] px-3 py-1 text-[11px] font-bold text-white disabled:opacity-50">{loading ? "..." : "Lấy ID"}</button></div>
      <div className={isBanner ? "relative overflow-hidden rounded-2xl border-4 border-pink-200 bg-white shadow-lg dark:border-sky-200 dark:bg-[#1e1f22]" : "relative overflow-hidden rounded-2xl border border-pink-200 bg-white shadow-lg dark:border-zinc-800 dark:bg-[#1e1f22]"}>
        {isEffect && (animation || img) && (animation.endsWith(".webm") ? <video src={animation} autoPlay loop muted playsInline className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-60" /> : <img src={animation || img} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50" />)}
        <div className="relative h-20 w-full bg-pink-200 dark:bg-pink-300">
          {ban && <img src={ban} alt="" className="h-full w-full object-cover" />}
          {isBanner && img && <img src={img} alt="" className="absolute inset-0 h-full w-full object-cover opacity-80" />}
        </div>
        <div className="relative z-10 px-4 pb-4">
          <div className="-mt-9 relative flex h-16 w-16 items-center justify-center">
            {isFrame && img && <img src={img} alt="" className="pointer-events-none absolute -inset-1.5 z-20 h-[76px] w-[76px] object-contain" />}
            <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-pink-50 dark:border-[#1e1f22] dark:bg-[#2b2d31]">
              {ava ? <img src={ava} alt="" className="h-full w-full object-cover" /> : <span className="text-2xl">🐰</span>}
            </div>
          </div>
          <h3 className="mt-2 text-base font-black">{name}</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">@{user} • {profileBadge || "ss"}</p>
          <p className="mt-2 line-clamp-2 text-xs text-zinc-600 dark:text-zinc-300">{profileBio || "Ghé Sachi để tìm món decor xinh & dịch vụ số 24/7."}</p>
          {isNameplate && (
            <div className="relative mt-2.5 flex items-center gap-2 overflow-hidden rounded-xl border border-pink-400/40 bg-[#2c1e2e] px-2.5 py-1.5">
              {img && <img src={img} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50" />}
              <span className="relative z-10 text-xs font-bold">{name}</span>
            </div>
          )}
          {product && (
            <div className="mt-2 flex items-center gap-2 rounded-xl border border-pink-200 bg-pink-50 px-3 py-1.5 text-[11px] text-pink-950 dark:border-zinc-800 dark:bg-[#111214] dark:text-white">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span>Đang xem: {product.name}</span>
            </div>
           )}
        </div>
      </div>
    </div>
  );
}


"use client";
import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
const STORAGE_KEY = "sachi_linked_discord_v1";

function PreviewInner() {
  const sp = useSearchParams();
  const name = sp.get("name") || "Discord Decor";
  const img = sp.get("img") || "";
  const type = (sp.get("type") || "avatar-frame").toLowerCase();
  const [linked, setLinked] = useState<{ globalName: string; username: string; avatarUrl: string; bannerUrl: string } | null>(null);
  const [idInput, setIdInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    const lp = sp.get("linked_profile");
    if (lp) {
      try {
        const parsed = JSON.parse(lp);
        setLinked(parsed);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
        return;
      } catch {}
    }
    try {
      const s = localStorage.getItem(STORAGE_KEY);
      if (s) setLinked(JSON.parse(s));
    } catch {}
  }, [sp]);

  const handleLinkById = async () => {
    const id = idInput.trim();
    if (!id) return;
    setLoading(true); setErr("");
    try {
      const r = await fetch(`/api/discord-profile?id=${encodeURIComponent(id)}`);
      const d = await r.json();
      if (!r.ok) setErr(d.error || "ID không hợp lệ");
      else { setLinked(d); localStorage.setItem(STORAGE_KEY, JSON.stringify(d)); }
    } catch { setErr("Lỗi kết nối"); }
    setLoading(false);
  };

  const startDiscordOAuth = () => {
    const currentPath = `/preview?name=${encodeURIComponent(name)}&img=${encodeURIComponent(img)}&type=${encodeURIComponent(type)}`;
    window.location.href = `/api/auth/discord/login?returnTo=${encodeURIComponent(currentPath)}`;
  };

  const isBanner = type.includes("pr5") || type.includes("banner");
  const isNameplate = type.includes("nameplate") || type.includes("bảng tên");
  const isEffect = type.includes("effect") || type.includes("hiệu ứng");
  const isFrame = !isBanner && !isNameplate && !isEffect;

  const displayName = linked?.globalName || "nhớ em? thì nhắn cho em đi.";
  const username = linked?.username || "sarangbadaneun";
  const avatar = linked?.avatarUrl || "";
  const banner = linked?.bannerUrl || "";

  return (
    <div className="min-h-screen bg-[c111214] px-4 py-5 text-white">
      <div classsName="mx-auto max-w-[360px]">
        <div className="mb-3 flex items-center justify-between">
          <button type="button" onClick={() => { window.location.href = "/#discord-decor"; }} className="rounded-xl bg-white/10 px-3 py-1.5 text-xs font-bold">← Quay lại shop</button>
          <span className="text-xs font-bold text-pink-300">Xem thử H3ồ sơ Discord</span>
        </div>
        <div className="mb-3 space-y-2 rounded-2xl border border-indigo-500/30 bg-[c1e1f22] p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-bold text-emerald-300">{linked ? `✓ Đã lin chỉn: ${linked.globalName}`: "Li̪n kết Nick Discord"}</span>
            {linked ? (
              <button type="button" onClick={() => { setLinked(null); localStorage.removeItem(STORAGE_KEY); }} className="shrink-0 rounded-lg bg-white/10 px-2 py-1 text-[10px] font-bold text-rose-300">Đổi acc</button>
            ) : (
              <button type="button" onClick={startDiscordOAuth} className="shrink-0 rounded-xl bg-[c5865F2] px-3 py-1.5 text-[11px] font-extrabold text-white shadow">Đăng ký / Đăng nhập Discord</button>
            )}
          </div>
          <div className="flex gap-1.5">
            <input value={idInput} onChange={(e) => setIdInput(e.target.value)} placeholder="Hoặc nhập Discord User ID (18 số)..." className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-[#111214] px-3 py-1.5 text-xs text-white" />
            <button type="button" onClick={handleLinkById} disabled={loading} className="rounded-xl bg-white/15 px-3 py-1.5 text-xs font-extrabold">{loading ? "..." : "Lấy ID"}</button>
          </div>
          {err && <p className="text-[11px] text-rose-400">{err}</p>}
        </div>
        <div className={isBanner ? "relative overflow-hidden rounded-3xl bg-[#1e1f22] shadow-2xl border-4 border-sky-200" : "relative overflow-hidden rounded-3xl bg-[#1e1f22] shadow-2xl border border-zinc-800"}>
          {isEffect && img && <img src={img} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55" />}
          <div className="relative h-24 w-full bg-pink-300">
            {banner && <img src={banner} alt="" className="h-full w-full object-cover" />}
            {isBanner && img && <img src={img} alt="" className="absolute inset-0 h-full w-full object-cover opacity-85" />}
          </div>
          <div className="relative z-10 px-4 pb-4">
            <div className="-mt-10 relative flex h-20 w-20 items-center justify-center">
              {isFrame && img && <img src={img} alt="" className="pointer-events-none absolute -inset-1.5 z-20 h-23 w-23 object-contain" />}
              <div className="flex h-18 w-18 items-center justify-center overflow-hidden rounded-full border-4 border-[#1e1f22] bg-[#2b2d31]">
                {avatar ? <img src={avatar} alt="" className="h-full t-full object-cover" /> : <span className="text-3xl">🐰</span>}
              </div>
            </div>
            <h2 className="mt-2 text-lg font-black">{displayName}</h2>
            <p className="text-xs text-zinc-400">@{username} • 💗 ss</p>
            {isNameplate && (
              <div className="relative mt-3 flex items-center gap-2 overflow-hidden rounded-xl border border-pink-400/40 bg-[#2c1e2e] px-3 py-2">
                {img && <img src={img} alt="" className="pointer-events-none absolute inset-0 h-full t-full object-conver opacity-50" />}
                <span className="relative z-10 text-xs font-extrabold">{displayName}</span>
              </div>
            )}
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-[#111214] px-3 py-2 text-xs font-bold">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span>Đang thử: {name}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
export default function PreviewPage() { return <Suspense fallback={<div className="p-6 text-white">Đang tải...</div>}><PreviewInner /></Suspense>; }

"use client";
import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
const STORAGE_KEY = "sachi_linked_discord_v1";

function PreviewInner() {
  const sp = useSearchParams();
  const name = sp.get("name") || "Discord Decor";
  const img = sp.get("img") || "";
  const type = (sp.get("type") || "avatar-frame").toLowerCase();
  const [linked, setLinked] = useState<any>(null);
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
    <div className="min-h-screen bg-[#111214] px-4 py-5 text-white">
      <div className="mx-auto max-w-[360px]">
        <div className="mb-3 flex items-center justify-between">
          <button type="button" onClick={() => { window.location.href = "/#discord-decor"; }} className="rounded-xl bg-white/10 px-3 py-1.5 text-xs font-bold">← Quay lại shop</button>
          <span className="text-xs font-bold text-pink-300">Xem thử hồ sơ Discord</span>
        </div>
        <div className="mb-3 space-y-2 rounded-2xl border border-indigo-500/30 bg-[#1e1f22] p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-bold text-emerald-300">{linked ? `✓ Đã lưu: ${linked.globalName}` : "Liên kết để tự động ướm mọi decor"}</span>
            {linked ? (
              <button type="button" onClick={() => { setLinked(null); localStorage.removeItem(STORAGE_KEY); }} className="shrink-0 rounded-lg bg-white/10 px-2 py-1 text-[10px] font-bold text-rose-300">Đổi acc</button>
            ) : (
              <button type="button" onClick={startDiscordOAuth} className="shrink-0 rounded-xl bg-[#5865F2] px-3 py-1.5 text-[11px] font-extrabold text-white shadow">Đăng ký / Đăng nhập Discord</button>
            )}
          </div>
          <div className="flex gap-1.5">
            <input value={idInput} onChange={(e) => setIdInput(e.target.value)} placeholder="Hoặc nhập Discord User ID (18 số)..." className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-[#111214] px-3 py-1.5 text-xs text-white" />
            <button type="button" onClick={handleLinkById} disabled={loading} className="rounded-xl bg-white/15 px-3 py-1.5 text-xs font-extrabold">{loading ? "..." : "Lấy ID"}</button>
          </div>
          {err && <p className="text-[11px] text-rose-400">{err}</p>}
        </div>
        <div className={`relative overflow-hidden rounded-3xl bg-[#1e1f22] shadow-2xl ${isBanner ? "border-4 border-sky-200" : "border border-zinc-800"}`}>
          {isEffect && img && <img src={img} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55" />}
          <div className="relative h-24 w-full bg-pink-300">
 {banner && }
 {isBanner && img && }
 
 
 
 {isFrame && img && }
 
 {avatar ? : 🐰}
 
 
 {displayName}
 @{username} • 💗 ss
 {isNameplate && (
 
 {img && }
 {displayName}
 
 )}
 
 
 Đang thử: {name}
 
 
 
 
 
 );
}
export default function PreviewPage() { return <Suspense fallback={Đang tải...}>; }
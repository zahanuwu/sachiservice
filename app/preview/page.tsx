"use client";
import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
const STORAGE_KEY = "sachi_linked_discord_v1";

function PreviewInner() {
  const sp = useSearchParams();
  const router = useRouter();
  const name = sp.get("name") || "Discord Decor";
  const img = sp.get("img") || "";
  const type = (sp.get("type") || "avatar-frame").toLowerCase();
  const [linked, setLinked] = useState<any>(null);
  const [idInput, setIdInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    try {
      const s = localStorage.getItem(STORAGE_KEY);
      if (s) setLinked(JSON.parse(s));
    } catch {}
  }, []);

  const handleLink = async () => {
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

  const isBanner = type.includes("pr5") || type.includes("banner");
  const isNameplate = type.includes("nameplate") || type.includes("bảng tên");
  const isEffect = type.includes("effect") || type.includes("hiệu ứng");
  const isFrame = !isBanner && !isNameplate && !isEffect;

  const displayName = linked?.globalName || "nhớ em? thì nhắn cho em đi.";
  const username = linked?.username || "sarangbadaneun";
  const avatar = linked?.avatarUrl || "";
  const banner = linked?.bannerUrl || "";

  return (
    <div className="min-h-screen bg-[#111214] px-4 py-6 text-white">
      <div className="mx-auto max-w-[360px]">
        <div className="mb-4 flex items-center justify-between">
          <button type="button" onClick={() => router.back()} className="rounded-xl bg-white/10 px-3 py-1.5 text-xs font-bold">← Quay lại shop</button>
          <span className="text-xs font-bold text-pink-300">Xem thử hồ sơ Discord</span>
        </div>
        <div className="mb-3 rounded-2xl border border-indigo-500/30 bg-[#1e1f22] p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-emerald-300">{linked ? `✓ Đã liên kết: ${linked.globalName}` : "Liên kết Discord cá nhân"}</span>
            {linked && <button type="button" onClick={() => { setLinked(null); localStorage.removeItem(STORAGE_KEY); }} className="text-[11px] text-rose-400">Gỡ liên kết</button>}
          </div>
          {!linked && (
            <div className="mt-2 flex gap-1.5">
              <input value={idInput} onChange={(e) => setIdInput(e.target.value)} placeholder="Nhập Discord User ID (18 số)..." className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-[#111214] px-3 py-1.5 text-xs text-white" />
              <button type="button" onClick={handleLink} disabled={loading} className="rounded-xl bg-[#5865F2] px-3 py-1.5 text-xs font-extrabold">{loading ? "..." : "Lấy PR5"}</button>
            </div>
          )}
          {err && <p className="mt-1 text-[11px] text-rose-400">{err}</p>}
        </div>
        <div className={`relative overflow-hidden rounded-3xl bg-[#1e1f22] shadow-2xl ${isBanner ? "border-4 border-sky-200" : "border border-zinc-800"}`}>
          {isEffect && img && <img src={img} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55" />}
          <div className="relative h-24 w-full bg-pink-300">
            {banner && <img src={banner} alt="" className="h-full w-full object-cover" />}
            {isBanner && img && <img src={img} alt="" className="absolute inset-0 h-full w-full object-cover opacity-85" />}
          </div>
          <div className="relative z-10 px-4 pb-4">
            <div className="-mt-10 relative flex h-20 w-20 items-center justify-center">
              {isFrame && img && <img src={img} alt="" className="pointer-events-none absolute -inset-1.5 z-20 h-23 w-23 object-contain" />}
              <div className="h-18 w-18 overflow-hidden rounded-full border-4 border-[#1e1f22] bg-[#2b2d31] flex items-center justify-center">
                {avatar ? <img src={avatar} alt="" className="h-full w-full object-cover" /> : <span className="text-3xl">🐰</span>}
              </div>
            </div>
            <h2 className="mt-2 text-lg font-black">{displayName}</h2>
            <p className="text-xs text-zinc-400">@{username} • 💗 ss</p>
            {isNameplate && (
              <div className="relative mt-3 flex items-center gap-2 overflow-hidden rounded-xl border border-pink-400/40 bg-[#2c1e2e] px-3 py-2">
                {img && <img src={img} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50" />}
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
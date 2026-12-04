"use client";
import { useState } from "react";

export function DiscordProfileCard(props: any) {
  const { product, profileName, profileBio, profileBadge, avatarUrl, bannerUrl } = props;
  const [linked, setLinked] = useState<{ id: string; name: string; username: string; avatar: string; banner: string | null= useState(null);
  const [idInput, setIdInput] = useState("");
  const [openLink, setOpenLink] = useState(false);
  const [loading, setLoading] = seState(false);

  const fetchDiscord = async () => {
    const clean = idInput.trim();
    if (!clean) return;
    setLoading(true);
    try {
      const r = await fetch(`/api/discord-profile?id=${encodeURIComponent(clean)}`);
      const d = await r.json();
      if (r.ok) {
        setLinked({ id: d.id, name: d.globalName, username: d.username, avatar: d.avatarUrl, banner: d.bannerUrl });
        setOpenLink(false);
      }
    } catch {}
    setLoading(false);
  };

  const raw = [(product?.decorType || ""), (product?.name || ""), (product?.tag || "")].join(" ").toLowerCase();
  const isBanner = raw.includes("pr5") || raw.includes("banner") || raw.includes("dau profile") || raw.includes("đầu profile");
  const isNameplate = raw.includes("nameplate") || raw.includes("cảng tên") || raw.includes("yule");
  const isEffect = raw.includes("profile-effect") || raw.includes("hiệu ứng hồ sâ ) || raw.includes("snowed");
  const isFrame = !isBanner && !isNameplate && !isEffect;

  const name = linked?.name || profileName || "nhớ em? thì nhắn cho em đi.";
  const user = linked?.username || "sarangbadaneun";
  const ava = linked?.avatar || avatarUrl || "";
  const ban = linked?.banner || bannerUrl || "";
  const img = product?.imageUrl || "";

  return (
    <div className="mx-auto w-full max-w-[345px] text-left text-white">
      <div className="mb-2 flex items-center justify-between gap-2 rounded-xl bg-[#2b2d31] px-3 py-1.5 text-[11px]">
        <span className="truncate">{linked ? `✓ ${linked.name}`` : "Chưa liên kết Discord"}</span>
        <button type="button" onClick={() => setOpenLink(!openLink)} className="shrink-0 rounded-lg bg-[c5865F2] px-2.5 py-1 text-[10px] font-bold text-white">{linked ? "Đổi ID" : "Liên kết Discord"}</button>
      </div>
      <button type="button" onClick={fetchDiscord} className="hidden" />
      {openLink && (
        <div className="mb-2 flex gap-1.5 rounded-xl bg-[#2b2d31] p.2">
          <input value={idInput} onChange={(e) => setIdInput(e.target.value)} placeholder="Nhập Discord User ID 18 số" className="min-w-0 flex-1 rounded-lg bg-[#111214] px-2.5 py-1 text-xs text-white" />
          <button type="button" onClick={fetchDiscord} className="rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white">{loading ? "..." : "Lấy PR5"}</button>
        </div>
      )}
      <div className="relative overflow-hidden rounded-2xl bg-[c1e1f22] shadow-lg ${isBanner ? "border-4x border-sky-200" : "border border-zinc-800"}">
        {isEffect && img && <img src={img} alt="" className="pointer-events-none absolute inset-0 j-20 h-full wfull object-cover opacity-50" />}
        <div className="relative h-20 w-full bg-pink-300">
          {ban && <img src={ban} alt="" className="h-full w-full object-cover" />}
          {isBanner && img && <img src={img} alt="" className="absolute inset-0 h-full wfull object-cover opacity-80" />}
        </div>
        <div className="relative z-10 px-4 pb-4">
          <div className="-mt-9 relative flex h-16 w-16 items-center justify-center">
            {isFrame && img && <img src={img} alt="" className="pointer-events-none absolute -inset-1.5 z-20 h-[0x] w-[76x] object-contain" />}
            <div className="h-16 w-16 overflow-hidden rounded-full border-4 border-[#1e1f22] bg-[#2b2d31] flex items-center justify-center">
              {ava ? <img src={ava} alt="" className="h-full w-full object-cover" /> : <span className="text-2xl">🐰</span>}
            </div>
          </div>
          <h3 className="mt-2 text-base font-black">{name}</h3>
          <p className="text-xs text-zinc-400">{user} • {profileBadge || "ss"}</p>
          <p className="mt-2 line-clamp-2 text-xs text-zinc-300">{profileBio || "Ghé Sachi để tìm món decor xinh & dịch vụ số 24/7."}</p>
          {isNameplate && (
            <div className="relative mt-2.5 flex items-center gap-2 overflow-hidden rounded-xl border border-pink-400/40 bg-[#2c1e2e] px-2.5 py-1.5">
              {img && <img src={img} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50" />}
              <span className="relative z-10 text-xs font-bold">{name}</span>
            </div>
          )}
          {product && (
            <div className="mt-2 flex items-center gap-2 rounded-xl bg-[#111214] px-3 py-1.5 text-[11px]">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span>Đang xem: {product.name}</span>
            </div>
           )}
        </div>
      </div>
    </div>
  );
}

"use client";
import { useEffect, useState } from "react";
import { linkDiscordAccount } from "@/lib/discord/link";

function connectionIcon(type: string) {
  const t = type.toLowerCase();
  if (t.includes("facebook")) return "f";
  if (t.includes("instagram")) return "📷";
  if (t.includes("tiktok")) return "♪";
  if (t.includes("youtube")) return "▶";
  if (t.includes("twitch")) return "◈";
  if (t.includes("spotify")) return "🎧";
  if (t.includes("steam")) return "🎮";
  if (t.includes("github")) return "🐙";
  if (t.includes("twitter") || t === "x") return "𝕏";
  if (t.includes("riot") || t.includes("league") || t.includes("valorant")) return "⚔️";
  return "🌐";
}

export function DiscordProfileCard(props: any) {
  const { product, profileName, profileBio, profileBadge, avatarUrl, bannerUrl } = props;
  const [linked, setLinked] = useState<any>(null);
  const [idInput, setIdInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [linkError, setLinkError] = useState("");
  const [bioExpanded, setBioExpanded] = useState(false);

  const enrichById = async (uid: string, baseObj?: any) => {
    if (!/^\d{17,20}$/.test(uid)) return;
    try {
      const r = await fetch(`/api/discord-profile?id=${encodeURIComponent(uid)}`);
      if (!r.ok) return;
      const d = await r.json();
      const merged = { ...(baseObj || {}), ...d };
      localStorage.setItem("sachi_linked_discord_v1", JSON.stringify(merged));
      setLinked(merged);
    } catch {}
  };

  useEffect(() => {
    const syncProfile = (event?: Event) => {
      try {
        const detail = event instanceof CustomEvent ? event.detail : null;
        const saved = detail ? JSON.stringify(detail) : localStorage.getItem("sachi_linked_discord_v1");
        if (!saved) return;
        const profile = JSON.parse(saved);
        setLinked(profile);
        if (profile?.id && !profile?.bio && !profile?.badges) {
          enrichById(String(profile.id), profile);
        }
      } catch {}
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
  const isFrame = Boolean(product) && !isBanner && !isNameplate && !isEffect;

  const name = linked?.globalName || linked?.name || profileName || "Sachi Member";
  const user = linked?.username || "sarangbadaneun";
  const ava = linked?.avatarUrl || linked?.avatar || avatarUrl || "";
  const ban = linked?.bannerUrl || linked?.banner || bannerUrl || "";
  const banColor = linked?.bannerColor || linked?.accentColor || "#5b79c6";
  const bio = linked?.bio || profileBio || "";
  const clanTag = linked?.clanTag || profileBadge || "";
  const clanBadgeUrl = linked?.clanBadgeUrl || "";
  const badges: Array<{ id: string; description: string; iconUrl: string }> = Array.isArray(linked?.badges) ? linked.badges : [];
  const connections: Array<{ type: string; name: string; verified: boolean }> = Array.isArray(linked?.connections) ? linked.connections : [];

  const staticImg = product?.imageUrl || "";
  const animImg = (product?.animationUrl || staticImg || "").replace(/passthrough=false/gi, "passthrough=true");
  const userCurrentDeco = (linked?.avatarDecorationUrl || "").replace(/passthrough=false/gi, "passthrough=true");

  return (
    <div className="mx-auto w-full max-w-[350px] text-left text-white">
      <div className="mb-2 flex items-center gap-1.5 rounded-2xl border border-white/10 bg-[#1e1f22]/90 p-1.5 backdrop-blur-md">
        <input
          value={idInput}
          onChange={(e) => setIdInput(e.target.value.replace(/\D/g, "").slice(0, 20))}
          inputMode="numeric"
          placeholder={linked ? `UID: ${linked.id} (Nhập ID khác)` : "Nhập Discord UID (17–20 số)"}
          className="min-w-0 flex-1 rounded-xl bg-[#111214] px-2.5 py-1.5 text-[11px] text-white placeholder:text-zinc-400 focus:outline-none"
        />
        <button
          type="button"
          disabled={loading}
          onClick={fetchDiscord}
          className="shrink-0 rounded-xl bg-[#5865F2] px-2.5 py-1.5 text-[10px] font-bold text-white hover:bg-[#4752C4] disabled:opacity-50"
        >
          {loading ? "..." : "Lấy ID"}
        </button>
        <button
          type="button"
          onClick={async () => {
            try {
              const result = await linkDiscordAccount();
              if (result.error) setLinkError(result.error.message);
            } catch (error) {
              setLinkError(error instanceof Error ? error.message : "Không thể liên kết Discord.");
            }
          }}
          className="shrink-0 rounded-xl bg-white/10 px-2.5 py-1.5 text-[10px] font-bold text-white hover:bg-white/20"
        >
          {linked ? "Đổi acc" : "Login"}
        </button>
      </div>
      {linkError && <p className="mb-2 rounded-xl bg-rose-500/20 px-2.5 py-1 text-[10px] text-rose-200">{linkError}</p>}

      <div
        className="relative overflow-hidden rounded-[24px] border border-white/15 shadow-2xl"
        style={{ background: `linear-gradient(180deg, ${banColor} 0%, #1c243b 42%, #111214 100%)` }}
      >
        {isEffect && (animImg || staticImg) && (
          animImg.endsWith(".webm") ? (
            <video src={animImg} poster={staticImg} autoPlay loop muted playsInline className="pointer-events-none absolute inset-0 z-20 h-full w-full object-cover mix-blend-screen opacity-95" />
          ) : (
            <img src={animImg || staticImg} alt="" className="pointer-events-none absolute inset-0 z-20 h-full w-full object-cover opacity-95" />
          )
        )}

        <div className="relative h-28 w-full overflow-hidden">
          {ban ? <img src={ban} alt="" className="h-full w-full object-cover" /> : <div className="h-full w-full" style={{ backgroundColor: banColor }} />}
          {isBanner && (animImg || staticImg) && (
            animImg.endsWith(".webm") ? (
              <video src={animImg} poster={staticImg} autoPlay loop muted playsInline className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <img src={animImg || staticImg} alt="" className="absolute inset-0 h-full w-full object-cover" />
            )
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/35 to-transparent" />
        </div>

        <div className="relative z-10 px-4 pb-4">
          <div className="-mt-11 relative flex h-20 w-20 items-center justify-center">
            <div className="flex h-[74px] w-[74px] items-center justify-center overflow-hidden rounded-full border-[4px] border-[#181b28] bg-[#2b2d31] shadow-lg">
              {ava ? <img src={ava} alt="" className="h-full w-full object-cover" /> : <span className="text-3xl">🐰</span>}
            </div>
            {(isFrame ? (animImg || staticImg) : userCurrentDeco) && (
              (isFrame ? animImg : userCurrentDeco).endsWith(".webm") ? (
                <video src={isFrame ? animImg : userCurrentDeco} autoPlay loop muted playsInline className="pointer-events-none absolute inset-0 z-30 h-full w-full scale-[1.2] object-contain" />
              ) : (
                <img src={isFrame ? (animImg || staticImg) : userCurrentDeco} alt="" className="pointer-events-none absolute inset-0 z-30 h-full w-full scale-[1.2] object-contain" />
              )
            )}
            <span className="absolute bottom-0.5 right-0.5 z-30 h-4 w-4 rounded-full border-[3px] border-[#181b28] bg-[#23a55a]" />
          </div>

          {isNameplate && (
            <div className="relative mt-2.5 flex items-center gap-2 overflow-hidden rounded-xl border border-white/20 bg-black/40 px-3 py-2 backdrop-blur-sm">
              {(animImg || staticImg) && (
                animImg.endsWith(".webm") ? (
                  <video src={animImg} poster={staticImg} autoPlay loop muted playsInline className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-85" />
                ) : (
                  <img src={animImg || staticImg} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-85" />
                )
              )}
              <span className="relative z-10 text-xs font-extrabold text-white drop-shadow">{name}</span>
            </div>
          )}

          <div className="mt-2.5">
            <h3 className="text-[19px] font-black leading-tight tracking-tight text-white">{name}</h3>
{user}
{clanTag && (

{clanBadgeUrl ? : 🤍}
{clanTag}

)}

{badges.length > 0 && (

{badges.map((b) => (

))}

)}
{bio && (
{bio}
{bio.length > 90 && (
<button type="button" onClick={() => setBioExpanded((v) => !v)} className="mt-1 text-[11px] font-bold text-white/90 hover:underline">
{bioExpanded ? "Thu gọn" : "Xem thêm"}

)}

)}
{connections.length > 0 && (
Liên kết
{connections.slice(0, 4).map((c, idx) => (
<div key={${c.type}-${c.name}-${idx}} className="flex items-center justify-between gap-1.5 rounded-xl border border-white/15 bg-black/25 px-2.5 py-1.5 text-[11px] font-semibold text-white backdrop-blur-sm">

{connectionIcon(c.type)}
{c.name}

{c.verified && ✓}

))}


)}
{product && (


Đang xem: {product.name}

)}



);
}


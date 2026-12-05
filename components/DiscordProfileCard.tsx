"use client";
import React, { useEffect, useState } from "react";
import { linkDiscordAccount } from "@/lib/discord/link";

const h = React.createElement;

const THEME_PRESETS = [
  { name: "Xanh Tím", c1: "#5b79c6", c2: "#161b2e" },
  { name: "Hồng Mơ", c1: "#d96b9f", c2: "#26162c" },
  { name: "Tím Đêm", c1: "#7c5dfa", c2: "#171429" },
  { name: "Xanh Băng", c1: "#4aa3ba", c2: "#12232c" },
  { name: "Vàng Đào", c1: "#d4845a", c2: "#291a16" },
  { name: "Tối Chuẩn", c1: "#2b2d31", c2: "#111214" },
];

let cachedEffects: Map<string, string[]> | null = null;
let cachedNameplates: Map<string, string> | null = null;

function normKey(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

async function loadDiscordMediaRegistry() {
  if (cachedEffects && cachedNameplates && (cachedEffects.size > 0 || cachedNameplates.size > 0)) {
    return { effects: cachedEffects, nameplates: cachedNameplates };
  }
  const effects = new Map<string, string[]>();
  const nameplates = new Map<string, string>();
  await Promise.all([
    fetch("https://jsdelivr.net")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        const list = Array.isArray(data) ? data : (data.profile_effect_configs || []);
        for (const item of list) {
          const title = String(item?.title || item?.name || "");
          const id = String(item?.id || item?.sku_id || "");
          const layers: string[] = [];
          if (Array.isArray(item?.effects)) {
            for (const ef of item.effects) {
              if (ef && typeof ef.src === "string") layers.push(ef.src);
            }
          }
          if (layers.length > 0) {
            if (id) effects.set("id:" + id, layers);
            if (title) effects.set("name:" + normKey(title), layers);
          }
        }
      })
      .catch(() => {}),
    fetch("https://jsdelivr.net")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!Array.isArray(data)) return;
        for (const item of data) {
          const title = String(item?.title || item?.name || "");
          const id = String(item?.id || item?.sku_id || "");
          const asset = String(item?.asset || item?.src || item?.url || "");
          const animUrl = asset.startsWith("http")
            ? asset
            : asset
              ? "https://discordapp.com" + asset.replace(/^\/+/, "") + "asset.webm"
              : "";
          if (animUrl) {
            if (id) nameplates.set("id:" + id, animUrl);
            if (title) nameplates.set("name:" + normKey(title), animUrl);
          }
        }
      })
      .catch(() => {}),
  ]);
  cachedEffects = effects;
  cachedNameplates = nameplates;
  return { effects, nameplates };
}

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
  const [primaryColor, setPrimaryColor] = useState("#5b79c6");
  const [accentColor, setAccentColor] = useState("#161b2e");
  const [resolvedLayers, setResolvedLayers] = useState<string[]>([]);
  const [resolvedNameplateAnim, setResolvedNameplateAnim] = useState("");

  const enrichById = async (uid: string, baseObj?: any) => {
    if (!/^\d{17,20}$/.test(uid)) return;
    try {
      const r = await fetch("/api/discord-profile?id=" + encodeURIComponent(uid));
      if (!r.ok) return;
      const d = await r.json();
      const merged = { ...(baseObj || {}), ...d };
      localStorage.setItem("sachi_linked_discord_v1", JSON.stringify(merged));
      setLinked(merged);
      if (merged.bannerColor) setPrimaryColor(merged.bannerColor);
      if (merged.accentColor && merged.accentColor !== merged.bannerColor) setAccentColor(merged.accentColor);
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
        if (profile?.bannerColor) setPrimaryColor(profile.bannerColor);
        if (profile?.accentColor && profile?.accentColor !== profile?.bannerColor) setAccentColor(profile.accentColor);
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

  const raw = [(product?.decorType || ""), (product?.name || ""), (product?.tag || "")].join(" ").toLowerCase();
  const isBundle = raw.includes("bundle");
  const isProfileFrame = raw.includes("profile-frame") || raw.includes("profile frame");
  const isBanner = raw.includes("pr5") || raw.includes("banner") || raw.includes("dau profile") || raw.includes("đầu profile");
  const isNameplate = raw.includes("nameplate") || raw.includes("cảng tên");
  const isEffect = raw.includes("profile-effect") || raw.includes("profile effect") || isBundle;
  const isFrame = Boolean(product) && !isBanner && !isNameplate && !isEffect && !isProfileFrame;

  const staticImg = (product?.imageUrl || "").replace(/passthrough=false/gi, "passthrough=true");
  const animImg = (product?.animationUrl || staticImg || "").replace(/passthrough=false/gi, "passthrough=true");

  useEffect(() => {
    let alive = true;
    const baseLayers: string[] = Array.isArray(product?.effectLayers) && product.effectLayers.length > 0
      ? product.effectLayers
      : (animImg || staticImg ? [animImg || staticImg] : []);
    setResolvedLayers(baseLayers);
    setResolvedNameplateAnim(animImg || staticImg);

    if (product) {
      loadDiscordMediaRegistry().then(({ effects, nameplates }) => {
        if (!alive) return;
        const sku = String(product.sku || product.sku_id || "").replace("discord-shop-", "");
        const keyName = normKey(String(product.name || "").replace(/\s*bundle\s*/gi, ""));
        if (isEffect) {
          const matchedEf = effects.get("id:" + sku) || effects.get("name:" + keyName);
          if (matchedEf && matchedEf.length > 0) setResolvedLayers(matchedEf);
        }
        if (isNameplate) {
          const matchedNp = nameplates.get("id:" + sku) || nameplates.get("name:" + keyName);
          if (matchedNp) setResolvedNameplateAnim(matchedNp);
        }
      });
    }
    return () => { alive = false; };
  }, [product, isEffect, isNameplate, animImg, staticImg]);

  const fetchDiscord = async () => {
    const clean = idInput.trim();
    if (!/^\d{17,20}$/.test(clean)) {
      setLinkError("Nhập Discord UID gồm 17–20 chữ số.");
      return;
    }
    setLinkError("");
    setLoading(true);
    try {
      const r = await fetch("/api/discord-profile?id=" + encodeURIComponent(clean));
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

  const name = linked?.globalName || linked?.name || profileName || "Sachi Member";
  const user = linked?.username || "sarangbadaneun";
  const ava = linked?.avatarUrl || linked?.avatar || avatarUrl || "";
  const ban = linked?.bannerUrl || linked?.banner || bannerUrl || "";
  const bio = linked?.bio || profileBio || "";
  const clanTag = linked?.clanTag || profileBadge || "";
  const clanBadgeUrl = linked?.clanBadgeUrl || "";
  const badges: Array<{ id: string; description: string; iconUrl: string }> = Array.isArray(linked?.badges) ? linked.badges : [];
  const connections: Array<{ type: string; name: string; verified: boolean }> = Array.isArray(linked?.connections) ? linked.connections : [];

  const userCurrentDeco = (linked?.avatarDecorationUrl || "").replace(/passthrough=false/gi, "passthrough=true");
  const frameSrc = isFrame ? (animImg || staticImg) : userCurrentDeco;

  const renderMedia = (src: string, poster: string, cls: string, keyPrefix: string) => {
    if (!src) return null;
    if (src.includes(".webm") || src.endsWith("/animated")) {
      return h("video", {
        key: keyPrefix + "-" + src,
        src,
        poster,
        autoPlay: true,
        loop: true,
        muted: true,
        playsInline: true,
        onError: (e: any) => {
          if (poster && e?.currentTarget) {
const img = document.createElement("img");
img.src = poster;
img.className = cls;
e.currentTarget.replaceWith(img);
}
},
className: cls,
});
}
return h("img", {
key: keyPrefix + "-" + src,
src,
alt: "",
onError: (e: any) => {
if (poster && e?.currentTarget && e.currentTarget.src !== poster) {
e.currentTarget.src = poster;
}
},
className: cls,
});
};
return h(
"div",
{ className: "mx-auto w-full max-w-[350px] text-left text-white" },
h(
"div",
{ className: "mb-1.5 flex items-center gap-1.5 rounded-2xl border border-pink-200 bg-pink-50/90 p-1.5 dark:border-violet-800/70 dark:bg-[#241d2b]/90" },
h("input", {
value: idInput,
onChange: (e: any) => setIdInput(e.target.value.replace(/\D/g, "").slice(0, 20)),
inputMode: "numeric",
placeholder: linked ? "UID: " + linked.id : "Nhập Discord UID (17–20 số)",
className: "min-w-0 flex-1 rounded-xl border border-pink-200 bg-white px-2.5 py-1.5 text-[11px] text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:border-violet-800 dark:bg-[#141019] dark:text-white",
}),
h("button", { type: "button", disabled: loading, onClick: fetchDiscord, className: "shrink-0 rounded-xl bg-[#5865F2] px-2.5 py-1.5 text-[10px] font-bold text-white hover:bg-[#4752C4] disabled:opacity-50" }, loading ? "..." : "Lấy ID"),
h(
"button",
{
type: "button",
onClick: async () => {
try {
const result = await linkDiscordAccount();
if (result.error) setLinkError(result.error.message);
} catch (error) {
setLinkError(error instanceof Error ? error.message : "Không thể liên kết Discord.");
}
},
className: "shrink-0 rounded-xl border border-pink-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-pink-700 hover:bg-pink-100 dark:border-violet-700 dark:bg-violet-950 dark:text-violet-200",
},
linked ? "Đổi acc" : "Login",
),
),
h(
"div",
{ className: "mb-2 flex items-center justify-between gap-1.5 rounded-2xl border border-pink-200/80 bg-pink-50/70 px-2.5 py-1.5 dark:border-violet-800/60 dark:bg-[#241d2b]/70" },
h("span", { className: "text-[10px] font-bold text-pink-800 dark:text-violet-200" }, "2 màu nền:"),
h(
"div",
{ className: "flex items-center gap-1" },
THEME_PRESETS.map((p, i) =>
h("button", {
key: i,
type: "button",
title: p.name,
onClick: () => { setPrimaryColor(p.c1); setAccentColor(p.c2); },
style: { background: "linear-gradient(135deg, " + p.c1 + " 50%, " + p.c2 + " 50%)" },
className: "h-4 w-4 rounded-full border border-white/80 shadow-xs transition hover:scale-110",
}),
),
),
h(
"div",
{ className: "flex items-center gap-1" },
h("input", { type: "color", value: primaryColor, onChange: (e: any) => setPrimaryColor(e.target.value), title: "Màu trên", className: "h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0" }),
h("input", { type: "color", value: accentColor, onChange: (e: any) => setAccentColor(e.target.value), title: "Màu dưới", className: "h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0" }),
),
),
linkError && h("p", { className: "mb-2 rounded-xl bg-rose-500/20 px-2.5 py-1 text-[10px] text-rose-200" }, linkError),
h(
"div",
{
className: "relative overflow-hidden rounded-[24px] border border-white/20 shadow-2xl transition-all duration-300",
style: { background: "linear-gradient(180deg, " + primaryColor + " 0%, " + accentColor + " 58%, #0f1014 100%)" },
},
isProfileFrame && renderMedia(animImg || staticImg, staticImg, "pointer-events-none absolute inset-0 z-30 h-full w-full object-fill", "pf"),
isEffect && resolvedLayers.map((layerSrc, idx) =>
renderMedia(layerSrc, staticImg, "pointer-events-none absolute inset-0 z-20 h-full w-full object-cover", "ef-" + idx),
),
h(
"div",
{ className: "relative h-28 w-full overflow-hidden" },
ban ? h("img", { src: ban, alt: "", className: "h-full w-full object-cover" }) : h("div", { className: "h-full w-full", style: { backgroundColor: primaryColor } }),
isBanner && renderMedia(animImg || staticImg, staticImg, "absolute inset-0 h-full w-full object-cover", "ban"),
h("div", { className: "pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/35 to-transparent" }),
),
h(
"div",
{ className: "relative z-10 px-4 pb-4" },
h(
"div",
{ className: "-mt-11 relative flex h-20 w-20 items-center justify-center" },
h(
"div",
{ className: "flex h-[74px] w-[74px] items-center justify-center overflow-hidden rounded-full border-[4px] border-[#181b28] bg-[#2b2d31] shadow-lg" },
ava ? h("img", { src: ava, alt: "", className: "h-full w-full object-cover" }) : h("span", { className: "text-3xl" }, "🐰"),
),
frameSrc && renderMedia(frameSrc, staticImg, "pointer-events-none absolute inset-0 z-30 h-full w-full scale-[1.2] object-contain", "frame"),
h("span", { className: "absolute bottom-0.5 right-0.5 z-30 h-4 w-4 rounded-full border-[3px] border-[#181b28] bg-[#23a55a]" }),
),
isNameplate &&
h(
"div",
{ className: "relative mt-2.5 flex items-center gap-2 overflow-hidden rounded-xl border border-white/25 bg-black/40 px-3 py-2 backdrop-blur-sm" },
renderMedia(resolvedNameplateAnim || animImg || staticImg, staticImg, "pointer-events-none absolute inset-0 h-full w-full object-cover", "np"),
h("span", { className: "relative z-10 text-xs font-extrabold text-white drop-shadow" }, name),
),
h(
"div",
{ className: "mt-2.5" },
h("h3", { className: "text-[19px] font-black leading-tight tracking-tight text-white" }, name),
h(
"div",
{ className: "mt-1 flex flex-wrap items-center gap-1.5 text-xs text-white/85" },
h("span", null, user),
clanTag &&
h(
"span",
{ className: "inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-white" },
clanBadgeUrl ? h("img", { src: clanBadgeUrl, alt: "", className: "h-3.5 w-3.5 object-contain" }) : h("span", null, "🤍"),
h("span", null, clanTag),
),
),
),
badges.length > 0 &&
h(
"div",
{ className: "mt-2.5 inline-flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-black/25 px-2.5 py-1.5 backdrop-blur-sm" },
badges.map((b) => h("img", { key: b.id, src: b.iconUrl, alt: b.description, title: b.description, className: "h-5 w-5 object-contain" })),
),
bio &&
h(
"div",
{ className: "mt-3 text-[12px] leading-relaxed text-white/95" },
h("p", { className: bioExpanded ? "whitespace-pre-line" : "line-clamp-3 whitespace-pre-line" }, bio),
bio.length > 90 &&
h(
"button",
{ type: "button", onClick: () => setBioExpanded((v) => !v), className: "mt-1 text-[11px] font-bold text-white/90 hover:underline" },
bioExpanded ? "Thu gọn" : "Xem thêm",
),
),
connections.length > 0 &&
h(
"div",
{ className: "mt-3" },
h("p", { className: "mb-1.5 text-[11px] font-bold text-white/80" }, "Liên kết"),
h(
"div",
{ className: "grid grid-cols-2 gap-1.5" },
connections.slice(0, 4).map((c, idx) =>
h(
"div",
{ key: idx, className: "flex items-center justify-between gap-1.5 rounded-xl border border-white/15 bg-black/25 px-2.5 py-1.5 text-[11px] font-semibold text-white backdrop-blur-sm" },
h(
"div",
{ className: "flex min-w-0 items-center gap-1.5" },
h("span", { className: "flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white/15 text-[10px]" }, connectionIcon(c.type)),
h("span", { className: "truncate" }, c.name),
),
c.verified && h("span", { className: "shrink-0 text-[10px] text-emerald-300" }, "✓"),
),
),
),
),
product &&
h(
"div",
{ className: "mt-3 flex items-center gap-2 rounded-xl border border-white/10 bg-black/35 px-3 py-2 text-[11px] font-semibold text-white backdrop-blur-sm" },
h("span", { className: "h-2 w-2 shrink-0 rounded-full bg-[#23a55a]" }),
h("span", { className: "truncate" }, "Đang xem: " + product.name),
),
),
),
);
}

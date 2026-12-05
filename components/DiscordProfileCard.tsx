"use client";
import React, { useEffect, useState } from "react";
import { linkDiscordAccount } from "@/lib/discord/link";
import catalogData from "@/data/discordCatalogCache.json";

const h = React.createElement;
const DISCORD_CDN = "https://" + "cdn" + ".discordapp" + ".com";

const THEME_PRESETS = [
  { name: "Xanh TÃ­m", c1: "#5b79c6", c2: "#161b2e" },
  { name: "Há»“ng MÆ¡", c1: "#d96b9f", c2: "#26162c" },
  { name: "TÃ­m ÄÃªm", c1: "#7c5dfa", c2: "#171429" },
  { name: "Xanh BÄƒng", c1: "#4aa3ba", c2: "#12232c" },
  { name: "VÃ ng ÄÃ o", c1: "#d4845a", c2: "#291a16" },
  { name: "Tá»‘i Chuáº©n", c1: "#2b2d31", c2: "#111214" },
];

function normalizeAssetUrl(rawUrl: string, kind: "nameplate" | "frame" | "effect" | "other"): string {
  const u = String(rawUrl || "").trim();
  if (!u) return "";
  if (u.includes("bundle-fg") || u.includes("bundle-bg") || u.includes("1572013")) return "";
  if (u.includes("/media/v1/collectibles-shop/")) {
    if (/\/static(\?.*)?$/i.test(u)) {
      return u.replace(/\/static(\?.*)?$/i, "/animated");
    }
    if (!u.includes("/animated") && !u.includes("/video")) {
      return u.split("?")[0];
    }
  }
  return u;
}

function connectionIcon(type: string) {
  const t = type.toLowerCase();
  if (t.includes("facebook")) return "f";
  if (t.includes("instagram")) return "🌸";
  if (t.includes("tiktok")) return "â™ª";
  if (t.includes("youtube")) return "â–¶";
  if (t.includes("twitch")) return "â—ˆ";
  if (t.includes("spotify")) return "🌸";
  if (t.includes("steam")) return "🌸";
  if (t.includes("github")) return "🌸";
  if (t.includes("twitter") || t === "x") return "ð•";
  if (t.includes("riot") || t.includes("league") || t.includes("valorant")) return "âš”ï¸";
  return "🌸";
}

export function DiscordProfileCard(props: any) {
const { product, profileName, profileBio, profileBadge, avatarUrl, bannerUrl } = props;


  const resolvedProduct = (() => {
    if (!product) return null;
    const list = Array.isArray(catalogData) ? catalogData : ((catalogData as any)?.items || []);
    const normName = (s: string) => String(s || "").toLowerCase().replace(/\b(bundle|pack|set|combo|pr5|avatar|decoration|frame|profile|effect|nameplate|discord|nitro)\b/gi, " ").replace(/[^a-z0-9]+/g, " ").trim();
    const target = normName(product.name || "");
    if (!target) return product;
    const hit = list.find((it: any) => {
      const k = normName(it?.name || "");
      return k === target || (k.length >= 4 && target.length >= 4 && (k.includes(target) || target.includes(k)));
    });
    if (!hit) return product;
    return {
      ...product,
      imageUrl: hit.imageUrl && !String(hit.imageUrl).includes("1572013") ? hit.imageUrl : product.imageUrl,
      animationUrl: hit.animationUrl || product.animationUrl,
      videoUrl: hit.videoUrl || (product as any).videoUrl,
      bundleParts: hit.bundleParts || (product as any).bundleParts,
    };
  })();

  
  const [linked, setLinked] = useState<any>(null);
  const [idInput, setIdInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [linkError, setLinkError] = useState("");
  const [bioExpanded, setBioExpanded] = useState(false);
  const [replayTick, setReplayTick] = useState(0);
  const [primaryColor, setPrimaryColor] = useState("#5b79c6");
  const [accentColor, setAccentColor] = useState("#161b2e");

  const enrichById = async (uid: string, baseObj?: any) => {
    if (!/^d{17,20}$/.test(uid)) return;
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

  const decorType = String(resolvedProduct?.decorType || "").toLowerCase();
  const raw = [decorType, (resolvedProduct?.name || ""), (resolvedProduct?.tag || "")].join(" ").toLowerCase();

  const catalogItems: any[] = Array.isArray(catalogData) ? catalogData : ((catalogData as any)?.items || []);
  const normW = (s: string) =>
    s
      .toLowerCase()
      .replace(/\b(bundle|pack|set|combo|avatar|decoration|frame|profile|effect|nameplate|discord|nitro)\b/gi, " ")
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
      .split(/\s+/)
      .filter((w) => w.length >= 2);

  const matchedCatalogItem = product
    ? catalogItems.find((c: any) => (resolvedProduct.id && c.id === resolvedProduct.id) || (resolvedProduct.name && c.name === resolvedProduct.name))
    : null;

  const bp: any = { ...(matchedCatalogItem?.bundleParts || {}), ...(resolvedProduct?.bundleParts || {}) };
  if (
    product &&
    (decorType === "bundle" || decorType === "bundle-combo" || raw.includes("bundle")) &&
    (!bp.avatarFrameUrl || !bp.profileFrameUrl || !bp.effectUrl || !bp.nameplateUrl)
  ) {
    const rawItems: any[] = Array.isArray((product as any).items)
      ? (product as any).items
      : Array.isArray(matchedCatalogItem?.items)
        ? matchedCatalogItem.items
        : [];
    for (const sub of rawItems) {
      const st = String(sub.decorType || sub.type || "").toLowerCase();
      const su = sub.animationUrl || sub.videoUrl || sub.imageUrl || "";
      if (!su) continue;
      if ((st.includes("avatar") || st === "frame") && !bp.avatarFrameUrl) bp.avatarFrameUrl = su;
      if ((st.includes("profile-frame") || st.includes("profile frame") || st.includes("banner") || st.includes("pr5")) && !bp.profileFrameUrl) bp.profileFrameUrl = su;
      if (st.includes("effect") && !bp.effectUrl) bp.effectUrl = su;
      if (st.includes("nameplate") && !bp.nameplateUrl) bp.nameplateUrl = su;
    }

    const bw = normW(String(resolvedProduct.name || ""));
    for (const c of catalogItems) {
      const ct = String(c.decorType || "").toLowerCase();
      if (!ct || ct.includes("bundle")) continue;
      const cw = normW(String(c.name || ""));
      const overlap = bw.filter((w) => cw.includes(w)).length;
      if (bw.length > 0 && cw.length > 0 && overlap >= 1 && (overlap >= Math.min(2, bw.length) || bw.length === 1 || overlap / bw.length >= 0.5)) {
        const u = c.animationUrl || c.videoUrl || c.imageUrl || "";
        if (!u || u.includes("bundle-fg") || u.includes("bundle-bg")) continue;
        if ((ct === "avatar-frame" || ct === "avatar-decoration") && !bp.avatarFrameUrl) bp.avatarFrameUrl = u;
        if (ct === "profile-frame" && !bp.profileFrameUrl) bp.profileFrameUrl = u;
        if (ct === "profile-effect" && !bp.effectUrl) bp.effectUrl = u;
        if (ct === "nameplate" && !bp.nameplateUrl) bp.nameplateUrl = u;
      }
    }
  }

  const isBundle = decorType === "bundle" || decorType === "bundle-combo" || raw.includes("bundle");
  const isProfileFrame = !isBundle && (decorType === "profile-frame" || raw.includes("profile-frame") || raw.includes("profile frame") || raw.includes("pr5") || raw.includes("vÃ²m") || raw.includes("khung há»“ sÆ¡"));
  const isBanner = !isBundle && !isProfileFrame && (decorType === "banner" || raw.includes("banner"));
  const isNameplate = !isBundle && (decorType === "nameplate" || raw.includes("nameplate") || raw.includes("cáº£ng tÃªn"));
  const isEffect = !isBundle && (decorType === "profile-effect" || raw.includes("profile-effect") || raw.includes("profile effect"));
  const isAvatarFrame = Boolean(resolvedProduct) && !isBundle && !isProfileFrame && !isBanner && !isNameplate && !isEffect;

  const rawStaticImg = normalizeAssetUrl(resolvedProduct?.imageUrl || "", "other");
  const staticImg = (decorType === "bundle" || decorType === "bundle-combo" || raw.includes("bundle")) ? "" : rawStaticImg;
  const animImg = normalizeAssetUrl(
    resolvedProduct?.animationUrl || resolvedProduct?.imageUrl || "",
    isNameplate ? "nameplate" : "other",
  );

  const activeAvatarFrame = isBundle
    ? normalizeAssetUrl(bp.avatarFrameUrl || "", "other")
    : isAvatarFrame
      ? (animImg || staticImg)
      : "";
  const activeProfileFrame = isBundle
    ? normalizeAssetUrl(bp.profileFrameUrl || "", "nameplate")
    : isProfileFrame
      ? normalizeAssetUrl(resolvedProduct?.animationUrl || resolvedProduct?.imageUrl || "", "nameplate")
      : "";
  const activeEffect = isBundle
    ? normalizeAssetUrl(bp.effectUrl || "", "nameplate")
    : isEffect
      ? normalizeAssetUrl(resolvedProduct?.animationUrl || resolvedProduct?.imageUrl || "", "nameplate")
      : "";
  const activeNameplate = isBundle
    ? normalizeAssetUrl(bp.nameplateUrl || "", "nameplate")
    : isNameplate
      ? normalizeAssetUrl(resolvedProduct?.animationUrl || resolvedProduct?.videoUrl || resolvedProduct?.imageUrl || "", "nameplate")
      : "";
  const rawVideoUrl = String(resolvedProduct?.videoUrl || "");
  const videoImg = isNameplate
    ? (rawVideoUrl || (activeNameplate.includes("/animated") ? activeNameplate.replace(/\/animated(\?.*)?$/, "/video") : ""))
    : rawVideoUrl;

  const fetchDiscord = async () => {
    const clean = idInput.trim();
    if (!/^d{17,20}$/.test(clean)) {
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

  const userCurrentDeco = normalizeAssetUrl(linked?.avatarDecorationUrl || "", "other");
  const frameSrc = activeAvatarFrame || userCurrentDeco;

  const renderAnimatedImage = (src: string, fallback: string, cls: string, keyPrefix: string) => {
    if (!src) return null;
    if (src.endsWith(".webm") || src.endsWith("/video")) {
      return h("video", {
        key: keyPrefix + "-" + replayTick + "-" + src,
        src,
        poster: fallback,
        autoPlay: true,
        loop: true,
        muted: true,
        playsInline: true,
        className: cls,
      });
    }
    return h("img", {
      key: keyPrefix + "-" + src,
      src: replayTick > 0 ? src + (src.includes("?") ? "&" : "?") + "_r=" + replayTick : src,
      alt: "",
      onError: (e: any) => {
        const el = e.currentTarget as HTMLImageElement;
        if (el.src.includes("/animated") && !el.dataset.triedStatic) {
          el.dataset.triedStatic = "1";
          el.src = el.src.replace(/\/animated(\?.*)?$/, "/static?passthrough=true");
          return;
        }
        if (fallback && el.src !== fallback && !el.dataset.triedFallback) {
          el.dataset.triedFallback = "1";
          el.src = fallback;
          return;
        }
        el.style.display = "none";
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
onChange: (e: any) => setIdInput(e.target.value.replace(/D/g, "").slice(0, 20)),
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
linked ? "\u0110\u1ed5i acc" : "Login",
),
),
h(
"div",
{ className: "mb-2 flex items-center justify-between gap-1.5 rounded-2xl border border-pink-200/80 bg-pink-50/70 px-2.5 py-1.5 dark:border-violet-800/60 dark:bg-[#241d2b]/70" },
h("span", { className: "text-[10px] font-bold text-pink-800 dark:text-violet-200" }, "2 m\u00e0u n\u1ec1n:"),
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
h("input", { type: "color", value: primaryColor, onChange: (e: any) => setPrimaryColor(e.target.value), title: "M\u00e0u tr\u00ean", className: "h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0" }),
h("input", { type: "color", value: accentColor, onChange: (e: any) => setAccentColor(e.target.value), title: "M\u00e0u d\u01b0\u1edbi", className: "h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0" }),
),
),
linkError && h("p", { className: "mb-2 rounded-xl bg-rose-500/20 px-2.5 py-1 text-[10px] text-rose-200" }, linkError),
h(
"div",
{ className: "relative mt-20 overflow-visible" },
activeProfileFrame &&
        renderAnimatedImage(
          activeProfileFrame,
          "",
          "pointer-events-none absolute -top-24 -inset-x-3 z-30 h-[calc(100%+104px)] w-[calc(100%+24px)] max-w-none object-fill drop-shadow-xl",
          "pf",
        ),
h(
"div",
{
className: "relative overflow-hidden rounded-[24px] border border-white/20 shadow-2xl transition-all duration-300",
style: { background: "linear-gradient(180deg, " + primaryColor + " 0%, " + accentColor + " 58%, #0f1014 100%)" },
},
activeEffect &&
          renderAnimatedImage(
            activeEffect,
            "",
            "pointer-events-none absolute inset-0 z-20 h-full w-full object-cover object-top",
            "ef-loop",
          ),
        isEffect && videoImg && videoImg !== activeEffect &&
          renderAnimatedImage(
            videoImg,
            "",
            "pointer-events-none absolute inset-0 z-20 h-full w-full object-cover object-top",
            "ef-intro",
          ),
h(
"div",
{ className: "relative h-28 w-full overflow-hidden" },
ban
? h("img", { src: ban, alt: "", className: "h-full w-full object-cover" })
: h("div", { className: "h-full w-full", style: { backgroundColor: primaryColor } }),
isBanner && renderAnimatedImage(animImg || staticImg, staticImg, "absolute inset-0 h-full w-full object-cover", "ban"),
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
ava ? h("img", { src: ava, alt: "", className: "h-full w-full object-cover" }) : h("span", { className: "text-3xl" }, "🌸"),
),
frameSrc &&
renderAnimatedImage(
frameSrc,
staticImg,
"pointer-events-none absolute inset-0 z-30 h-full w-full scale-[1.22] object-contain",
"frame",
),
h("span", { className: "absolute bottom-0.5 right-0.5 z-30 h-4 w-4 rounded-full border-[3px] border-[#181b28] bg-[#23a55a]" }),
),
activeNameplate &&
h(
"div",
{ className: "relative mt-2.5 flex h-11 items-center gap-2.5 overflow-hidden rounded-xl border border-white/25 bg-black/50 px-3 shadow-md" },
renderAnimatedImage(
            videoImg || activeNameplate,
staticImg,
"pointer-events-none absolute inset-0 h-full w-full object-cover",
"np",
),
h("div", { className: "pointer-events-none absolute inset-0 bg-gradient-to-r from-black/55 via-black/20 to-transparent" }),
h(
"div",
{ className: "relative z-10 flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/40 bg-[#2b2d31]" },
ava ? h("img", { src: ava, alt: "", className: "h-full w-full object-cover" }) : h("span", { className: "text-xs" }, "🌸"),
),
h("span", { className: "relative z-10 truncate text-xs font-extrabold text-white drop-shadow" }, name),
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
clanBadgeUrl ? h("img", { src: clanBadgeUrl, alt: "", className: "h-3.5 w-3.5 object-contain" }) : h("span", null, "🌸"),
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
h("p", { className: bioExpanded ? "Thu g\u1ecdn" : "Xem th\u00eam" }, bio),
bio.length > 90 &&
h(
"button",
{ type: "button", onClick: () => setBioExpanded((v) => !v), className: "mt-1 text-[11px] font-bold text-white/90 hover:underline" },
bioExpanded ? "Thu g\u1ecdn" : "Xem th\u00eam",
),
),
connections.length > 0 &&
h(
"div",
{ className: "mt-3" },
h("p", { className: "mb-1.5 text-[11px] font-bold text-white/80" }, "Li\u00ean k\u1ebft"),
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
c.verified && h("span", { className: "shrink-0 text-[10px] text-emerald-300" }, "âœ“"),
),
),
),
),
product &&
h(
"div",
{ className: "mt-3 flex items-center gap-2 rounded-xl border border-white/10 bg-black/35 px-3 py-2 text-[11px] font-semibold text-white backdrop-blur-sm" },
h("span", { className: "h-2 w-2 shrink-0 rounded-full bg-[#23a55a]" }),
h("span", { className: "truncate" }, "\u0110ang xem: " + resolvedProduct.name),
),
),
),
),
);
}

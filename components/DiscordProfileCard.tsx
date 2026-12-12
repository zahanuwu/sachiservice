"use client";
import React, { useEffect, useState } from "react";
import { linkDiscordAccount } from "@/lib/discord/link";
import catalogData from "@/data/discordCatalogCache.json";
import type {
  CatalogProduct,
  DiscordEffectLayerInput,
  DiscordProfileFrameLayer,
} from "@/data/sachiData";
import { DiscordEffectLayers } from "./DiscordEffectLayers";
import { DiscordProfileFrameShell } from "./DiscordBundlePreview";

const h = React.createElement;

type DiscordCardBundleSub = {
  sku?: string;
  sku_id?: string;
  id?: string;
  decorType?: string;
  type?: string | number;
  url?: string;
  animationUrl?: string;
  videoUrl?: string;
  imageUrl?: string;
  effectLayers?: DiscordEffectLayerInput[];
  profileFrameLayers?: DiscordProfileFrameLayer[];
};

type DiscordCardProduct = CatalogProduct & {
  videoUrl?: string;
  items?: DiscordCardBundleSub[];
};

type LinkedDiscordProfile = {
  id: string;
  username: string;
  global_name?: string;
  displayName?: string;
  globalName?: string;
  name?: string;
  pronouns?: string;
  avatarUrl?: string;
  avatar?: string;
  bannerUrl?: string;
  banner?: string;
  avatarDecorationUrl?: string;
  bio?: string;
  customStatus?: string;
  clanTag?: string;
  clanBadgeUrl?: string;
  badges?: Array<{ id: string; description: string; iconUrl: string }>;
  connections?: Array<{ type: string; name: string; verified: boolean }>;
};

function isLinkedDiscordProfile(value: unknown): value is LinkedDiscordProfile {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "username" in value &&
    typeof value.username === "string"
  );
}

function normalizeAssetUrl(rawUrl: string, kind: "nameplate" | "frame" | "effect" | "other" = "other") {
  let u = String(rawUrl || "").trim();
  if (!u || u.includes("{it.asset}")) return "";
  if (kind === "nameplate") {
    u = u.replace(new RegExp("/static(\\?.*)?$", "i"), "/animated");
  } else if ((kind === "effect" || kind === "frame") && u.includes("/media/v1/collectibles-shop/") && !u.includes("?")) {
    u = u + "?passthrough=true";
  } else if (u.includes("https://discordapp.com") && !u.includes("?")) {
    u = u + "?size=320&passthrough=true";
  }
  return u;
}

function effectLayer(layer: DiscordEffectLayerInput) {
  return typeof layer === "string" ? { src: layer } : layer;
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

export function DiscordProfileCard(props: {
  product?: DiscordCardProduct;
  profileName?: string;
  profileBio?: string;
  avatarUrl?: string;
  bannerUrl?: string;
}) {
  const { product: rawProduct, profileName, profileBio, avatarUrl, bannerUrl } = props;

  const liveMatch = (() => {
    if (!rawProduct?.name) return null;
    const list = Array.isArray(catalogData) ? catalogData : ((catalogData as any)?.items || []);
    const clean = (s: string) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const target = clean(rawProduct.name);
    if (!target) return null;
    return list.find((it: any) => rawProduct?.sku && String(it?.sku) === String(rawProduct.sku)) ||
      list.find((it: any) => clean(it?.name || "") === target) ||
      null;
  })();
  const product = liveMatch
    ? {
        ...rawProduct,
        animationUrl: liveMatch.animationUrl || rawProduct?.animationUrl,
        videoUrl: liveMatch.videoUrl || (rawProduct as any)?.videoUrl,
        imageUrl: liveMatch.imageUrl && !String(liveMatch.imageUrl).includes("1572013") ? liveMatch.imageUrl : rawProduct?.imageUrl,
        effectLayers: liveMatch.effectLayers || rawProduct?.effectLayers,
        bundleParts: liveMatch.bundleParts || (rawProduct as any)?.bundleParts,
      }
    : rawProduct;

  const [linked, setLinked] = useState<LinkedDiscordProfile | null>(null);
  const [idInput, setIdInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [linkError, setLinkError] = useState("");
  const [bioExpanded, setBioExpanded] = useState(false);
  const [profileTheme, setProfileTheme] = useState<"light" | "dark">("dark");
  const isLightProfile = profileTheme === "light";
  const profileMainText = isLightProfile ? "text-zinc-900" : "text-white";
  const profileMutedText = isLightProfile ? "text-zinc-600" : "text-white/75";

  const enrichById = async (uid: string, baseObj?: LinkedDiscordProfile) => {
    if (!/^\d{17,20}$/.test(uid)) return;
    try {
      const r = await fetch("/api/discord-profile?id=" + encodeURIComponent(uid));
      if (!r.ok) throw new Error(`Discord profile lookup failed (${r.status}).`);
      const payload: unknown = await r.json();
      if (!isLinkedDiscordProfile(payload)) {
        throw new Error("Discord profile response is missing an ID or username.");
      }
      const merged = { ...(baseObj || {}), ...payload };
      localStorage.setItem("sachi_linked_discord_v1", JSON.stringify(merged));
      setLinked(merged);
    } catch (error) {
      console.error("Could not enrich the linked Discord profile:", error);
    }
  };

  useEffect(() => {
    const syncProfile = (event?: Event) => {
      try {
        const detail = event instanceof CustomEvent ? event.detail : null;
        const saved = detail ?? localStorage.getItem("sachi_linked_discord_v1");
        if (!saved) return;
        const profile: unknown = typeof saved === "string" ? JSON.parse(saved) : saved;
        if (!isLinkedDiscordProfile(profile)) {
          throw new Error("Saved Discord profile is missing an ID or username.");
        }
        setLinked(profile);
        if (profile?.id && profile.pronouns === undefined) {
          enrichById(String(profile.id), profile);
        }
      } catch (error) {
        console.error("Could not read the linked Discord profile:", error);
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

  const decorType = String(product?.decorType || "").toLowerCase();
  const raw = [decorType, (product?.name || ""), (product?.tag || "")].join(" ").toLowerCase();

  const catalogItems: any[] = Array.isArray(catalogData) ? catalogData : ((catalogData as any)?.items || []);
  const matchedCatalogItem = product
    ? catalogItems.find((c: any) =>
        (product.sku && String(c.sku) === String(product.sku)) ||
        (product.id && String(c.id) === String(product.id)) ||
        (product.name && String(c.name).toLowerCase() === String(product.name).toLowerCase())
      )
    : null;

  const bp: any = { ...(matchedCatalogItem?.bundleParts || {}), ...(product?.bundleParts || {}) };
  if (
    product &&
    (decorType === "bundle" || decorType === "bundle-combo" || raw.includes("bundle"))
  ) {
    const rawItems: DiscordCardBundleSub[] = Array.isArray(product.items)
      ? product.items
      : Array.isArray(bp.items)
        ? bp.items
        : [];
    const typeByCode: Record<string, string> = {
      "0": "avatar-frame",
      "1": "profile-effect",
      "2": "nameplate",
      "3": "profile-frame",
    };
    for (const sub of rawItems) {
      const sku = String(sub.sku || sub.sku_id || sub.id || "");
      const catalogPart = catalogItems.find((item) => sku && String(item.sku) === sku);
      const type = String(sub.decorType || typeByCode[String(sub.type)] || "").toLowerCase();
      const url = sub.url || sub.animationUrl || sub.videoUrl || sub.imageUrl ||
        catalogPart?.animationUrl || catalogPart?.imageUrl || "";
      const effectLayers = Array.isArray(sub.effectLayers) && sub.effectLayers.length
        ? sub.effectLayers
        : catalogPart?.effectLayers;
      if (type === "avatar-frame" && !bp.avatarFrameUrl && url) {
        bp.avatarFrameSku = sku || bp.avatarFrameSku;
        bp.avatarFrameUrl = url;
      } else if (type === "profile-frame" && !bp.profileFrameUrl && url) {
        bp.profileFrameSku = sku || bp.profileFrameSku;
        bp.profileFrameUrl = url;
      } else if (type === "nameplate" && !bp.nameplateUrl && url) {
        bp.nameplateSku = sku || bp.nameplateSku;
        bp.nameplateUrl = url;
      } else if (type === "profile-effect" && !bp.effectUrl && (url || effectLayers?.length)) {
        bp.effectSku = sku || bp.effectSku;
        bp.effectLayers = effectLayers;
        bp.effectUrl = url || effectLayer(effectLayers[0]).src;
      }
    }
  }

  const isBundle = decorType === "bundle" || decorType === "bundle-combo" || raw.includes("bundle");
  const isProfileFrame = !isBundle && (decorType === "profile-frame" || raw.includes("profile-frame") || raw.includes("profile frame") || raw.includes("pr5"));
  const isBanner = !isBundle && !isProfileFrame && (decorType === "banner" || raw.includes("banner"));
  const isNameplate = !isBundle && (decorType === "nameplate" || raw.includes("nameplate") || raw.includes("cảng tên"));
  const isEffect = !isBundle && (decorType === "profile-effect" || raw.includes("profile-effect") || raw.includes("profile effect"));
  const isAvatarFrame = Boolean(product) && !isBundle && !isProfileFrame && !isBanner && !isNameplate && !isEffect;

  const rawStaticImg = normalizeAssetUrl(product?.imageUrl || "", "other");
  const staticImg = (decorType === "bundle" || decorType === "bundle-combo" || raw.includes("bundle")) ? "" : rawStaticImg;
  const animImg = normalizeAssetUrl(
    product?.animationUrl || product?.imageUrl || "",
    isNameplate ? "nameplate" : "other",
  );

  const activeAvatarFrame = isBundle
    ? normalizeAssetUrl(bp.avatarFrameUrl || "", "other")
    : isAvatarFrame
      ? (animImg || staticImg)
      : "";
  const activeProfileFrame = isBundle
    ? normalizeAssetUrl(bp.profileFrameUrl || "", "frame")
    : isProfileFrame
      ? normalizeAssetUrl(product?.animationUrl || product?.imageUrl || "", "frame")
      : "";
  const rawEffectLayers: DiscordEffectLayerInput[] = isBundle
    ? (Array.isArray(bp.effectLayers) && bp.effectLayers.length > 0 ? bp.effectLayers : (bp.effectUrl ? [bp.effectUrl] : []))
    : isEffect
      ? (Array.isArray((product as any)?.effectLayers) && (product as any).effectLayers.length > 0
          ? (product as any).effectLayers
          : Array.isArray(matchedCatalogItem?.effectLayers) && matchedCatalogItem.effectLayers.length > 0
            ? matchedCatalogItem.effectLayers
            : (product?.animationUrl || product?.imageUrl ? [product.animationUrl || product.imageUrl] : []))
      : [];
  const rawProfileFrameLayers: DiscordProfileFrameLayer[] = isBundle
    ? (Array.isArray(bp.profileFrameLayers) ? bp.profileFrameLayers : [])
    : Array.isArray(product?.profileFrameLayers)
      ? product.profileFrameLayers
      : Array.isArray(matchedCatalogItem?.profileFrameLayers)
        ? matchedCatalogItem.profileFrameLayers
        : [];
  const activeEffectLayers = rawEffectLayers
    .map((layer) => ({
      ...effectLayer(layer),
      src: normalizeAssetUrl(effectLayer(layer).src, "effect"),
    }))
    .filter((layer) => layer.src && !layer.src.includes("bundle-fg"));
  const activeProfileFrameLayers = rawProfileFrameLayers
    .map((layer) => ({
      ...layer,
      src: normalizeAssetUrl(layer.src, "frame"),
    }))
    .filter((layer) => layer.src);
  const activeNameplate = isBundle
    ? normalizeAssetUrl(bp.nameplateUrl || "", "nameplate")
    : isNameplate
      ? animImg
      : "";
  const videoImg = activeNameplate?.startsWith("/discord-effects/")
    ? activeNameplate
    : activeNameplate && activeNameplate.endsWith("/animated")
      ? activeNameplate
      : (product?.videoUrl || "");

  const fetchDiscord = async () => {
    const clean = idInput.replace(/\D/g, "").slice(0, 20);
    if (!/^\d{17,20}$/.test(clean)) {
      setLinkError("Nhập Discord UID gồm 17–20 chữ số.");
      return;
    }
    setLinkError("");
    setLoading(true);
    try {
      const r = await fetch("/api/discord-profile?id=" + encodeURIComponent(clean));
      const payload: unknown = await r.json();
      if (!r.ok) {
        const message =
          typeof payload === "object" &&
          payload !== null &&
          "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : "Không tìm thấy hồ sơ Discord.";
        throw new Error(message);
      }
      if (!isLinkedDiscordProfile(payload)) {
        throw new Error("Hồ sơ Discord không có UID hoặc username hợp lệ.");
      }
      localStorage.setItem("sachi_linked_discord_v1", JSON.stringify(payload));
      window.dispatchEvent(new CustomEvent("sachi-discord-linked", { detail: payload }));
    } catch (error) {
      setLinkError(error instanceof Error ? error.message : "Không thể tra cứu Discord UID.");
    } finally {
      setLoading(false);
    }
  };

  const name = linked
    ? linked.global_name || linked.globalName || linked.displayName || linked.name || linked.username
    : profileName || "Sachi Member";
  const user = linked?.username || "sachi_member";
  const ava = linked?.avatarUrl || linked?.avatar || avatarUrl || "";
  const ban = linked?.bannerUrl || linked?.banner || bannerUrl || "";
  const bio = linked ? linked.bio || "" : profileBio || "";
  const customStatus = linked?.customStatus || "";
  const pronouns = linked?.pronouns || "";
  const clanTag = linked?.clanTag || "";
  const clanBadgeUrl = linked?.clanBadgeUrl || "";
  const badges: Array<{ id: string; description: string; iconUrl: string }> = Array.isArray(linked?.badges) ? linked.badges : [];
  const connections: Array<{ type: string; name: string; verified: boolean }> = Array.isArray(linked?.connections) ? linked.connections : [];

  const userCurrentDeco = normalizeAssetUrl(linked?.avatarDecorationUrl || "", "other");
  const frameSrc = activeAvatarFrame || userCurrentDeco;
  const profileFrameLayers = activeProfileFrameLayers.length > 0
    ? activeProfileFrameLayers
    : activeProfileFrame
      ? [{ src: activeProfileFrame, order: "front" as const }]
      : [];

  const renderAnimatedImage = (
    src: string,
    fallback: string,
    cls: string,
    keyPrefix: string,
    style?: React.CSSProperties,
  ) => {
    if (!src) return null;
    if (/\.(?:webm|mp4)(?:[?#]|$)|\/video(?:[?#]|$)/i.test(src)) {
      return h("video", {
        key: keyPrefix + "-" + src,
        src,
        autoPlay: true,
        loop: true,
        muted: true,
        playsInline: true,
        preload: "auto",
        ref: (v: HTMLVideoElement | null) => {
          if (!v || v.dataset.initPlay) return;
          v.dataset.initPlay = "1";
          v.muted = true;
          v.defaultMuted = true;
          v.setAttribute("muted", "");
          v.setAttribute("playsinline", "");
          v.setAttribute("webkit-playsinline", "");
          const swapToImg = () => {
            if (v && fallback && !v.dataset.fellBack && v.parentNode) {
              v.dataset.fellBack = "1";
              const img = document.createElement("img");
              img.src = fallback;
              img.className = cls;
              v.replaceWith(img);
            }
          };
          const pr = v.play();
          if (pr && typeof pr.catch === "function") pr.catch(swapToImg);
          setTimeout(() => {
            if (v && (v.paused || v.readyState < 2 || v.videoWidth === 0)) swapToImg();
          }, 800);
        },
        onError: (e: any) => {
          const v = e?.currentTarget;
          if (v && fallback && !v.dataset.fellBack) {
            v.dataset.fellBack = "1";
            const img = document.createElement("img");
            img.src = fallback;
            img.className = cls;
            v.replaceWith(img);
          }
        },
        className: cls,
        style,
      });
    }
    return h("img", {
      key: keyPrefix + "-" + src,
      src,
      alt: "",
      onError: (e: any) => {
        const el = e?.currentTarget;
        if (!el) return;
        if (el.src.endsWith("/animated") && !el.dataset.triedPassStatic) {
          el.dataset.triedPassStatic = "1";
          el.src = el.src.replace(/\/animated$/, "/static?passthrough=true");
          return;
        }
        if (el.src.endsWith("/static") && !el.dataset.triedPassStatic) {
          el.dataset.triedPassStatic = "1";
          el.src = el.src + "?passthrough=true";
          return;
        }
        if (fallback && el.src !== fallback && !el.dataset.triedFb) {
          el.dataset.triedFb = "1";
          el.src = fallback;
          return;
        }
        el.style.display = "none";
      },
      className: cls,
      style,
    });
  };

  return h(
    "div",
    { className: "mx-auto w-full max-w-[390px] text-left " + profileMainText },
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
linked ? "\u0110\u1ed5i acc" : "Login",
),
),
h(
"div",
{ className: "mb-2 flex items-center justify-between gap-1.5 rounded-2xl border border-pink-200/80 bg-pink-50/70 px-2.5 py-1.5 dark:border-violet-800/60 dark:bg-[#241d2b]/70" },
h("span", { className: "text-[10px] font-bold text-pink-800 dark:text-violet-200" }, "N\u1ec1n h\u1ed3 s\u01a1:"),
h(
"div",
{ className: "flex items-center gap-1" },
h("button", {
type: "button",
title: "N\u1ec1n S\u00e1ng",
"aria-label": "Chuy\u1ec3n sang n\u1ec1n s\u00e1ng",
"aria-pressed": profileTheme === "light",
onClick: () => setProfileTheme("light"),
className: "flex h-8 w-9 items-center justify-center rounded-xl border border-pink-200 bg-white text-base transition hover:bg-pink-50 aria-pressed:border-pink-500 aria-pressed:ring-2 aria-pressed:ring-pink-200 dark:border-violet-800 dark:bg-[#141019] dark:aria-pressed:border-violet-400",
}, "\u2600\ufe0f"),
h("button", {
type: "button",
title: "N\u1ec1n T\u1ed1i",
"aria-label": "Chuy\u1ec3n sang n\u1ec1n t\u1ed1i",
"aria-pressed": profileTheme === "dark",
onClick: () => setProfileTheme("dark"),
className: "flex h-8 w-9 items-center justify-center rounded-xl border border-pink-200 bg-white text-base transition hover:bg-pink-50 aria-pressed:border-pink-500 aria-pressed:ring-2 aria-pressed:ring-pink-200 dark:border-violet-800 dark:bg-[#141019] dark:aria-pressed:border-violet-400",
}, "\ud83c\udf19"),
),
),
linkError && h("p", { className: "mb-2 rounded-xl bg-rose-500/20 px-2.5 py-1 text-[10px] text-rose-200" }, linkError),
h(
DiscordProfileFrameShell,
{
layers: profileFrameLayers,
className: "w-full max-w-[324px]",
renderAsset: (src, assetClassName, key) => renderAnimatedImage(src, "", assetClassName, key),
},
h(
"div",
{
className: "relative isolate flex h-full w-full flex-col overflow-hidden rounded-[20px] border border-white/20 shadow-2xl transition-all duration-300",
style: {
background: profileTheme === "light"
? "linear-gradient(180deg, #f8f5ef 0%, #ebe8e2 58%, #d9d7d2 100%)"
: "linear-gradient(180deg, #2b2d31 0%, #1e1f22 58%, #111214 100%)",
},
},
h(
"div",
{ className: "pointer-events-none absolute inset-0 z-[30] overflow-hidden rounded-[20px]" },
h(DiscordEffectLayers, {
layers: activeEffectLayers,
className: "pointer-events-none absolute inset-0 h-full w-full object-fill",
}),
),
h(
"div",
{ className: "relative z-[20] flex h-full flex-col rounded-[20px]" },
h(
"div",
{ className: "relative isolate h-[176px] w-full shrink-0 overflow-hidden sm:h-[190px]" },
ban
? h("img", { src: ban, alt: "", className: "h-full w-full object-cover" })
: h("div", { className: "h-full w-full", style: { backgroundColor: profileTheme === "light" ? "#e5e2dc" : "#2b2d31" } }),
isBanner && renderAnimatedImage(animImg || staticImg, staticImg, "absolute inset-0 h-full w-full object-cover", "ban"),
h("div", { className: "pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/35 to-transparent" }),
),
h(
"div",
{ className: "relative z-10 flex flex-1 flex-col px-4 pb-4" },
h(
"div",
{ className: "-mt-12 relative flex h-24 w-24 items-center justify-center" },
h(
"div",
{ className: "absolute inset-0 m-auto flex h-[78px] w-[78px] items-center justify-center overflow-hidden rounded-full shadow-lg " + (frameSrc ? "" : "border-[4px] " + (isLightProfile ? "border-zinc-300 bg-zinc-100" : "border-[#181b28] bg-[#2b2d31]")) },
ava ? h("img", { src: ava, alt: "", className: "h-full w-full object-cover" }) : h("span", { className: "text-3xl" }, "🐰"),
),
frameSrc &&
renderAnimatedImage(
frameSrc,
staticImg,
"pointer-events-none absolute -inset-[18%] z-20 h-[136%] w-[136%] max-w-none object-contain",
"frame",
),
 h("span", { className: "absolute bottom-0.5 right-0.5 z-30 h-4 w-4 rounded-full border-[3px] " + (isLightProfile ? "border-zinc-100 bg-[#23a55a]" : "border-[#181b28] bg-[#23a55a]") }),
),
h(
"div",
{ className: "mt-2.5" },
h("h3", { className: "text-[19px] font-black leading-tight tracking-tight " + profileMainText }, name),
h(
"div",
{ className: "mt-1 flex flex-wrap items-center gap-1.5 text-xs " + profileMutedText },
h("span", null, "@" + user),
pronouns && h("span", null, pronouns),
clanTag &&
h(
"span",
{ className: "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-bold " + (isLightProfile ? "border-zinc-300 bg-zinc-900/5 text-zinc-800" : "border-white/15 bg-white/10 text-white") },
clanBadgeUrl ? h("img", { src: clanBadgeUrl, alt: "", className: "h-3.5 w-3.5 object-contain" }) : h("span", null, "🤍"),
h("span", null, clanTag),
),
),
customStatus &&
h("p", { className: "mt-1 text-[11px] leading-4 " + profileMutedText }, customStatus),
badges.length > 0 &&
h(
"div",
{ className: "mt-2 inline-flex flex-wrap items-center gap-2 rounded-xl border px-2.5 py-1.5 backdrop-blur-sm " + (isLightProfile ? "border-zinc-300 bg-white/60" : "border-white/10 bg-black/25") },
badges.map((b) => h("img", { key: b.id, src: b.iconUrl, alt: b.description, title: b.description, className: "h-5 w-5 object-contain" })),
),
h("div", { className: "mt-3 flex items-center gap-5 border-b border-white/10 text-[11px] font-bold text-white/60" },
h("span", { className: "border-b-2 border-[#5865F2] px-1 pb-2 text-white" }, "Chính"),
h("span", { className: "px-1 pb-2" }, "Hoạt Động"),
h("span", { className: "px-1 pb-2" }, "Danh Sách Mong Muốn"),
),
),
activeNameplate &&
h(
"div",
{ className: "relative mt-2.5 flex h-11 items-center gap-2.5 overflow-hidden rounded-xl border px-3 shadow-md " + (isLightProfile ? "border-zinc-300 bg-zinc-800" : "border-white/25 bg-black/50") },
renderAnimatedImage(
videoImg || activeNameplate,
activeNameplate,
"pointer-events-none absolute inset-0 h-full w-full object-cover",
"np",
),
h("div", { className: "pointer-events-none absolute inset-0 bg-gradient-to-r from-black/30 via-transparent to-transparent" }),
h(
"div",
{ className: "relative z-10 flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border " + (isLightProfile ? "border-white/70 bg-zinc-200" : "border-white/40 bg-[#2b2d31]") },
ava ? h("img", { src: ava, alt: "", className: "h-full w-full object-cover" }) : h("span", { className: "text-xs" }, "🐰"),
),
h("span", { className: "relative z-10 truncate text-xs font-extrabold text-white drop-shadow" }, name),
),
bio &&
h(
"div",
{ className: "mt-3 min-h-[100px] rounded-xl border px-3 py-2.5 text-[12px] leading-relaxed " + (isLightProfile ? "border-zinc-300 bg-white/60 text-zinc-800" : "border-white/10 bg-black/20 text-white/95") },
h("p", { className: "mb-1 text-[10px] font-bold uppercase tracking-wide opacity-70" }, "Giới thiệu về tôi"),
h("p", { className: (bioExpanded ? "" : "line-clamp-3 ") + "whitespace-pre-line" }, bio),
bio.length > 90 &&
h(
"button",
{ type: "button", onClick: () => setBioExpanded((v) => !v), className: "mt-1 text-[11px] font-bold " + (isLightProfile ? "text-zinc-700" : "text-white/90") + " hover:underline" },
bioExpanded ? "Thu g\u1ecdn" : "Xem th\u00eam",
),
),
connections.length > 0 &&
h(
"div",
{ className: "mt-3" },
h("p", { className: "mb-1.5 text-[11px] font-bold " + profileMutedText }, "Li\u00ean k\u1ebft"),
h(
"div",
{ className: "grid grid-cols-2 gap-1.5" },
connections.slice(0, 4).map((c, idx) =>
h(
"div",
{ key: idx, className: "flex items-center justify-between gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold backdrop-blur-sm " + (isLightProfile ? "border-zinc-300 bg-white/70 text-zinc-800" : "border-white/15 bg-black/25 text-white") },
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
{ className: "mt-3 flex min-h-[96px] items-center gap-3 rounded-xl border px-3 py-2 text-[11px] font-semibold backdrop-blur-sm " + (isLightProfile ? "border-zinc-300 bg-white/70 text-zinc-800" : "border-white/10 bg-black/35 text-white") },
h("span", { className: "h-2 w-2 shrink-0 rounded-full bg-[#23a55a]" }),
h("div", { className: "min-w-0" },
h("p", { className: "text-[10px] font-bold uppercase tracking-wide opacity-75" }, "Đang hoạt động"),
h("p", { className: "truncate" }, "Đang xem: " + product.name),
),
),
!product &&
h(
"div",
{ className: "mt-3 flex min-h-[96px] items-center gap-3 rounded-xl border px-3 py-2 text-[11px] font-semibold backdrop-blur-sm " + (isLightProfile ? "border-zinc-300 bg-white/70 text-zinc-800" : "border-white/10 bg-black/35 text-white") },
h("span", { className: "h-2 w-2 shrink-0 rounded-full bg-[#23a55a]" }),
h("div", null,
h("p", { className: "text-[10px] font-bold uppercase tracking-wide opacity-75" }, "Đang hoạt động"),
h("p", { className: "truncate" }, "Thư giãn cùng Sachi Cloud"),
),
),
),
),
),
),
);
}

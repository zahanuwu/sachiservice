"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Eye } from "lucide-react";
import type {
  CatalogProduct,
  DiscordBundleItem,
  DiscordEffectLayerInput,
  DiscordProfileFrameLayer,
} from "@/data/sachiData";
import catalogData from "@/data/discordCatalogCache.json";
import { DiscordEffectLayers } from "./DiscordEffectLayers";

const itemLabels: Record<DiscordBundleItem["decorType"], string> = {
  "avatar-frame": "Trang Trí Ảnh Đại Diện",
  "profile-effect": "Hiệu Ứng Hồ Sơ",
  nameplate: "Bảng Tên",
  "profile-frame": "Viền Hồ Sơ",
};

export type DiscordBundlePreviewProfile = {
  id?: string;
  displayName?: string;
  globalName?: string;
  global_name?: string;
  name?: string;
  username?: string;
  avatarUrl?: string;
  avatar?: string;
  bannerUrl?: string;
  banner?: string;
  avatarDecorationUrl?: string;
  pronouns?: string;
  bio?: string;
  customStatus?: string;
  clanTag?: string;
  clanBadgeUrl?: string;
  badges?: Array<{ id: string; description: string; iconUrl: string }>;
  connections?: Array<{ type: string; name: string; verified: boolean }>;
};

function layerSource(layer: DiscordEffectLayerInput) {
  return typeof layer === "string" ? layer : layer.src;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isDiscordProfilePayload(value: unknown): value is DiscordBundlePreviewProfile & { id: string; username: string } {
  return isRecord(value) && typeof value.id === "string" && typeof value.username === "string";
}

function normalizeEffectLayers(value: unknown): DiscordEffectLayerInput[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const layers = value.flatMap((layer): DiscordEffectLayerInput[] => {
    if (typeof layer === "string") return [layer];
    if (!isRecord(layer) || typeof layer.src !== "string") return [];
    return [{
      src: layer.src,
      ...(Number.isFinite(layer.start) ? { start: Number(layer.start) } : {}),
      ...(Number.isFinite(layer.duration) ? { duration: Number(layer.duration) } : {}),
      ...(typeof layer.loop === "boolean" ? { loop: layer.loop } : {}),
      ...(Number.isFinite(layer.loopDelay) ? { loopDelay: Number(layer.loopDelay) } : {}),
      ...(Number.isFinite(layer.zIndex) ? { zIndex: Number(layer.zIndex) } : {}),
      ...(Array.isArray(layer.randomizedSources)
        ? { randomizedSources: layer.randomizedSources.filter((source): source is string => typeof source === "string") }
        : {}),
    }];
  });
  return layers;
}

function normalizeProfileFrameLayers(value: unknown): DiscordProfileFrameLayer[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const layers = value.flatMap((layer): DiscordProfileFrameLayer[] => {
    if (!isRecord(layer) || typeof layer.src !== "string") return [];
    return [{
      src: layer.src,
      ...(layer.order === "front" || layer.order === "back" ? { order: layer.order } : {}),
      ...(layer.anchor === "center" || layer.anchor === "top" || layer.anchor === "bottom"
        ? { anchor: layer.anchor }
        : {}),
    }];
  });
  return layers;
}

function normalizeBundleItems(value: unknown): DiscordBundleItem[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.flatMap((item): DiscordBundleItem[] => {
    if (!isRecord(item) || typeof item.sku !== "string" || typeof item.name !== "string") return [];
    if (
      item.decorType !== "avatar-frame" &&
      item.decorType !== "profile-effect" &&
      item.decorType !== "nameplate" &&
      item.decorType !== "profile-frame"
    ) return [];
    const effectLayers = normalizeEffectLayers(item.effectLayers);
    const profileFrameLayers = normalizeProfileFrameLayers(item.profileFrameLayers);
    return [{
      sku: item.sku,
      name: item.name,
      decorType: item.decorType,
      ...(typeof item.url === "string" ? { url: item.url } : {}),
      ...(effectLayers ? { effectLayers } : {}),
      ...(profileFrameLayers ? { profileFrameLayers } : {}),
    }];
  });
}

function normalizeBundleParts(value: unknown): CatalogProduct["bundleParts"] {
  if (!isRecord(value)) return undefined;
  const stringValue = (key: string) => {
    const candidate = value[key];
    return typeof candidate === "string" ? candidate : undefined;
  };
  return {
    avatarFrameSku: stringValue("avatarFrameSku"),
    avatarFrameUrl: stringValue("avatarFrameUrl"),
    profileFrameSku: stringValue("profileFrameSku"),
    profileFrameUrl: stringValue("profileFrameUrl"),
    profileFrameLayers: normalizeProfileFrameLayers(value.profileFrameLayers),
    nameplateSku: stringValue("nameplateSku"),
    nameplateUrl: stringValue("nameplateUrl"),
    effectSku: stringValue("effectSku"),
    effectUrl: stringValue("effectUrl"),
    effectLayers: normalizeEffectLayers(value.effectLayers),
    items: normalizeBundleItems(value.items),
  };
}

function legacyBundleItems(product: Pick<CatalogProduct, "id" | "sku" | "bundleParts">): DiscordBundleItem[] {
  const parts = product.bundleParts;
  if (!parts) return [];
  const items: DiscordBundleItem[] = [];
  const add = (
    sku: string | undefined,
    name: string,
    decorType: DiscordBundleItem["decorType"],
    url: string | undefined,
    effectLayers?: DiscordEffectLayerInput[],
    profileFrameLayers?: DiscordBundleItem["profileFrameLayers"],
  ) => {
    if (!url && !effectLayers?.length) return;
    items.push({
      sku: sku || `${product.sku || product.id}-${decorType}`,
      name,
      decorType,
      url,
      effectLayers,
      profileFrameLayers,
    });
  };
  add(parts.avatarFrameSku, "Avatar Frame", "avatar-frame", parts.avatarFrameUrl);
  add(parts.effectSku, "Profile Effect", "profile-effect", parts.effectUrl, parts.effectLayers);
  add(parts.nameplateSku, "Nameplate", "nameplate", parts.nameplateUrl);
  add(parts.profileFrameSku, "Profile Frame", "profile-frame", parts.profileFrameUrl, undefined, parts.profileFrameLayers);
  return items;
}

function findCachedBundle(
  product: CatalogProduct,
): Pick<CatalogProduct, "id" | "sku" | "bundleParts"> & { name: string } | undefined {
  const catalog: readonly unknown[] = catalogData;
  const normalizeName = (name: string) =>
    name.toLowerCase().replace(/\b(bundle|combo|pack|set)\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
  const bundles = catalog.flatMap((entry) => {
    if (!isRecord(entry) ||
      (entry.decorType !== "bundle" && entry.decorType !== "bundle-combo") ||
      typeof entry.name !== "string") return [];
    const sku = typeof entry.sku === "string" ? entry.sku : undefined;
    const id = typeof entry.id === "string" ? entry.id : sku || entry.name;
    return [{
      id,
      sku,
      name: entry.name,
      bundleParts: normalizeBundleParts(entry.bundleParts),
    }];
  });
  const cached = bundles.find((item) => product.sku && item.sku === product.sku) ||
    bundles.find((item) => product.name && normalizeName(item.name) === normalizeName(product.name));
  if (!cached) return undefined;
  return cached;
}

function mergeBundleItems(...groups: Array<DiscordBundleItem[] | undefined>): DiscordBundleItem[] {
  const items = new Map<string, DiscordBundleItem>();
  for (const group of groups) {
    for (const item of group || []) {
      items.set(item.sku, { ...items.get(item.sku), ...item });
    }
  }
  return [...items.values()];
}

function effectLayersFor(item?: DiscordBundleItem): DiscordEffectLayerInput[] {
  if (item?.effectLayers?.length) return item.effectLayers;
  return item?.decorType === "profile-effect" && item.url
    ? [{ src: item.url, start: 0, loop: true, loopDelay: 0, zIndex: 1 }]
    : [];
}

function profileFrameLayersFor(item?: DiscordBundleItem): DiscordProfileFrameLayer[] {
  if (item?.profileFrameLayers?.length) return item.profileFrameLayers;
  return item?.decorType === "profile-frame" && item.url
    ? [{ src: item.url, order: "front" }]
    : [];
}

function PreviewAsset({ src, className }: { src: string; className: string }) {
  if (/\.(webm|mp4)(?:\?|$)/i.test(src) || /\/video(?:\?|$)/i.test(src)) {
    return <video src={src} autoPlay loop muted playsInline className={className} />;
  }
  return <img src={src} alt="" className={className} />;
}

function profileFrameAssetClass(anchor?: "center" | "top" | "bottom") {
  if (anchor === "top") return "pointer-events-none absolute left-0 right-0 top-0 z-40 h-auto w-full object-contain";
  if (anchor === "center") return "pointer-events-none absolute bottom-[3.64%] left-0 right-0 top-[5%] z-40 h-[91.36%] w-full object-fill";
  if (anchor === "bottom") return "pointer-events-none absolute bottom-0 left-0 right-0 z-40 h-auto w-full object-contain";
  return "pointer-events-none absolute inset-0 z-40 h-full w-full object-contain";
}

export function DiscordProfileFrameShell({
  layers = [],
  children,
  className = "w-full max-w-[324px]",
  renderAsset = (src, assetClassName) => <PreviewAsset src={src} className={assetClassName} />, contentClassName = "inset-x-[4.32%] top-[5%] bottom-[3.64%]",
  contentClassName = "inset-x-[4.32%] top-[5%] bottom-[3.64%]",
}: {
  layers?: DiscordProfileFrameLayer[];
  children?: ReactNode;
  className?: string;
  renderAsset?: (src: string, assetClassName: string, key: string) => ReactNode;
}) {
  const renderLayer = (layer: DiscordProfileFrameLayer, index: number, position: "back" | "front") => {
    const key = `${position}-${layer.src}-${index}`;
    const assetClassName = profileFrameAssetClass(layer.anchor).replace(
      "z-40",
      position === "back" && layer.anchor === "center" ? "z-0" : "z-40",
    );
    return <span key={key}>{renderAsset(layer.src, assetClassName, key)}</span>;
  };

  return (
    <div className={`relative mx-auto aspect-[450/880] overflow-visible ${className}`}>
      {layers
        .filter((layer) => layer.order === "back" && layer.anchor === "center")
        .map((layer, index) => renderLayer(layer, index, "back"))}
      <div className={`absolute ${contentClassName} z-10`}>{children}</div>
      {layers
        .filter((layer) => layer.order !== "back" || layer.anchor !== "center")
        .map((layer, index) => renderLayer(layer, index, "front"))}
    </div>
  );
}

function MiniDiscordProfile({
  profile,
  effectLayers = [],
  avatarFrameUrl,
  nameplateUrl,
}: {
  profile: DiscordBundlePreviewProfile;
  effectLayers?: DiscordEffectLayerInput[];
  avatarFrameUrl?: string;
  nameplateUrl?: string;
}) {
  const name = profile.global_name || profile.globalName || profile.displayName || profile.name || profile.username || "Xawyin";
  const username = profile.username || "sachi_member";
  const avatar = profile.avatarUrl || profile.avatar;
  const banner = profile.bannerUrl || profile.banner;
  const status = profile.customStatus || "";
  const badges = Array.isArray(profile.badges)
    ? profile.badges.filter((badge) => typeof badge.iconUrl === "string" && badge.iconUrl).slice(0, 3)
    : [];
  const avatarDecoration = avatarFrameUrl || profile.avatarDecorationUrl;

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[20px] border border-white/15 bg-[#313338] text-white shadow-inner">
      <div className="relative h-[30%] min-h-[72px] shrink-0 overflow-hidden bg-gradient-to-br from-[#6876ae] via-[#45456c] to-[#27243a]">
        {banner && (
          <PreviewAsset src={banner} className="absolute inset-0 h-full w-full object-cover" />
        )}
      </div>
      <div className="relative z-20 flex min-h-0 flex-1 flex-col px-2 pb-2">
        <div className="-mt-6 flex min-w-0 items-end gap-1.5">
          <div className="relative h-12 w-12 shrink-0 rounded-full shadow-md">
            <div className="absolute inset-[9%] flex items-center justify-center overflow-hidden rounded-full bg-[#23242a]">
              {avatar ? (
                <img src={avatar} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="text-base font-black">{name.slice(0, 1).toUpperCase()}</span>
              )}
            </div>
            {avatarDecoration && (
              <PreviewAsset
                src={avatarDecoration}
                className="pointer-events-none absolute -inset-[18%] z-20 h-[136%] w-[136%] max-w-none object-contain"
              />
            )}
            <span className="absolute bottom-0 right-0 z-20 h-2.5 w-2.5 rounded-full border-2 border-[#313338] bg-[#23a55a]" />
          </div>
        </div>
        <div className="mt-2.5 min-w-0">
          <p className="truncate text-[11px] font-black leading-tight">{name}</p>
          <div className="mt-0.5 flex min-w-0 flex-wrap items-center gap-1 text-[6px] text-white/70">
            <span className="truncate">@{username}</span>
            {profile.pronouns && <span className="truncate">{profile.pronouns}</span>}
            {profile.clanTag && (
              <span className="flex min-w-0 items-center gap-0.5 truncate rounded bg-white/10 px-1 py-0.5 text-[6px] font-bold">
                {profile.clanBadgeUrl && <img src={profile.clanBadgeUrl} alt="" className="h-2 w-2 object-contain" />}
                {profile.clanTag}
              </span>
            )}
          </div>
        </div>
        {status && <p className="mt-1 break-words text-[6px] leading-3 text-white/80">{status}</p>}
        {badges.length > 0 && (
          <div className="mt-1 inline-flex flex-wrap items-center gap-1 rounded-md border border-white/10 bg-black/25 px-1.5 py-1">
            {badges.map((badge) => (
              <img
                key={badge.id}
                src={badge.iconUrl}
                alt={badge.description}
                title={badge.description}
                className="h-2.5 w-2.5 shrink-0 object-contain"
              />
            ))}
          </div>
        )}
        <div className="mt-1.5 flex items-center gap-2 border-b border-white/10 text-[6px] font-bold text-white/60">
          <span className="border-b border-[#5865F2] px-0.5 pb-1 text-white">Chính</span>
          <span className="px-0.5 pb-1">Hoạt Động</span>
          <span className="px-0.5 pb-1">Danh Sách Mong Muốn</span>
        </div>
        {nameplateUrl && (
          <div className="relative mt-1.5 flex h-6 shrink-0 items-center overflow-hidden rounded-md bg-black/50 px-1.5">
            <PreviewAsset
              src={nameplateUrl}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/55 via-black/20 to-transparent" />
            <div className="relative z-10 mr-1 h-4 w-4 shrink-0 overflow-hidden rounded-full border border-white/70 bg-[#23242a]">
              {avatar && <img src={avatar} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="relative z-10 min-w-0">
              <p className="truncate text-[6px] font-extrabold text-white drop-shadow">{name}</p>
              <p className="truncate text-[5px] text-white/85 drop-shadow">@{username}</p>
            </div>
          </div>
        )}
        {profile.bio && (
          <div className="mt-1.5 rounded-md border border-white/10 bg-black/20 px-1.5 py-1 text-[6px] leading-relaxed text-white/85">
            <p className="mb-0.5 text-[5px] font-bold uppercase tracking-wide text-white/60">Giới thiệu về tôi</p>
            <p className="whitespace-pre-line break-words">{profile.bio}</p>
          </div>
        )}
        {profile.connections?.length ? (
          <div className="mt-1.5">
            <p className="mb-1 text-[6px] font-bold text-white/75">Liên kết</p>
            <div className="grid grid-cols-2 gap-1">
              {profile.connections.slice(0, 4).map((connection, index) => (
                <div key={`${connection.type}-${index}`} className="flex min-w-0 items-center justify-between gap-1 rounded-md border border-white/10 bg-black/25 px-1 py-0.5 text-[5px]">
                  <span className="truncate">{connection.name}</span>
                  {connection.verified && <span className="shrink-0 text-emerald-300">✓</span>}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
      {effectLayers.length > 0 && (
        <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden rounded-[20px]">
          <DiscordEffectLayers
            layers={effectLayers}
            className="pointer-events-none absolute left-0 top-[12%] h-[82%] w-full object-fill"
          />
        </div>
      )}
    </div>
  );
}

function MiniProfileWithFrame({
  profile,
  profileFrameLayers = [],
  effectLayers,
  avatarFrameUrl,
  nameplateUrl,
}: {
  profile: DiscordBundlePreviewProfile;
  profileFrameLayers?: DiscordProfileFrameLayer[];
  effectLayers?: DiscordEffectLayerInput[];
  avatarFrameUrl?: string;
  nameplateUrl?: string;
}) {
  return (
    <DiscordProfileFrameShell layers={profileFrameLayers} className="w-[176px] max-w-full" contentClassName="inset-x-[4.32%] top-[14.5%] bottom-[3.64%]">
      <MiniDiscordProfile
        profile={profile}
        effectLayers={effectLayers}
        avatarFrameUrl={avatarFrameUrl}
        nameplateUrl={nameplateUrl}
      />
    </DiscordProfileFrameShell>
  );
}

export function DiscordBundlePreview({
  product,
  avatarUrl,
  profile,
  onOpenProfile,
}: {
  product: CatalogProduct;
  avatarUrl?: string;
  profile?: DiscordBundlePreviewProfile;
  onOpenProfile: () => void;
}) {
  const [apiProfile, setApiProfile] = useState<DiscordBundlePreviewProfile | null>(null);
  useEffect(() => {
    if (!profile?.id) return;
    const userId = profile.id;
    let active = true;
    const loadProfile = async () => {
      try {
        const response = await fetch(`/api/discord-profile?id=${encodeURIComponent(userId)}&v=${Date.now()}`, {
          cache: "no-store",
        });
        const payload: unknown = await response.json();
        if (!response.ok || !isDiscordProfilePayload(payload)) {
          throw new Error(`Discord profile refresh failed (${response.status}).`);
        }
        if (!active) return;
        setApiProfile(payload);
        localStorage.setItem("sachi_linked_discord_v1", JSON.stringify(payload));
        window.dispatchEvent(new CustomEvent("sachi-discord-linked", { detail: payload }));
      } catch (error) {
        console.error("Could not refresh the linked Discord profile:", error);
      }
    };
    void loadProfile();
    return () => {
      active = false;
    };
  }, [profile?.id]);

  const cachedBundle = findCachedBundle(product);
  const cachedParts = normalizeBundleParts(cachedBundle?.bundleParts);
  const productParts = normalizeBundleParts(product.bundleParts);
  const mergedParts = {
    ...cachedParts,
    ...productParts,
    items: mergeBundleItems(cachedParts?.items, productParts?.items),
  };
  const bundleProduct: CatalogProduct = {
    ...product,
    bundleParts: mergedParts,
  };
  const legacyItems = legacyBundleItems(bundleProduct);
  const listedItems = mergedParts.items || [];
  const bundleItems = listedItems.length
    ? listedItems.map((item) => {
        const fallback = legacyItems.find((candidate) => candidate.sku === item.sku);
        return {
          ...fallback,
          ...item,
          url: item.url || fallback?.url,
          effectLayers: item.effectLayers?.length ? item.effectLayers : fallback?.effectLayers,
          profileFrameLayers: item.profileFrameLayers?.length ? item.profileFrameLayers : fallback?.profileFrameLayers,
        };
      })
    : legacyItems;
  const avatarFrame = bundleItems.find((item) => item.decorType === "avatar-frame");
  const bundleEffect = bundleItems.find((item) => item.decorType === "profile-effect");
  const bundleProfileFrame = bundleItems.find((item) => item.decorType === "profile-frame");
  const bundleNameplate = bundleItems.find((item) => item.decorType === "nameplate");
  const [selectedSku, setSelectedSku] = useState<string | null>(null);
  const selectedItem = selectedSku
    ? bundleItems.find((item) => item.sku === selectedSku)
    : undefined;
  const focusedItem = selectedItem;
  const showAvatar = focusedItem?.decorType === "avatar-frame";
  const effectLayers = effectLayersFor(focusedItem);
  const bundleProfileFrameLayers = profileFrameLayersFor(bundleProfileFrame);
  const focusedProfileFrameLayers = profileFrameLayersFor(focusedItem);
  const liveProfile = apiProfile?.id === profile?.id ? { ...profile, ...apiProfile } : profile;
  const previewProfile: DiscordBundlePreviewProfile = {
    ...liveProfile,
    displayName: liveProfile?.global_name || liveProfile?.globalName || liveProfile?.displayName ||
      liveProfile?.name || liveProfile?.username || "Xawyin",
    username: liveProfile?.username || "sachi_member",
    avatarUrl: liveProfile?.avatarUrl || liveProfile?.avatar || avatarUrl,
    bannerUrl: liveProfile?.bannerUrl || liveProfile?.banner,
    bio: liveProfile?.bio || "",
    customStatus: liveProfile?.customStatus || "",
  };
  const bundleAvatarFrameUrl = avatarFrame?.url;
  const bundleEffectLayers = effectLayersFor(bundleEffect);
  const bundleNameplateUrl = bundleNameplate?.url;
  const thumbnailSource = (item: DiscordBundleItem) =>
    item.decorType === "profile-effect" && item.effectLayers?.length
      ? layerSource(item.effectLayers[0])
      : item.url || (item.effectLayers?.[0] ? layerSource(item.effectLayers[0]) : "");
  const selectedLabel = focusedItem
    ? `${focusedItem.name} - ${itemLabels[focusedItem.decorType]}`
      : "Toàn bộ gói - Hồ sơ Discord của bạn";

  return (
    <div className="mx-auto w-full max-w-[340px]">
      <div className="relative rounded-3xl border border-pink-200 bg-gradient-to-br from-pink-50 via-white to-violet-50 p-4 shadow-lg dark:border-violet-800/70 dark:from-[#241d2b] dark:via-[#1a1725] dark:to-[#211a30]">
        <button
          type="button"
          onClick={onOpenProfile}
          aria-label="Mở xem thử toàn bộ hồ sơ Discord"
          title="Xem toàn bộ trên hồ sơ Discord"
          className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-[#5865F2] text-white shadow-lg transition hover:scale-105 hover:bg-[#4752C4]"
        >
          <Eye className="h-5 w-5" />
        </button>
        <div className="relative flex min-h-[252px] items-center justify-center overflow-visible rounded-2xl bg-white/70 py-2 dark:bg-black/15">
          {!focusedItem ? (
            <MiniProfileWithFrame
              profile={previewProfile}
              profileFrameLayers={bundleProfileFrameLayers}
              effectLayers={bundleEffectLayers}
              avatarFrameUrl={bundleAvatarFrameUrl}
              nameplateUrl={bundleNameplateUrl}
            />
          ) : showAvatar ? (
            <div className="relative flex h-32 w-32 items-center justify-center">
              <div className="absolute inset-[8%] flex items-center justify-center overflow-hidden rounded-full border-2 border-white/70 bg-[#23242a] shadow-lg">
                {previewProfile.avatarUrl ? (
                  <img src={previewProfile.avatarUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="text-4xl font-black text-white">{previewProfile.displayName?.slice(0, 1)}</span>
                )}
              </div>
              {(focusedItem.url || previewProfile.avatarDecorationUrl) && (
                <PreviewAsset
                  src={focusedItem.url || previewProfile.avatarDecorationUrl || ""}
                  className="pointer-events-none absolute inset-0 z-10 h-full w-full object-contain"
                />
              )}
            </div>
          ) : focusedItem?.decorType === "profile-effect" ? (
            <MiniProfileWithFrame profile={previewProfile} effectLayers={effectLayers} />
          ) : focusedItem?.decorType === "profile-frame" ? (
            <MiniProfileWithFrame profile={previewProfile} profileFrameLayers={focusedProfileFrameLayers} />
          ) : focusedItem?.decorType === "nameplate" ? (
            <div className="relative flex h-[54px] w-full max-w-[340px] items-center gap-3 overflow-hidden rounded-xl border border-white/50 bg-zinc-900 px-3.5 shadow-md">
              {(focusedItem.url || thumbnailSource(focusedItem)) && (
                <PreviewAsset
                  src={focusedItem.url || thumbnailSource(focusedItem)}
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                />
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/70 via-black/35 to-transparent" />
              <div className="relative z-10 h-9 w-9 shrink-0 overflow-hidden rounded-full border-2 border-white/80 bg-[#5865F2]">
                {previewProfile.avatarUrl ? (
                  <img src={previewProfile.avatarUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-sm font-black text-white">
                    {previewProfile.displayName?.slice(0, 1)}
                  </span>
                )}
              </div>
              <div className="relative z-10 min-w-0">
                <p className="truncate text-[11px] font-extrabold text-white drop-shadow">{previewProfile.displayName}</p>
                <p className="truncate text-[8px] text-white/75 drop-shadow">@{previewProfile.username}</p>
                <p className="truncate text-[9px] text-white/90 drop-shadow">{previewProfile.customStatus}</p>
              </div>
            </div>
          ) : focusedItem?.url ? (
            <div className="relative h-40 w-full max-w-[260px] rounded-2xl bg-zinc-200/50 dark:bg-zinc-900/50">
              <PreviewAsset
                src={focusedItem.url}
                className="absolute inset-0 h-full w-full object-contain"
              />
            </div>
          ) : (
            <span className="text-5xl">🎁</span>
          )}
        </div>
        <p className="mt-2 min-h-8 text-center text-xs font-extrabold text-zinc-800 dark:text-zinc-100">
          {selectedLabel}
        </p>
      </div>

      <button
        type="button"
        onClick={() => setSelectedSku(null)}
        aria-pressed={!focusedItem}
        className={`mt-3 w-full rounded-xl border px-3 py-2 text-[10px] font-extrabold transition ${
          !focusedItem
            ? "border-[#5865F2] bg-[#5865F2]/10 text-[#4752C4] dark:text-violet-200"
            : "border-zinc-200 text-zinc-600 hover:border-violet-300 dark:border-zinc-700 dark:text-zinc-300"
        }`}
      >
        Xem trước toàn bộ gói
      </button>

      {bundleItems.length > 0 ? (
        <p className="mt-4 text-center text-xs font-extrabold text-zinc-700 dark:text-zinc-200">
          Gói bao gồm {bundleItems.length} vật phẩm
        </p>
      ) : (
        <p role="alert" className="mt-4 text-center text-xs font-extrabold text-rose-600 dark:text-rose-300">
          Không lấy được danh sách vật phẩm của gói này.
        </p>
      )}
      <div
        className="mt-2 grid gap-2"
        style={{ gridTemplateColumns: `repeat(${Math.max(bundleItems.length, 1)}, minmax(0, 1fr))` }}
      >
        {bundleItems.map((item) => {
          const selected = selectedItem?.sku === item.sku;
          const thumbnail = thumbnailSource(item);
          return (
            <button
              key={item.sku}
              type="button"
              onClick={() => setSelectedSku(item.sku)}
              aria-label={`${item.name} - ${itemLabels[item.decorType]}`}
              aria-pressed={selected}
              className={`aspect-square overflow-hidden rounded-xl border-2 bg-white p-1 transition dark:bg-zinc-900 ${
                selected
                  ? "border-[#5865F2] shadow-[0_0_0_2px_rgba(88,101,242,.2)]"
                  : "border-zinc-200 hover:border-violet-300 dark:border-zinc-700"
              }`}
            >
              {item.decorType === "profile-frame" && item.profileFrameLayers?.length ? (
                <span className="relative block h-full w-full rounded-lg">
                  {item.profileFrameLayers.map((layer, index) => (
                    <PreviewAsset
                      key={`${layer.src}-${index}`}
                      src={layer.src}
                      className={`pointer-events-none ${profileFrameAssetClass(layer.anchor)} rounded-lg ${layer.order === "back" ? "z-0" : "z-10"}`}
                    />
                  ))}
                </span>
              ) : item.decorType === "avatar-frame" ? (
                <span className="relative flex h-full w-full items-center justify-center rounded-lg">
                  <span className="absolute inset-[18%] overflow-hidden rounded-full bg-[#23242a]">
                    {previewProfile.avatarUrl ? (
                      <img src={previewProfile.avatarUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-full items-center justify-center text-xs font-black text-white">
                        {previewProfile.displayName?.slice(0, 1)}
                      </span>
                    )}
                  </span>
                  {thumbnail && <PreviewAsset src={thumbnail} className="pointer-events-none absolute inset-0 h-full w-full rounded-lg object-fill" />}
                </span>
              ) : thumbnail ? (
                <PreviewAsset src={thumbnail} className="h-full w-full rounded-lg object-contain" />
              ) : (
                <span className="flex h-full items-center justify-center text-xl">🎁</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

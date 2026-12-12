import type { CatalogProduct, DecorPriceOption } from "@/data/sachiData";
import catalogData from "@/data/discordCatalogCache.json";

type JsonRecord = Record<string, unknown>;
const isRecord = (v: unknown): v is JsonRecord => typeof v === "object" && v !== null && !Array.isArray(v);

function getPriceOptions(usd: number): DecorPriceOption[] {
  const table: Array<[number, number, number]> = [
    [4.99, 79000, 66000], [5.99, 92000, 79000], [6.99, 105000, 79000],
    [7.99, 118000, 92000], [8.49, 131000, 105000], [8.99, 136000, 118000],
    [9.99, 146000, 131000], [10.99, 170000, 136000], [11.99, 189000, 146000],
    [13.99, 220000, 155000], [15.99, 250000, 189000], [17.99, 269000, 205000],
    [19.99, 319000, 220000], [24.99, 399000, 300000]
  ];
  let noNitro = 450000, withNitro = 340000;
  for (const [maxUsd, p1, p2] of table) {
    if (usd <= maxUsd) { noNitro = p1; withNitro = p2; break; }
  }
  return [
    { id: "no-nitro", label: "Không Nitro", price: noNitro, originalPrice: noNitro, originalUsd: usd },
    { id: "with-nitro", label: "Có Nitro", price: withNitro, originalPrice: noNitro, originalUsd: usd },
    { id: "gift", label: "Gift", price: noNitro, originalPrice: noNitro, originalUsd: usd }
  ];
}

function makeSku(seed: string): string {
  let h1 = 1779033703, h2 = 3144134277;
  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 597399067);
    h2 = Math.imul(h2 ^ ch, 2869860233);
  }
  return (BigInt(h1 >>> 0) * BigInt(10000000000) + BigInt(h2 >>> 0)).toString().padEnd(18, "0").slice(0, 18);
}

function parseLiveItems(raw: unknown): CatalogProduct[] {
  if (!isRecord(raw)) return [];
  const data = isRecord(raw.data) ? raw.data : raw;
  const sections = Array.isArray(data.sections) ? data.sections : [];
  const map = new Map<string, CatalogProduct>();

  for (const sec of sections) {
    if (!isRecord(sec) || !Array.isArray(sec.items)) continue;
    const catName = String(sec.title || sec.category || "Discord Collectibles").trim();
    for (const it of sec.items) {
      if (!isRecord(it)) continue;
      const name = String(it.name || it.title || "").trim();
      if (!name) continue;
      const rawId = String(it.id || it.sku_id || it.itemKey || "").replace(/\D/g, "");
      const sku = rawId.length >= 15 && rawId.length <= 22 ? rawId : makeSku(catName + ":" + name);
      const rawType = String(it.type || "").toLowerCase();
      const combined = (rawType + " " + name + " " + catName).toLowerCase().replace(/[_-]+/g, " ");

      let decorType: NonNullable<CatalogProduct["decorType"]> = "avatar-frame";
      if (combined.includes("limited") || combined.includes("exclusive") || combined.includes("drop")) decorType = "limited";
      else if (combined.includes("bundle combo") || combined.includes("mega bundle") || combined.includes("duo bundle")) decorType = "bundle";
      else if (combined.includes("bundle")) decorType = "bundle";
      else if (combined.includes("profile frame")) decorType = "profile-frame";
      else if (combined.includes("nameplate")) decorType = "nameplate";
      else if (combined.includes("profile effect") || combined.includes("effect")) decorType = "profile-effect";

      const labels = {
        "avatar-frame": "Avatar Frame", "profile-effect": "Profile Effect", "nameplate": "Nameplate",
        "bundle": "Bundle", "profile-frame": "Profile Frame", "limited": "Limited"
      };
      const emojis = {
        "avatar-frame": "🎀", "profile-effect": "✨", "nameplate": "🌸",

"bundle": "🎁", "profile-frame": "🖼️", "bundle-combo": "💝", "limited": "👑"
};
const imgs = isRecord(it.images) ? it.images : {};
const card = String(imgs.card || imgs.render || imgs.icon || imgs.thumbnail || "").trim().replace(/passthrough=false/gi, "passthrough=true");
const render = String(imgs.render || imgs.animated || card).trim().replace(/passthrough=false/gi, "passthrough=true");
if (!card && !render) continue;
const priceObj = isRecord(it.price) ? it.price : {};
const currency = String(priceObj.currency || "").toUpperCase();
const amt = Number(priceObj.amount ?? priceObj.value ?? 0);
let usd = 7.99;
if (Number.isFinite(amt) && amt > 0) {
usd = currency === "ORBS" ? (amt >= 11000 ? 11.99 : 6.99) : (amt >= 100 ? amt / 100 : amt);
}
const opts = getPriceOptions(usd);
const typeLabel = labels[decorType];
map.set(sku, {
id: "discord-shop-" + sku,
name,
category: "discord",
tag: typeLabel + " · " + catName,
emoji: emojis[decorType],
price: opts[0].price,
originalPrice: opts[2].price,
stock: 99,
warranty: "Hỗ trợ nhận Discord Collectible theo mô tả đơn hàng.",
description: catName + " · " + typeLabel + " · giá tham khảo quy đổi từ $" + usd.toFixed(2) + ".",
imageUrl: card || render,
animationUrl: render || card,
effectLayers: render && render !== card ? [card, render] : (render ? [render] : []),
sku,
decorType,
collectionCategory: catName,
discordShopUrl: "https://" + "discord" + ".com/shop#itemSkuId=" + encodeURIComponent(sku),
decorOptions: opts,
syncSource: "discord-shop"
});
}
}
return [...map.values()];
}

function enrichLiveItems(
liveItems: CatalogProduct[],
cachedItems: CatalogProduct[],
): CatalogProduct[] {
const cachedBySku = new Map(
  cachedItems
    .filter((item): item is CatalogProduct & { sku: string } => typeof item.sku === "string")
    .map((item) => [item.sku, item] as const),
);

return liveItems.map((item) => {
  const cached = item.sku ? cachedBySku.get(item.sku) : undefined;
  if (!cached) return item;
  return {
    ...item,
    decorType: cached.decorType ?? item.decorType,
    collectionCategory: cached.collectionCategory ?? item.collectionCategory,
    animationUrl: cached.animationUrl || item.animationUrl,
    effectLayerCount: cached.effectLayerCount ?? item.effectLayerCount,
    effectLayers: cached.effectLayers?.length ? cached.effectLayers : item.effectLayers,
    profileFrameLayers: cached.profileFrameLayers?.length ? cached.profileFrameLayers : item.profileFrameLayers,
    bundleParts: cached.bundleParts,
    discordShopUrl: cached.discordShopUrl || item.discordShopUrl,
    decorOptions: cached.decorOptions || item.decorOptions,
  };
});
}

export async function GET() {
try {
const liveUrl = "https://" + "itemshop" + ".gg/api/v1/shop/discord";
const res = await fetch(liveUrl, {
signal: AbortSignal.timeout(4000),
headers: {
"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
"Accept": "application/json"
},
cache: "no-store"
});
if (res.ok) {
const liveRaw = await res.json();
const liveItems = parseLiveItems(liveRaw);
if (liveItems.length > 0) {
const cachedItems = Array.isArray(catalogData) ? (catalogData as CatalogProduct[]) : [];
const enrichedItems = enrichLiveItems(liveItems, cachedItems);
return Response.json(
{ items: enrichedItems, count: enrichedItems.length, source: "discord", warning: null },
{ headers: { "Cache-Control": "no-store" } }
);
}
}
} catch {
// Fallback nhanh sang cache cục bộ nếu Vercel bị chặn IP
}
const cached = Array.isArray(catalogData) ? (catalogData as CatalogProduct[]) : [];
return Response.json(
{
items: cached,
count: cached.length,
source: "discord",
warning: "(Đang dùng bản lưu mới nhất — chạy npm run sync-shop khi cần cập nhật đợt đồ mới)"
},
{ headers: { "Cache-Control": "no-store" } }
);
}
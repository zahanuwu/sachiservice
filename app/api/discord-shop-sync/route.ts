import type { CatalogProduct, DecorPriceOption } from "@/data/sachiData";

type JsonRecord = Record<string, unknown>;
interface CategorizedItem { item: JsonRecord; category: string; }

const isRecord = (v: unknown): v is JsonRecord => typeof v === "object" && v !== null && !Array.isArray(v);

function getText(record: JsonRecord, keys: string[]) {
  for (const key of keys) {
    const v = record[key];
    if (typeof v === "string" && v.trim()) return v.trim();
    if (typeof v === "number") return String(v);
  }
  return "";
}

function normalizeNameKey(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

async function fetchDiscordProfileEffectMap(): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>();
  const endpoints = [
    "https://discord.com",
    "https://discord.com",
  ];
  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(7000),
        next: { revalidate: 3600 },
      });
      if (!res.ok) continue;
      const json: unknown = await res.json();
      const configs = isRecord(json) && Array.isArray(json.profile_effect_configs) ? json.profile_effect_configs : [];
      for (const cfg of configs) {
        if (!isRecord(cfg)) continue;
        const id = getText(cfg, ["id", "sku_id"]);
        const title = getText(cfg, ["title", "name"]);
        const effects = Array.isArray(cfg.effects) ? cfg.effects : [];
        const layers: string[] = [];
        for (const ef of effects) {
          if (isRecord(ef)) {
            const src = getText(ef, ["src", "url"]);
            if (src && /^https:\/\//i.test(src)) layers.push(src);
          }
        }
        const reduced = getText(cfg, ["reducedMotionSrc", "thumbnailPreviewSrc"]);
        if (layers.length === 0 && reduced && /^https:\/\//i.test(reduced)) layers.push(reduced);
        if (layers.length > 0) {
          if (id) map.set("id:" + id, layers);
          if (title) map.set("name:" + normalizeNameKey(title), layers);
        }
      }
      if (map.size > 0) break;
    } catch {}
  }
  return map;
}

function normalizeItemshopPayload(payload: unknown, effectMap: Map<string, string[]>): JsonRecord[] {
  if (!isRecord(payload)) return [];
  const data = isRecord(payload.data) ? payload.data : payload;
  const sections = Array.isArray(data.sections) ? data.sections : [];
  const items: JsonRecord[] = [];
  for (const section of sections) {
    if (!isRecord(section) || !Array.isArray(section.items)) continue;
    for (const raw of section.items) {
      if (!isRecord(raw)) continue;
      const sku = getText(raw, ["id", "itemKey"]);
      const name = getText(raw, ["name", "title"]);
      const rawType = getText(raw, ["type"]).toLowerCase();
      const price = isRecord(raw.price) ? raw.price : {};
      const images = isRecord(raw.images) ? raw.images : {};
      let card = getText(images, ["card", "render"]);
      let anim = getText(images, ["render"]);
      let effectLayers: string[] = [];

      if (card.includes("avatar-decoration-presets")) {
        card = card.replace(/passthrough=false/gi, "passthrough=true");
        anim = card;
      } else if (rawType.includes("nameplate") && /^\d+$/.test(sku)) {
        anim = "https://discordapp.com" + sku + "/animated";
      } else if (rawType.includes("profile effect")) {
        const matched = effectMap.get("id:" + sku) || effectMap.get("name:" + normalizeNameKey(name)) || [];
        if (matched.length > 0) {
          effectLayers = matched;
          anim = matched[matched.length - 1];
        }
      }

      items.push({
        ...raw,
        sku_id: sku,
        category_name: getText(section, ["title", "category"]) || "Discord Collectibles",
        type: getText(raw, ["type"]),
        price_usd: price.amount,
        preview_url: card,
        image_url: card,
        animation_url: anim,
        effectLayers,
        asset: card,
      });
    }
  }
  return items;
}

function collectItems(value: unknown): CategorizedItem[] {
  const items: CategorizedItem[] = [];
  const visited = new WeakSet<object>();
  const pending: Array<{ value: unknown; category: string; parentProduct?: JsonRecord }> = [{ value, category: "" }];
  const categoryKeys = new Set(["categories", "collectibles_categories", "collectible_categories"]);
  const childKeys = [...categoryKeys, "items", "collectibles", "products", "entries", "data", "variants", "product_variants", "skus"];

  while (pending.length > 0) {
    const current = pending.pop();
    if (!current) continue;
    if (Array.isArray(current.value)) {
      for (const entry of current.value) pending.push({ ...current, value: entry });
      continue;
    }
    if (!isRecord(current.value) || visited.has(current.value)) continue;
    visited.add(current.value);

    const sku = getText(current.value, ["sku_id", "skuId", "sku"]);
    const item = current.parentProduct ? { ...current.parentProduct, ...current.value } : current.value;
    const category = getText(item, ["category_name", "category"]) || current.category;
    if (sku) items.push({ item, category });

    for (const key of childKeys) {
      const child = current.value[key];
      if (!Array.isArray(child) && !isRecord(child)) continue;
      const childCategory = categoryKeys.has(key) ? getText(current.value, ["name", "title", "category_name"]) || current.category : category;
      pending.push({ value: child, category: childCategory, parentProduct: sku ? item : current.parentProduct });
    }
  }
  return items;
}

function parseUsdPrice(item: JsonRecord): number | null {
  const candidates = [item.price_usd, item.original_price_usd, item.base_price, item.price, item.price_tier, item.prices];
  for (const candidate of candidates) {
    const priceRecord = isRecord(candidate) ? candidate : null;
    if (priceRecord) {
      const currency = getText(priceRecord, ["currency", "currency_code"]);
      if (currency && currency.toUpperCase() !== "USD") continue;
      const nested = priceRecord.amount ?? priceRecord.value ?? priceRecord.unit_amount;
      const parsed = Number(String(nested ?? "").replace(/[$,\s]/g, ""));
      if (Number.isFinite(parsed) && parsed > 0) return parsed >= 100 ? parsed / 100 : parsed;
      continue;
    }
    const parsed = Number(String(candidate ?? "").replace(/[$,\s]/g, ""));
    if (Number.isFinite(parsed) && parsed > 0) return parsed >= 100 ? parsed / 100 : parsed;
  }
  return null;
}

function getDecorType(item: JsonRecord, category: string): NonNullable<CatalogProduct["decorType"]> | null {
  const value = [getText(item, ["type", "kind", "product_type", "collectible_type", "item_type", "sku_type"]), getText(item, ["name", "title"]), category]
    .join(" ").toLowerCase().replace(/[_-]+/g, " ");
  if (value.includes("nameplate")) return "nameplate";
  if (value.includes("profile effect") || value.includes("effect")) return "profile-effect";
  if (value.includes("avatar decoration") || value.includes("avatar frame")) return "avatar-frame";
  return null;
}

function getAsset(item: JsonRecord) {
  const value = item.asset ?? item.asset_hash ?? item.asset_id ?? item.preview_asset ?? item.avatar_decoration_asset ?? item.profile_effect_asset ?? item.nameplate_asset ?? item.image_asset;
  if (typeof value === "string") return value.trim();
  if (isRecord(value)) return getText(value, ["url", "src", "asset", "hash", "id"]);
  return "";
}

function getFallbackImageUrl(sku: string) {
  const numericSku = /^\d+$/.test(sku) ? BigInt(sku) : BigInt(sku.split("").reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0));
  return "https://cdn.discordapp.com/embed/avatars/" + (numericSku % BigInt(6)) + ".png";
}

function getPreviewUrl(item: JsonRecord, type: NonNullable<CatalogProduct["decorType"]>, sku: string) {
  const direct = getText(item, ["image_url", "imageUrl", "preview_url", "previewUrl", "thumbnailPreviewSrc", "thumbnail_url", "thumbnailUrl"]);
  if (direct && /^https:\/\//i.test(direct)) return direct.replace(/passthrough=false/gi, "passthrough=true");
  const asset = getAsset(item);
  if (!asset) return getFallbackImageUrl(sku);
  if (/^https:\/\//i.test(asset)) return asset.replace(/passthrough=false/gi, "passthrough=true");
  const safeAsset = asset.replace(/^\/+/, "").split("/").map(encodeURIComponent).join("/");
  if (type === "avatar-frame") return "https://cdn.discordapp.com/avatar-decoration-presets/" + safeAsset + ".png?size=320&passthrough=true";
  if (type === "nameplate") return "https://discordapp.com" + sku + "/static";
  const filename = /\.(?:png|jpe?g|gif|webp|avif|webm)/i.test(safeAsset) ? safeAsset : safeAsset + ".png";
  return "https://cdn.discordapp.com/profile-effects/" + filename;
}

function getPriceOptions(priceUsd: number): DecorPriceOption[] {
  const tier = priceUsd <= 4.99 ? [79000, 66000] : priceUsd <= 5.99 ? [92000, 79000] : priceUsd <= 6.99 ? [105000, 79000] : priceUsd <= 7.99 ? [118000, 92000] : priceUsd <= 8.99 ? [136000, 118000] : priceUsd <= 9.99 ? [146000, 131000] : priceUsd <= 12.99 ? [189000, 146000] : priceUsd <= 17.99 ? [269000, 205000] : [319000, 220000];
  const [noNitroPrice, withNitroPrice] = tier;
  return [
    { id: "no-nitro", label: "Không Nitro", price: noNitroPrice, originalPrice: noNitroPrice, originalUsd: priceUsd },
    { id: "with-nitro", label: "Có Nitro", price: withNitroPrice, originalPrice: noNitroPrice, originalUsd: priceUsd },
    { id: "gift", label: "Gift", price: noNitroPrice, originalPrice: noNitroPrice, originalUsd: priceUsd },
  ];
}

function toCatalogProduct({ item, category }: CategorizedItem): CatalogProduct | null {
const sku = getText(item, ["sku_id", "skuId", "sku"]);
const name = getText(item, ["name", "title", "label"]);
const priceUsd = parseUsdPrice(item);
if (!sku || !name || priceUsd === null) return null;
const decorType = getDecorType(item, category);
if (!decorType) return null;
const decorOptions = getPriceOptions(priceUsd);
const [keepOption, , giftOption] = decorOptions;
const categoryName = category || "Discord Collectibles";
const typeLabel = decorType === "avatar-frame" ? "Avatar Frame" : decorType === "profile-effect" ? "Profile Effect" : "Nameplate";
return {
id: "discord-shop-" + sku,
name,
category: "discord",
tag: typeLabel + " · " + categoryName,
emoji: decorType === "avatar-frame" ? "🎀" : decorType === "profile-effect" ? "✨" : "🌸",
price: keepOption.price,
originalPrice: giftOption.price,
stock: 99,
warranty: "Hỗ trợ nhận Discord Collectible theo mô tả đơn hàng.",
description: categoryName + " · " + typeLabel + " · giá tham khảo quy đổi từ $" + priceUsd.toFixed(2) + ".",
imageUrl: getPreviewUrl(item, decorType, sku),
animationUrl: getText(item, ["animation_url", "render_url"]).replace(/passthrough=false/gi, "passthrough=true"),
effectLayers: Array.isArray(item.effectLayers) ? item.effectLayers.filter((v): v is string => typeof v === "string") : [],
sku,
decorType,
collectionCategory: categoryName,
discordShopUrl: "discord.com" + encodeURIComponent(sku),
decorOptions,
syncSource: "discord-shop",
};
}
function normalizeCatalog(payload: unknown): CatalogProduct[] {
const categorized = collectItems(payload);
const products = categorized.map(toCatalogProduct).filter((p): p is CatalogProduct => p !== null);
return [...new Map(products.map((p) => [p.sku, p])).values()];
}
export async function GET() {
const effectMap = await fetchDiscordProfileEffectMap();
const sources = [
{ url: "https://itemshop.gg/api/v1/shop/discord", headers: { Accept: "application/json", "User-Agent": "SachiService-CollectiblesCatalog/2.0" } },
{ url: "https://discord.com/api/v9/collectibles-categories?country_code=US", headers: { Accept: "application/json", "User-Agent": "SachiService-CollectiblesCatalog/2.0" } },
];
for (const source of sources) {
try {
const response = await fetch(source.url, { headers: source.headers, signal: AbortSignal.timeout(12000), next: { revalidate: 300 } });
if (!response.ok) throw new Error("HTTP " + response.status);
const payload: unknown = await response.json();
const sourcePayload = source.url.includes("itemshop.gg") ? normalizeItemshopPayload(payload, effectMap) : payload;
const items = normalizeCatalog(sourcePayload);
if (items.length === 0) throw new Error("Không có sản phẩm hợp lệ");
const withSkuId = items.map((p) => ({ ...p, sku_id: p.sku }));
return Response.json({ items: withSkuId, count: withSkuId.length, source: source.url.includes("itemshop.gg") ? "itemshop.gg" : "discord", warning: null, attribution: "https://itemshop.gg/discord" }, { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=600" } });
} catch (error) {
console.warn("Discord catalog source failed:", source.url, error instanceof Error ? error.message : error);
}
}
return Response.json({ items: [], count: 0, source: "unavailable", warning: "Nguồn Discord Shop hiện không phản hồi; vui lòng thử lại sau." }, { status: 503, headers: { "Cache-Control": "no-store" } });
}


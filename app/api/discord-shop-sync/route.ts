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

function normKey(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

async function fetchAnimatedRegistry(): Promise<{ effects: Map<string, string[]>; nameplates: Map<string, string> }> {
  const effects = new Map<string, string[]>();
  const nameplates = new Map<string, string>();
  const urls = [
    "https://jsdelivr.net",
    "https://jsdelivr.net",
    "https://githubusercontent.com",
  ];
  await Promise.all(
    urls.map(async (url) => {
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(8000), next: { revalidate: 3600 } });
        if (!res.ok) return;
        const text = await res.text();
        if (url.endsWith("profile-effects.json")) {
          const data = JSON.parse(text);
          const list = Array.isArray(data) ? data : (data.profile_effect_configs || []);
          for (const item of list) {
            if (!isRecord(item)) continue;
            const id = getText(item, ["id", "sku_id"]);
            const title = getText(item, ["title", "name"]);
            const layers: string[] = [];
            if (Array.isArray(item.effects)) {
              for (const ef of item.effects) {
                if (isRecord(ef)) {
                  const src = getText(ef, ["src", "url"]);
                  if (src) layers.push(src);
                }
              }
            }
            if (layers.length > 0) {
              if (id) effects.set("id:" + id, layers);
              if (title) effects.set("name:" + normKey(title), layers);
            }
          }
        } else if (url.endsWith("nameplates.json")) {
          const data = JSON.parse(text);
          const list = Array.isArray(data) ? data : [];
          for (const item of list) {
            if (!isRecord(item)) continue;
            const id = getText(item, ["id", "sku_id"]);
            const title = getText(item, ["title", "name"]);
            const asset = getText(item, ["asset", "src", "url"]);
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
        }
      } catch {}
    })
  );
  return { effects, nameplates };
}

function normalizeItemshopPayload(payload: unknown, reg: { effects: Map<string, string[]>; nameplates: Map<string, string> }): JsonRecord[] {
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
      } else if (rawType.includes("nameplate")) {
        const matchedNp = reg.nameplates.get("id:" + sku) || reg.nameplates.get("name:" + normKey(name));
        anim = matchedNp || ("https://discordapp.com" + sku + "/animated");
      } else if (rawType.includes("profile effect")) {
        const matchedEf = reg.effects.get("id:" + sku) || reg.effects.get("name:" + normKey(name)) || [];
        if (matchedEf.length > 0) {
          effectLayers = matchedEf;
          anim = matchedEf[matchedEf.length - 1];
        } else if (card) {
          effectLayers = [card];
          anim = card;
        }
      } else if (rawType.includes("bundle") || rawType.includes("profile frame")) {
        anim = card;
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
      if (currency && currency.toUpperCase() !== "USD" && currency.toUpperCase() !== "ORBS") continue;
      const nested = priceRecord.amount ?? priceRecord.value ?? priceRecord.unit_amount;
      const parsed = Number(String(nested ?? "").replace(/[$,\s]/g, ""));
      if (Number.isFinite(parsed) && parsed > 0) {
        if (currency.toUpperCase() === "ORBS") return parsed >= 11000 ? 11.99 : 6.99;
        return parsed >= 100 ? parsed / 100 : parsed;
      }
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
  if (value.includes("bundle")) return "bundle" as any;
  if (value.includes("profile frame")) return "profile-frame" as any;
  if (value.includes("nameplate")) return "nameplate";
  if (value.includes("profile effect") || value.includes("effect")) return "profile-effect";
  if (value.includes("avatar decoration") || value.includes("avatar frame")) return "avatar-frame";
  return null;
}

function getFallbackImageUrl(sku: string) {
  const numericSku = /^\d+$/.test(sku) ? BigInt(sku) : BigInt(sku.split("").reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0));
  return "https://discordapp.com" + (numericSku % BigInt(6)) + ".png";
}

function getPreviewUrl(item: JsonRecord, type: string, sku: string) {
  const direct = getText(item, ["image_url", "imageUrl", "preview_url", "previewUrl", "thumbnailPreviewSrc", "thumbnail_url", "thumbnailUrl"]);
  if (direct && /^https:\/\//i.test(direct)) return direct.replace(/passthrough=false/gi, "passthrough=true");
  if (type === "avatar-frame") return "https://discordapp.com" + sku + ".png?size=320&passthrough=true";
  if (type === "nameplate") return "https://discordapp.com" + sku + "/static";
  return getFallbackImageUrl(sku);
}

function getPriceOptions(priceUsd: number): DecorPriceOption[] {
const tier = priceUsd <= 4.99 ? [79000, 66000] : priceUsd <= 5.99 ? [92000, 79000] : priceUsd <= 6.99 ? [105000, 79000] : priceUsd <= 7.99 ? [118000, 92000] : priceUsd <= 8.99 ? [136000, 118000] : priceUsd <= 9.99 ? [146000, 131000] : priceUsd <= 12.99 ? [189000, 146000] : priceUsd <= 17.99 ? [269000, 205000] :;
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
const dt = String(decorType);
const typeLabel = dt === "bundle" ? "Bundle" : dt === "profile-frame" ? "Profile Frame" : dt === "avatar-frame" ? "Avatar Frame" : dt === "profile-effect" ? "Profile Effect" : "Nameplate";
return {
id: "discord-shop-" + sku,
name,
category: "discord",
tag: typeLabel + " · " + categoryName,
emoji: dt === "bundle" ? "🎁" : dt === "avatar-frame" ? "🎀" : dt === "profile-effect" ? "✨" : "🌸",
price: keepOption.price,
originalPrice: giftOption.price,
stock: 99,
warranty: "Hỗ trợ nhận Discord Collectible theo mô tả đơn hàng.",
description: categoryName + " · " + typeLabel + " · giá tham khảo quy đổi từ $" + priceUsd.toFixed(2) + ".",
imageUrl: getPreviewUrl(item, dt, sku),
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
const reg = await fetchAnimatedRegistry();
const sources = [
{ url: "itemshop.gg", headers: { Accept: "application/json", "User-Agent": "SachiService-CollectiblesCatalog/2.0" } },
{ url: "discord.com", headers: { Accept: "application/json", "User-Agent": "SachiService-CollectiblesCatalog/2.0" } },
];
for (const source of sources) {
try {
const response = await fetch(source.url, { headers: source.headers, signal: AbortSignal.timeout(12000), next: { revalidate: 300 } });
if (!response.ok) throw new Error("HTTP " + response.status);
const payload: unknown = await response.json();
const sourcePayload = source.url.includes("itemshop.gg") ? normalizeItemshopPayload(payload, reg) : payload;
const items = normalizeCatalog(sourcePayload);
if (items.length === 0) throw new Error("Không có sản phẩm hợp lệ");
const withSkuId = items.map((p) => ({ ...p, sku_id: p.sku }));
return Response.json({ items: withSkuId, count: withSkuId.length, source: source.url.includes("itemshop.gg") ? "itemshop.gg" : "discord", warning: null, attribution: "itemshop.gg" }, { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=600" } });
} catch (error) {
console.warn("Discord catalog source failed:", source.url, error instanceof Error ? error.message : error);
}
}
return Response.json({ items: [], count: 0, source: "unavailable", warning: "Nguồn Discord Shop hiện không phản hồi; vui lòng thử lại sau." }, { status: 503, headers: { "Cache-Control": "no-store" } });
}

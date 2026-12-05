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

async function fetchAnimatedRegistry(): Promise<{
  effects: Map<string, string[]>;
  nameplates: Map<string, string>;
  avatars: Map<string, string>;
}> {
  const effects = new Map<string, string[]>();
  const nameplates = new Map<string, string>();
  const avatars = new Map<string, string>();

  const urls = [
    "https://jsdelivr.net",
    "https://jsdelivr.net",
    "https://jsdelivr.net",
  ];

  await Promise.all(
    urls.map(async (url) => {
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(8000), cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();

        if (url.endsWith("profile-effects.json")) {
          const list = Array.isArray(data) ? data : (data?.profile_effect_configs || []);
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
        } else if (url.endsWith("avatar-decorations.json")) {
          const categories = Array.isArray(data) ? data : [];
          for (const cat of categories) {
            if (!isRecord(cat) || !Array.isArray(cat.items)) continue;
            for (const item of cat.items) {
              if (!isRecord(item)) continue;
              const id = getText(item, ["id", "sku_id"]);
              const title = getText(item, ["name", "title"]);
              const asset = getText(item, ["asset", "src"]);
              const animUrl = asset.startsWith("http")
                ? asset
                : asset
                  ? "https://discordapp.com" + asset.replace(/^\/+/, "") + ".png?size=320&passthrough=true"
                  : "";
              if (animUrl) {
                if (id) avatars.set("id:" + id, animUrl);
                if (title) avatars.set("name:" + normKey(title), animUrl);
              }
            }
          }
        }
      } catch {
        // Ignore slow registry
      }
    })
  );

  return { effects, nameplates, avatars };
}

function normalizeItemshopPayload(
  payload: unknown,
  reg: { effects: Map<string, string[]>; nameplates: Map<string, string>; avatars: Map<string, string> }
): JsonRecord[] {
  if (!isRecord(payload)) return [];
  const data = isRecord(payload.data) ? payload.data : payload;
  const sections = Array.isArray(data.sections) ? data.sections : [];
  const items: JsonRecord[] = [];

  for (const section of sections) {
    if (!isRecord(section) || !Array.isArray(section.items)) continue;
    const sectionTitle = getText(section, ["title", "category"]) || "Discord Collectibles";

    for (const raw of section.items) {
      if (!isRecord(raw)) continue;
      const sku = getText(raw, ["id", "sku_id", "itemKey"]);
      const name = getText(raw, ["name", "title"]);
      const rawType = getText(raw, ["type"]).toLowerCase();
      const price = isRecord(raw.price) ? raw.price : {};
      const images = isRecord(raw.images) ? raw.images : {};

      let card = getText(images, ["card", "render", "icon", "thumbnail"]);
      let anim = getText(images, ["render", "animated", "card"]);
      let effectLayers: string[] = [];

      if (card.includes("avatar-decoration-presets") || rawType.includes("avatar")) {
        const matchedAv = reg.avatars.get("id:" + sku) || reg.avatars.get("name:" + normKey(name));
        if (card) card = card.replace(/passthrough=false/gi, "passthrough=true");
        anim = matchedAv || card;
        if (!card) card = anim;
      } else if (rawType.includes("nameplate")) {
        const matchedNp = reg.nameplates.get("id:" + sku) || reg.nameplates.get("name:" + normKey(name));
        anim = matchedNp || anim || card;
        if (!card && matchedNp) card = matchedNp.replace(/asset\.webm$/i, "static.png");
      } else if (rawType.includes("profile effect") || rawType.includes("effect")) {
        const matchedEf = reg.effects.get("id:" + sku) || reg.effects.get("name:" + normKey(name)) || [];
        if (matchedEf.length > 0) {
          effectLayers = matchedEf;
          anim = matchedEf[matchedEf.length - 1];
          if (!card) card = matchedEf[0];
        } else if (card) {
          effectLayers = [card];
          anim = card;
        }
      } else {
        anim = anim || card;
      }

      items.push({
        ...raw,
        sku_id: sku,
        category_name: sectionTitle,
        type: getText(raw, ["type"]),
        price_usd: price.amount ?? raw.price_usd ?? raw.price,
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
      const childCategory = categoryKeys.has(key)
        ? getText(current.value, ["name", "title", "category_name"]) || current.category
        : category;
      pending.push({ value: child, category: childCategory, parentProduct: sku ? item : current.parentProduct });
    }
  }
  return items;
}

function parseUsdPrice(item: JsonRecord): number {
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
  return 7.99;
}

function getDecorType(item: JsonRecord, category: string): NonNullable<CatalogProduct["decorType"]> {
  const rawType = getText(item, ["type", "kind", "product_type", "collectible_type", "item_type", "sku_type"]).toLowerCase();
  const title = getText(item, ["name", "title"]).toLowerCase();
  const cat = category.toLowerCase();
const combined = (rawType + " " + title + " " + cat).replace(/[_-]+/g, " ");
if (combined.includes("limited") || combined.includes("exclusive") || combined.includes("drop")) return "limited";
if (combined.includes("bundle combo") || combined.includes("mega bundle") || combined.includes("duo bundle")) return "bundle-combo";
if (combined.includes("bundle")) return "bundle";
if (combined.includes("profile frame")) return "profile-frame";
if (combined.includes("nameplate")) return "nameplate";
if (combined.includes("profile effect") || combined.includes("effect")) return "profile-effect";
return "avatar-frame";
}
function getPreviewUrl(item: JsonRecord, type: string, sku: string) {
  const direct = getText(item, ["image_url", "imageUrl", "preview_url", "previewUrl", "thumbnailPreviewSrc", "thumbnail_url", "thumbnailUrl"]);
  if (direct && /^https:\/\//i.test(direct)) return direct.replace(/passthrough=false/gi, "passthrough=true");
  if (type === "avatar-frame") return "https://discordapp.com" + sku + ".png?size=320&passthrough=true";
  const numericSku = /^\d+$/.test(sku) ? BigInt(sku) : BigInt(sku.split("").reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0));
  return "https://discordapp.com" + (numericSku % BigInt(6)) + ".png";
}

function getPriceOptions(priceUsd: number): DecorPriceOption[] {
const tier: [number, number] =
priceUsd <= 4.99 ? [79000, 66000] :
priceUsd <= 5.99 ? [92000, 79000] :
priceUsd <= 6.99 ? [105000, 79000] :
priceUsd <= 7.99 ? [118000, 92000] :
priceUsd <= 8.49 ? [131000, 105000] :
priceUsd <= 8.99 ? [136000, 118000] :
priceUsd <= 9.99 ? [146000, 131000] :
priceUsd <= 10.99 ? [170000, 136000] :
priceUsd <= 11.99 ? [189000, 146000] :
priceUsd <= 13.99 ? [220000, 155000] :
priceUsd <= 15.99 ? [250000, 189000] :
priceUsd <= 17.99 ? [269000, 205000] :
priceUsd <= 19.99 ? [319000, 220000] :
priceUsd <= 24.99 ? [399000, 300000] : [450000, 340000];
const [noNitroPrice, withNitroPrice] = tier;
return [
{ id: "no-nitro", label: "Không Nitro", price: noNitroPrice, originalPrice: noNitroPrice, originalUsd: priceUsd },
{ id: "with-nitro", label: "Có Nitro", price: withNitroPrice, originalPrice: noNitroPrice, originalUsd: priceUsd },
{ id: "gift", label: "Gift", price: noNitroPrice, originalPrice: noNitroPrice, originalUsd: priceUsd },
];
}
function toCatalogProduct({ item, category }: CategorizedItem): CatalogProduct | null {
const rawSku = getText(item, ["sku_id", "skuId", "sku"]);
const digitsOnly = rawSku.replace(/\D/g, "");
const sku = digitsOnly.length >= 15 && digitsOnly.length <= 22 ? digitsOnly : "";
const name = getText(item, ["name", "title", "label"]);
if (!sku || !name) return null;
const priceUsd = parseUsdPrice(item);
const decorType = getDecorType(item, category);
const decorOptions = getPriceOptions(priceUsd);
const [keepOption, , giftOption] = decorOptions;
const categoryName = category || "Discord Collectibles";
const typeLabelMap: Record<NonNullable<CatalogProduct["decorType"]>, string> = {
"avatar-frame": "Avatar Frame",
"profile-effect": "Profile Effect",
nameplate: "Nameplate",
bundle: "Bundle",
"profile-frame": "Profile Frame",
"bundle-combo": "Bundle Combo",
limited: "Limited",
};
const emojiMap: Record<NonNullable<CatalogProduct["decorType"]>, string> = {
"avatar-frame": "🎀",
"profile-effect": "✨",
nameplate: "🌸",
bundle: "🎁",
"profile-frame": "🖼️",
"bundle-combo": "💝",
limited: "👑",
};
const typeLabel = typeLabelMap[decorType];
const imageUrl = getPreviewUrl(item, decorType, sku);
const animRaw = getText(item, ["animation_url", "render_url"]).replace(/passthrough=false/gi, "passthrough=true");
const animationUrl = animRaw || imageUrl;
return {
id: "discord-shop-" + sku,
name,
category: "discord",
tag: typeLabel + " · " + categoryName,
emoji: emojiMap[decorType],
price: keepOption.price,
originalPrice: giftOption.price,
stock: 99,
warranty: "Hỗ trợ nhận Discord Collectible theo mô tả đơn hàng.",
description: categoryName + " · " + typeLabel + " · giá tham khảo quy đổi từ $" + priceUsd.toFixed(2) + ".",
imageUrl,
animationUrl,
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
const response = await fetch(source.url, {
headers: source.headers,
signal: AbortSignal.timeout(12000),
cache: "no-store",
});
if (!response.ok) throw new Error("HTTP " + response.status);
const payload: unknown = await response.json();
const sourcePayload = source.url.includes("itemshop.gg") ? normalizeItemshopPayload(payload, reg) : payload;
const items = normalizeCatalog(sourcePayload);
if (items.length === 0) throw new Error("Không có sản phẩm hợp lệ");
return Response.json(
{
items,
count: items.length,
source: "discord",
warning: null,
},
{ headers: { "Cache-Control": "no-store" } }
);
} catch (error) {
console.warn("Discord catalog source failed:", source.url, error instanceof Error ? error.message : error);
}
}
  try {
    const [avRes, efRes, npRes] = await Promise.all([
      fetch("https://jsdelivr.net", { cache: "no-store" }),
      fetch("https://jsdelivr.net", { cache: "no-store" }),
      fetch("https://jsdelivr.net", { cache: "no-store" }),
    ]);

    const fallbackItems: CatalogProduct[] = [];

    if (avRes.ok) {
      const avData = await avRes.json();
      const cats = Array.isArray(avData) ? avData : [];
      for (const cat of cats) {
        if (!isRecord(cat) || !Array.isArray(cat.items)) continue;
        const catName = getText(cat, ["name", "title"]) || "Avatar Decorations";
        for (const it of cat.items) {
          if (!isRecord(it)) continue;
          const sku = getText(it, ["id", "sku_id"]).replace(/\D/g, "");
          const name = getText(it, ["name", "title"]);
          const asset = getText(it, ["asset", "src"]);
          if (!sku || !name || !asset) continue;
          const animUrl = asset.startsWith("http")
            ? asset
            : "https://discordapp.com" + asset.replace(/^\/+/, "") + ".png?size=320&passthrough=true";
          const opts = getPriceOptions(7.99);
          fallbackItems.push({
            id: "discord-shop-" + sku,
            name,
            category: "discord",
            tag: "Avatar Frame · " + catName,
            emoji: "🎀",
            price: opts[0].price,
            originalPrice: opts[2].price,
            stock: 99,
            warranty: "Hỗ trợ nhận Discord Collectible theo mô tả đơn hàng.",
            description: catName + " · Avatar Frame · hiệu ứng động chuẩn Discord.",
            imageUrl: animUrl,
            animationUrl: animUrl,
            effectLayers: [],
            sku,
            decorType: "avatar-frame",
            collectionCategory: catName,
            discordShopUrl: "https://discord.com" + encodeURIComponent(sku),
            decorOptions: opts,
            syncSource: "discord-shop",
          });
        }
      }
    }

    if (efRes.ok) {
      const efData = await efRes.json();
      const list = Array.isArray(efData) ? efData : (efData?.profile_effect_configs || []);
      for (const it of list) {
        if (!isRecord(it)) continue;
        const sku = getText(it, ["id", "sku_id"]).replace(/\D/g, "");
        const name = getText(it, ["title", "name"]);
        if (!sku || !name) continue;
        const layers: string[] = [];
        if (Array.isArray(it.effects)) {
          for (const ef of it.effects) {
            if (isRecord(ef)) {
              const src = getText(ef, ["src", "url"]);
              if (src) layers.push(src);
            }
          }
        }
        const cover = getText(it, ["thumbnailPreviewSrc", "static_url"]) || layers[0] || "";
        const animUrl = layers[layers.length - 1] || cover;
        if (!cover && !animUrl) continue;
        const opts = getPriceOptions(8.99);
        fallbackItems.push({
          id: "discord-shop-" + sku,
          name,
          category: "discord",
          tag: "Profile Effect · Discord Collectibles",
          emoji: "✨",
          price: opts[0].price,
          originalPrice: opts[2].price,
          stock: 99,
          warranty: "Hỗ trợ nhận Discord Collectible theo mô tả đơn hàng.",
          description: "Profile Effect · hiệu ứng hồ sơ động chuẩn Discord.",
          imageUrl: cover || animUrl,
          animationUrl: animUrl,
          effectLayers: layers,
          sku,
          decorType: "profile-effect",
          collectionCategory: "Profile Effects",
          discordShopUrl: "https://discord.com" + encodeURIComponent(sku),
          decorOptions: opts,
          syncSource: "discord-shop",
        });
      }
    }

    if (npRes.ok) {
      const npData = await npRes.json();
      const list = Array.isArray(npData) ? npData : [];
      for (const it of list) {
        if (!isRecord(it)) continue;
        const sku = getText(it, ["id", "sku_id"]).replace(/\D/g, "");
        const name = getText(it, ["title", "name"]);
        const asset = getText(it, ["asset", "src", "url"]);
        if (!sku || !name || !asset) continue;
        const animUrl = asset.startsWith("http")
          ? asset
          : "https://discordapp.com" + asset.replace(/^\/+/, "") + "asset.webm";
        const staticUrl = animUrl.replace(/asset\.webm$/i, "static.png");
        const opts = getPriceOptions(6.99);
        fallbackItems.push({
          id: "discord-shop-" + sku,
          name,
          category: "discord",
          tag: "Nameplate · Discord Collectibles",
          emoji: "🌸",
          price: opts[0].price,
          originalPrice: opts[2].price,
          stock: 99,
          warranty: "Hỗ trợ nhận Discord Collectible theo mô tả đơn hàng.",
          description: "Nameplate · bảng tên động chuẩn Discord.",
          imageUrl: staticUrl,
          animationUrl: animUrl,
          effectLayers: [],
          sku,
          decorType: "nameplate",
          collectionCategory: "Nameplates",
          discordShopUrl: "https://discord.com" + encodeURIComponent(sku),
          decorOptions: opts,
          syncSource: "discord-shop",
        });
      }
    }

    const deduped = [...new Map(fallbackItems.map((x) => [x.sku, x])).values()];
    if (deduped.length > 0) {
      return Response.json(
        {
          items: deduped,
          count: deduped.length,
          source: "discord-cdn",
          warning: null,
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }
  } catch (e) {
    console.warn("CDN fallback failed:", e);
  }

  return Response.json(
    {
      items: [],
      count: 0,
      source: "unavailable",
      error: "Không thể kết nối tới bất kỳ nguồn Discord Shop nào lúc này.",
    },
    { status: 503, headers: { "Cache-Control": "no-store" } }
  );
}

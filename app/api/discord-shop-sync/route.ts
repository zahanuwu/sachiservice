import type { CatalogProduct, DecorPriceOption } from "@/data/sachiData";

type JsonRecord = Record<string, unknown>;

interface CategorizedItem {
  item: JsonRecord;
  category: string;
}

const fallbackItems: JsonRecord[] = [
  { sku_id: "1370000000000000001", name: "Cloud Bunny · Avatar Decoration", category: "Cloud Garden", type: "AVATAR_DECORATION", asset: "sachi-cloud-bunny", price_usd: 4.99 },
  { sku_id: "1370000000000000002", name: "Sakura Ribbon · Avatar Decoration", category: "Sakura Garden", type: "AVATAR_DECORATION", asset: "sachi-sakura-ribbon", price_usd: 5.99 },
  { sku_id: "1370000000000000003", name: "Moonlit Cat · Avatar Decoration", category: "Midnight Friends", type: "AVATAR_DECORATION", asset: "sachi-moonlit-cat", price_usd: 6.99 },
  { sku_id: "1370000000000000004", name: "Peach Blossom · Avatar Decoration", category: "Sakura Garden", type: "AVATAR_DECORATION", asset: "sachi-peach-blossom", price_usd: 7.99 },
  { sku_id: "1370000000000000005", name: "Starry Picnic · Avatar Decoration", category: "Cloud Garden", type: "AVATAR_DECORATION", asset: "sachi-starry-picnic", price_usd: 8.99 },
  { sku_id: "1370000000000000006", name: "Dreamy Cloud · Avatar Decoration", category: "Cloud Garden", type: "AVATAR_DECORATION", asset: "sachi-dreamy-cloud", price_usd: 9.99 },
  { sku_id: "1370000000000000007", name: "Petal Drift · Profile Effect", category: "Sakura Garden", type: "PROFILE_EFFECT", asset: "sachi-petal-drift", price_usd: 4.99 },
  { sku_id: "1370000000000000008", name: "Twilight Spark · Profile Effect", category: "Midnight Friends", type: "PROFILE_EFFECT", asset: "sachi-twilight-spark", price_usd: 5.99 },
  { sku_id: "1370000000000000009", name: "Cloud Parade · Profile Effect", category: "Cloud Garden", type: "PROFILE_EFFECT", asset: "sachi-cloud-parade", price_usd: 6.99 },
  { sku_id: "1370000000000000010", name: "Rose Lantern · Profile Effect", category: "Sakura Garden", type: "PROFILE_EFFECT", asset: "sachi-rose-lantern", price_usd: 7.99 },
  { sku_id: "1370000000000000011", name: "Stardust Waltz · Profile Effect", category: "Midnight Friends", type: "PROFILE_EFFECT", asset: "sachi-stardust-waltz", price_usd: 8.99 },
  { sku_id: "1370000000000000012", name: "Aurora Parade · Profile Effect", category: "Cloud Garden", type: "PROFILE_EFFECT", asset: "sachi-aurora-parade", price_usd: 9.99 },
  { sku_id: "1370000000000000013", name: "Pink Cloud · Nameplate", category: "Cloud Garden", type: "NAMEPLATE", asset: "sachi-pink-cloud", price_usd: 4.99 },
  { sku_id: "1370000000000000014", name: "Cherry Note · Nameplate", category: "Sakura Garden", type: "NAMEPLATE", asset: "sachi-cherry-note", price_usd: 5.99 },
  { sku_id: "1370000000000000015", name: "Velvet Night · Nameplate", category: "Midnight Friends", type: "NAMEPLATE", asset: "sachi-velvet-night", price_usd: 6.99 },
  { sku_id: "1370000000000000016", name: "Sweet Peony · Nameplate", category: "Sakura Garden", type: "NAMEPLATE", asset: "sachi-sweet-peony", price_usd: 7.99 },
  { sku_id: "1370000000000000017", name: "Moon Rabbit · Nameplate", category: "Midnight Friends", type: "NAMEPLATE", asset: "sachi-moon-rabbit", price_usd: 8.99 },
  { sku_id: "1370000000000000018", name: "Golden Wishes · Nameplate", category: "Cloud Garden", type: "NAMEPLATE", asset: "sachi-golden-wishes", price_usd: 9.99 },
];

function normalizeItemshopPayload(payload: unknown): JsonRecord[] {
  if (!isRecord(payload)) return [];
  const data = isRecord(payload.data) ? payload.data : payload;
  const sections = Array.isArray(data.sections) ? data.sections : [];
  const items: JsonRecord[] = [];
  for (const section of sections) {
    if (!isRecord(section) || !Array.isArray(section.items)) continue;
    for (const raw of section.items) {
      if (!isRecord(raw)) continue;
      const price = isRecord(raw.price) ? raw.price : {};
      const images = isRecord(raw.images) ? raw.images : {};
      const card = getText(images, ["card", "render"]);
      items.push({
        ...raw,
        sku_id: getText(raw, ["id", "itemKey"]),
        category_name: getText(section, ["title", "category"]) || "Discord Collectibles",
        type: getText(raw, ["type"]),
        price_usd: price.amount,
        preview_url: card,
        image_url: card,
        animation_url: getText(images, ["render"]),
        effectLayers: Array.isArray(raw.effects) ? raw.effects : [],
        asset: card,
      });
    }
  }
  return items;
}

const isRecord = (value: unknown): value is JsonRecord =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function getText(record: JsonRecord, keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number") return String(value);
  }
  return "";
}

function collectItems(value: unknown): CategorizedItem[] {
  const items: CategorizedItem[] = [];
  const visited = new WeakSet<object>();
  const pending: Array<{
    value: unknown;
    category: string;
    parentProduct?: JsonRecord;
  }> = [{ value, category: "" }];
  const categoryKeys = new Set(["categories", "collectibles_categories", "collectible_categories"]);
  const childKeys = [
    ...categoryKeys,
    "items",
    "collectibles",
    "products",
    "entries",
    "data",
    "variants",
    "product_variants",
    "skus",
  ];

  while (pending.length > 0) {
    const current = pending.pop();
    if (!current) continue;

    if (Array.isArray(current.value)) {
      for (const entry of current.value) {
        pending.push({ ...current, value: entry });
      }
      continue;
    }
    if (!isRecord(current.value) || visited.has(current.value)) continue;
    visited.add(current.value);

    const sku = getText(current.value, ["sku_id", "skuId", "sku"]);
    const item = current.parentProduct
      ? { ...current.parentProduct, ...current.value }
      : current.value;
    const category = getText(item, ["category_name", "category"]) || current.category;

    if (sku) items.push({ item, category });

    for (const key of childKeys) {
      const child = current.value[key];
      if (!Array.isArray(child) && !isRecord(child)) continue;

      const childCategory = categoryKeys.has(key)
        ? getText(current.value, ["name", "title", "category_name"]) || current.category
        : category;
      pending.push({
        value: child,
        category: childCategory,
        parentProduct: sku ? item : current.parentProduct,
      });
    }
  }

  return items;
}

function parseUsdPrice(item: JsonRecord): number | null {
  const candidates = [
    item.price_usd,
    item.original_price_usd,
    item.base_price,
    item.price,
    item.price_tier,
    item.prices,
  ];

  for (const candidate of candidates) {
    const priceRecord = isRecord(candidate) ? candidate : null;
    if (priceRecord) {
      const currency = getText(priceRecord, ["currency", "currency_code"]);
      if (currency && currency.toUpperCase() !== "USD") continue;
      const nested = priceRecord.amount ?? priceRecord.value ?? priceRecord.unit_amount;
      const parsed = Number(String(nested ?? "").replace(/[$,\s]/g, ""));
      if (Number.isFinite(parsed) && parsed > 0) {
        return parsed >= 100 ? parsed / 100 : parsed;
      }
      continue;
    }

    const parsed = Number(String(candidate ?? "").replace(/[$,\s]/g, ""));
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed >= 100 ? parsed / 100 : parsed;
    }
  }
  return null;
}

function getDecorType(item: JsonRecord, category: string): NonNullable<CatalogProduct["decorType"]> | null {
  const value = [
    getText(item, ["type", "kind", "product_type", "collectible_type", "item_type", "sku_type"]),
    getText(item, ["name", "title"]),
    category,
  ].join(" ").toLowerCase().replace(/[_-]+/g, " ");

  if (value.includes("nameplate")) return "nameplate";
  if (value.includes("profile effect") || value.includes("effect")) return "profile-effect";
  if (value.includes("avatar decoration") || value.includes("avatar frame")) return "avatar-frame";
  return null;
}

function getAsset(item: JsonRecord) {
  const value =
    item.asset ??
    item.asset_hash ??
    item.asset_id ??
    item.preview_asset ??
    item.avatar_decoration_asset ??
    item.profile_effect_asset ??
    item.nameplate_asset ??
    item.image_asset;
  if (typeof value === "string") return value.trim();
  if (isRecord(value)) return getText(value, ["url", "src", "asset", "hash", "id"]);
  return "";
}

function getPreviewUrl(item: JsonRecord, type: NonNullable<CatalogProduct["decorType"]>, sku: string) {
  const direct = getText(item, [
    "thumbnailPreviewSrc",
    "animation_url",
    "render_url",
    "preview_url",
    "previewUrl",
    "image_url",
    "imageUrl",
    "thumbnail_url",
    "thumbnailUrl",
  ]);
  if (direct && /^https:\/\//i.test(direct)) return direct;

  const effectValues = [item.effects, item.effect, item.profile_effect];
  for (const value of effectValues) {
    const entries = Array.isArray(value) ? value : [value];
    for (const entry of entries) {
      if (typeof entry === "string" && /^https:\/\//i.test(entry)) return entry;
      if (isRecord(entry)) {
        const url = getText(entry, ["thumbnailPreviewSrc", "preview_url", "image_url", "url", "src"]);
        if (url && /^https:\/\//i.test(url)) return url;
      }
    }
  }

  const asset = getAsset(item);
  if (!asset) return getFallbackImageUrl(sku);
  if (/^https:\/\//i.test(asset)) {
    try {
      const url = new URL(asset);
      return ["cdn.discordapp.com", "media.discordapp.net"].includes(url.hostname)
        ? url.toString()
        : getFallbackImageUrl(sku);
    } catch {
      return getFallbackImageUrl(sku);
    }
  }

  const safeAsset = asset.replace(/^\/+/, "").split("/").map(encodeURIComponent).join("/");
  if (type === "avatar-frame") return `https://cdn.discordapp.com/avatar-decoration-presets/${safeAsset}.png?size=240&passthrough=true`;
  if (type === "nameplate") return `https://cdn.discordapp.com/collectibles/${safeAsset}`;
  const filename = /\.(?:png|jpe?g|gif|webp|avif|webm)$/i.test(safeAsset) ? safeAsset : `${safeAsset}.png`;
  return `https://cdn.discordapp.com/profile-effects/${filename}?size=240&passthrough=true`;
}

function getFallbackImageUrl(sku: string) {
  const numericSku = /^\d+$/.test(sku) ? BigInt(sku) : BigInt(sku.split("").reduce((hash, character) => (hash * 31 + character.charCodeAt(0)) >>> 0, 0));
  return `https://cdn.discordapp.com/embed/avatars/${numericSku % BigInt(6)}.png`;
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
  const typeLabel = decorType === "avatar-frame"
    ? "Avatar Frame"
    : decorType === "profile-effect"
      ? "Profile Effect"
      : "Nameplate";

  return {
    id: `discord-shop-${sku}`,
    name,
    category: "discord",
    tag: `${typeLabel} · ${categoryName}`,
    emoji: decorType === "avatar-frame" ? "🎀" : decorType === "profile-effect" ? "✨" : "🌸",
    price: keepOption.price,
    originalPrice: giftOption.price,
    stock: 99,
    warranty: "Hỗ trợ nhận Discord Collectible theo mô tả đơn hàng.",
    description: `${categoryName} · ${typeLabel} · giá tham khảo quy đổi từ $${priceUsd.toFixed(2)}.`,
    imageUrl: getPreviewUrl(item, decorType, sku),
    animationUrl: getText(item, ["animation_url", "render_url"]),
    effectLayers: Array.isArray(item.effectLayers) ? item.effectLayers.filter((value): value is string => typeof value === "string") : [],
    sku,
    decorType,
    collectionCategory: categoryName,
    discordShopUrl: `https://discord.com/shop#itemSkuId=${encodeURIComponent(sku)}`,
    decorOptions,
    syncSource: "discord-shop",
  };
}

function normalizeCatalog(payload: unknown): CatalogProduct[] {
  const categorized = collectItems(payload);
  const products = categorized
    .map(toCatalogProduct)
    .filter((product): product is CatalogProduct => product !== null);
  return [...new Map(products.map((product) => [product.sku, product])).values()];
}

function getFallbackCatalog() {
  return normalizeCatalog(
    fallbackItems.map((item) => ({
      ...item,
      category_name: getText(item, ["category"]),
    })),
  );
}

function addSkuId(products: CatalogProduct[]) {
  return products.map((product) => ({ ...product, sku_id: product.sku }));
}

export async function GET() {
  const sources = [
    { url: "https://itemshop.gg/api/v1/shop/discord", headers: { Accept: "application/json", "User-Agent": "SachiService-CollectiblesCatalog/2.0" } },
    { url: "https://discord.com/api/v9/collectibles-categories?country_code=US", headers: { Accept: "application/json", "User-Agent": "SachiService-CollectiblesCatalog/2.0" } },
  ];
  for (const source of sources) try {
    const response = await fetch(
      source.url,
      {
        headers: source.headers,
        signal: AbortSignal.timeout(12000),
        next: { revalidate: 300 },
      },
    );
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload: unknown = await response.json();
    const sourcePayload = source.url.includes("itemshop.gg") ? normalizeItemshopPayload(payload) : payload;
    const items = normalizeCatalog(sourcePayload);
    if (items.length === 0) throw new Error("Không có sản phẩm hợp lệ");
    return Response.json({ items: addSkuId(items), count: items.length, source: source.url.includes("itemshop.gg") ? "itemshop.gg" : "discord", warning: null, attribution: "https://itemshop.gg/discord" }, { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=600" } });
  } catch (error) {
    console.warn("Discord catalog source failed:", source.url, error instanceof Error ? error.message : error);
  }

  /* Do not silently replace a real catalog with the old 18-item demo list. */
  return Response.json({ items: [], count: 0, source: "unavailable", warning: "Nguồn Discord Shop hiện không phản hồi; vui lòng thử lại sau." }, { status: 503, headers: { "Cache-Control": "no-store" } });
}

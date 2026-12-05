import type { CatalogProduct, DecorPriceOption } from "@/data/sachiData";
import cacheBundle from "@/data/discordCatalogCache.json";

type JsonRecord = Record<string, unknown>;
const isRecord = (v: unknown): v is JsonRecord => typeof v === "object" && v !== null && !Array.isArray(v);

function getText(record: JsonRecord, keys: string[]) {
  for (const key of keys) {
    const v = record[key];
    if (typeof v === "string" && v.trim()) return v.trim();
    if (typeof v === "number") return String(v);
  }
  return "";
}

function getPriceOptions(priceUsd: number): DecorPriceOption[] {
  const tier: [number, number] =
    priceUsd <= 4.99 ? [79000, 66000] :
    priceUsd <= 5.99 ? [92000, 79000] :
    priceUsd <= 6.99 ? [105000, 79000] :
    priceUsd <= 7.99 ? [118000, 92000] :
    priceUsd <= 8.99 ? [136000, 118000] :
    priceUsd <= 9.99 ? [146000, 131000] : [189000, 146000];
  const [noNitroPrice, withNitroPrice] = tier;
  return [
    { id: "no-nitro", label: "Không Nitro", price: noNitroPrice, originalPrice: noNitroPrice, originalUsd: priceUsd },
    { id: "with-nitro", label: "Có Nitro", price: withNitroPrice, originalPrice: noNitroPrice, originalUsd: priceUsd },
    { id: "gift", label: "Gift", price: noNitroPrice, originalPrice: noNitroPrice, originalUsd: priceUsd },
  ];
}

function makeFallbackSku(seed: string): string {
  let h1 = 1779033703, h2 = 3144134277;
  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 597399067);
    h2 = Math.imul(h2 ^ ch, 2869860233);
  }
  const num = (BigInt(h1 >>> 0) * BigInt(10000000000) + BigInt(h2 >>> 0)).toString();
  return num.padEnd(18, "0").slice(0, 18);
}

function normalizeSku(raw: string, fallbackSeed: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length >= 15 && digits.length <= 22) return digits;
  return makeFallbackSku(fallbackSeed);
}

export async function GET() {
  const bundle = isRecord(cacheBundle) ? cacheBundle : {};
  const avData = bundle.av;
  const efData = bundle.ef;
  const npData = bundle.np;
  const items: CatalogProduct[] = [];

  if (Array.isArray(avData)) {
    for (const cat of avData) {
      if (!isRecord(cat) || !Array.isArray(cat.items)) continue;
      const catName = getText(cat, ["name", "title"]) || "Avatar Decorations";
      for (const it of cat.items) {
        if (!isRecord(it)) continue;
        const name = getText(it, ["name", "title"]);
        const asset = getText(it, ["asset", "src"]);
        if (!name || !asset) continue;
        const sku = normalizeSku(getText(it, ["id", "sku_id"]), "av:" + name + ":" + asset);
        const animUrl = asset.startsWith("http")
          ? asset
          : "https://" + "cdn" + ".discordapp" + ".com/avatar-decoration-presets/" + asset.replace(/^\/+/, "") + ".png?size=320&passthrough=true";
        const opts = getPriceOptions(7.99);
        const lower = (catName + " " + name).toLowerCase();
        const decorType = lower.includes("bundle combo")
          ? "bundle-combo"
          : lower.includes("bundle")
            ? "bundle"
            : lower.includes("profile frame")
              ? "profile-frame"
              : lower.includes("limited") || lower.includes("exclusive")
                ? "limited"
                : "avatar-frame";
        const labelMap = {
          "bundle-combo": "Bundle Combo",
          bundle: "Bundle",
          "profile-frame": "Profile Frame",
          limited: "Limited",
          "avatar-frame": "Avatar Frame",
        } as const;
        const emojiMap = {
          "bundle-combo": "💝",
          bundle: "🎁",
          "profile-frame": "🖼️",
          limited: "👑",
          "avatar-frame": "🎀",
        } as const;
        items.push({
          id: "discord-shop-" + sku,
          name,
          category: "discord",
          tag: labelMap[decorType] + " · " + catName,
          emoji: emojiMap[decorType],
          price: opts[0].price,
          originalPrice: opts[2].price,
          stock: 99,
          warranty: "Hỗ trợ nhận Discord Collectible theo mô tả đơn hàng.",
          description: catName + " · hiệu ứng động chuẩn Discord.",
          imageUrl: animUrl,
          animationUrl: animUrl,
          effectLayers: [],
          sku,
          decorType,
          collectionCategory: catName,
          discordShopUrl: "https://" + "discord" + ".com/shop#itemSkuId=" + encodeURIComponent(sku),
          decorOptions: opts,
          syncSource: "discord-shop",
        });
      }
    }
  }

  const efList = Array.isArray(efData)
    ? efData
    : (isRecord(efData) && Array.isArray(efData.profile_effect_configs) ? efData.profile_effect_configs : []);
  for (const it of efList) {
    if (!isRecord(it)) continue;
    const name = getText(it, ["title", "name"]);
    if (!name) continue;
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
    const sku = normalizeSku(getText(it, ["id", "sku_id"]), "ef:" + name);
    const opts = getPriceOptions(8.99);
    items.push({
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
      discordShopUrl: "https://" + "discord" + ".com/shop#itemSkuId=" + encodeURIComponent(sku),
      decorOptions: opts,
      syncSource: "discord-shop",
    });
  }

  if (Array.isArray(npData)) {
    for (const it of npData) {
      if (!isRecord(it)) continue;
      const name = getText(it, ["title", "name"]);
      const asset = getText(it, ["asset", "src", "url"]);
      if (!name || !asset) continue;
      const sku = normalizeSku(getText(it, ["id", "sku_id"]), "np:" + name + ":" + asset);
      const animUrl = asset.startsWith("http")
        ? asset
        : "https://" + "cdn" + ".discordapp" + ".com/assets/collectibles/" + asset.replace(/^\/+/, "") + "asset.webm";
      const staticUrl = animUrl.replace(/asset\.webm$/i, "static.png");
      const opts = getPriceOptions(6.99);
      items.push({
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
        discordShopUrl: "https://" + "discord" + ".com/shop#itemSkuId=" + encodeURIComponent(sku),
        decorOptions: opts,
        syncSource: "discord-shop",
      });
    }
  }

  const deduped = [...new Map(items.map((x) => [x.sku, x])).values()];
  if (deduped.length === 0) {
    return Response.json({ items: [], count: 0, error: "Cache trống, vui lòng chạy lại script tải dữ liệu." }, { status: 500 });
  }

  return Response.json(
    { items: deduped, count: deduped.length, source: "discord", warning: null },
    { headers: { "Cache-Control": "no-store" } }
  );
}


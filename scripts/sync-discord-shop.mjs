import fs from "node:fs";
import path from "node:path";

const url = "https://" + "itemshop" + ".gg/api/v1/shop/discord";
const discordApi = "https://discord.com/api/v9";
const cdn = "https://" + "cdn.discordapp" + ".com";
let nextDiscordRequestAt = 0;

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForDiscordSlot() {
  const now = Date.now();
  const scheduledAt = Math.max(now, nextDiscordRequestAt);
  nextDiscordRequestAt = scheduledAt + 250;
  if (scheduledAt > now) await delay(scheduledAt - now);
}
console.log("Dang tai du lieu moi nhat tu Discord Shop...");
const res = await fetch(url, {
  headers: {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    "Accept": "application/json"
  }
});
if (!res.ok) throw new Error("HTTP " + res.status);
const raw = await res.json();
const data = raw?.data ?? raw;
const sections = Array.isArray(data?.sections) ? data.sections : [];

function getPriceOptions(usd) {
  const table = [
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

function makeSku(seed) {
  let h1 = 1779033703, h2 = 3144134277;
  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 597399067);
    h2 = Math.imul(h2 ^ ch, 2869860233);
  }
  return (BigInt(h1 >>> 0) * BigInt(10000000000) + BigInt(h2 >>> 0)).toString().padEnd(18, "0").slice(0, 18);
}

function parseUsd(priceObj) {
  if (!priceObj || typeof priceObj !== "object") return 7.99;
  const currency = String(priceObj.currency || "").toUpperCase();
  const amt = Number(priceObj.amount ?? priceObj.value ?? 0);
  if (!Number.isFinite(amt) || amt <= 0) return 7.99;
  if (currency === "ORBS") return amt >= 11000 ? 11.99 : 6.99;
  return amt >= 100 ? amt / 100 : amt;
}

const map = new Map();
const rawBundleSubs = new Map();
const previousCatalog = JSON.parse(fs.readFileSync("data/discordCatalogCache.json", "utf8"));
const previousBySku = new Map(previousCatalog.map((item) => [String(item.sku || ""), item]));

function isCachedAsset(value) {
  if (typeof value !== "string" || !/^\/discord-effects\/[\w.-]+\.png$/i.test(value)) return false;
  return fs.existsSync(`public${value.replace(/\//g, path.sep)}`);
}

function effectLayerSource(layer) {
  return typeof layer === "string" ? layer : layer?.src;
}

function isCachedEffectLayer(layer) {
  return isCachedAsset(effectLayerSource(layer));
}

function normalizeEffectLayers(effects) {
  if (!Array.isArray(effects)) return [];
  return effects.flatMap((effect) => {
    const src = typeof effect === "string"
      ? effect
      : (effect?.src || effect?.url || effect?.asset || "");
    if (typeof src !== "string" || !src.startsWith("http")) return [];
    if (typeof effect === "string") return [{ src }];
    return [{
      src,
      ...(Number.isFinite(effect.start) ? { start: effect.start } : {}),
      ...(Number.isFinite(effect.duration) ? { duration: effect.duration } : {}),
      ...(typeof effect.loop === "boolean" ? { loop: effect.loop } : {}),
      ...(Number.isFinite(effect.loopDelay) ? { loopDelay: effect.loopDelay } : {}),
      ...(Number.isFinite(effect.zIndex) ? { zIndex: effect.zIndex } : {}),
      ...(Array.isArray(effect.randomizedSources)
        ? { randomizedSources: effect.randomizedSources.filter((source) => typeof source === "string") }
        : {}),
    }];
  });
}

async function mapLimit(items, limit, callback) {
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next++;
      await callback(items[index]);
    }
  });
  await Promise.all(workers);
}

async function fetchCollectible(sku) {
  for (let attempt = 0; attempt < 5; attempt++) {
    await waitForDiscordSlot();
    const response = await fetch(`${discordApi}/collectibles-products/${encodeURIComponent(sku)}?include_bundles=true`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept": "application/json",
      },
    });
    if (response.status === 429) {
      const body = await response.json().catch(() => ({}));
      const retryAfter = Number(response.headers.get("retry-after")) * 1000 || Number(body.retry_after) * 1000 || 3000;
      nextDiscordRequestAt = Math.max(nextDiscordRequestAt, Date.now() + retryAfter);
      if (attempt === 4) throw new Error(`Discord product ${sku}: HTTP 429 after retries.`);
      continue;
    }
    if (!response.ok) throw new Error(`Discord product ${sku}: HTTP ${response.status}`);
    return response.json();
  }
  throw new Error(`Discord product ${sku}: exhausted retries.`);
}

for (const sec of sections) {
  const catName = String(sec?.title || sec?.category || "Discord Collectibles").trim();
  const items = Array.isArray(sec?.items) ? sec.items : [];
  for (const it of items) {
    const name = String(it?.name || it?.title || "").trim();
    if (!name) continue;
    const rawId = String(it?.id || it?.sku_id || it?.itemKey || "").replace(/\D/g, "");
    const sku = rawId.length >= 15 && rawId.length <= 22 ? rawId : makeSku(catName + ":" + name);
    const rawType = String(it?.type || "").toLowerCase();
    const combined = (rawType + " " + name + " " + catName).toLowerCase().replace(/[_-]+/g, " ");

    let decorType = "avatar-frame";
    if (combined.includes("limited") || combined.includes("exclusive") || combined.includes("drop")) decorType = "limited";
    else if (combined.includes("bundle combo") || combined.includes("mega bundle") || combined.includes("duo bundle")) decorType = "bundle-combo";
    else if (combined.includes("bundle")) decorType = "bundle";
    else if (combined.includes("profile frame")) decorType = "profile-frame";
    else if (combined.includes("nameplate")) decorType = "nameplate";
    else if (combined.includes("profile effect") || combined.includes("effect")) decorType = "profile-effect";

    const labels = {
      "avatar-frame": "Avatar Frame", "profile-effect": "Profile Effect", "nameplate": "Nameplate",
      "bundle": "Bundle", "profile-frame": "Profile Frame", "bundle-combo": "Bundle Combo", "limited": "Limited"
    };
    const emojis = {
      "avatar-frame": "🎀", "profile-effect": "✨", "nameplate": "🌸",
      "bundle": "🎁", "profile-frame": "🖼️", "bundle-combo": "💝", "limited": "👑"
    };

    const imgs = it?.images && typeof it.images === "object" ? it.images : {};
    let card = String(imgs.card || imgs.render || imgs.icon || imgs.thumbnail || "").trim();
    let render = String(imgs.render || imgs.animated || card).trim();
    if (!card && !render) continue;

    const layers = normalizeEffectLayers(it?.effects);
    if (layers.length === 0) {
      if (card) layers.push({ src: card });
      if (render && render !== card) layers.push({ src: render });
    }

    const subs = Array.isArray(it?.items) ? it.items : (Array.isArray(it?.bundledItems) ? it.bundledItems : []);
    if (subs.length > 0) rawBundleSubs.set(sku, subs);

    const priceUsd = parseUsd(it?.price);
    const opts = getPriceOptions(priceUsd);
    const typeLabel = labels[decorType];

    const product = {
      id: "discord-shop-" + sku,
      name,
      category: "discord",
      tag: typeLabel + " · " + catName,
      emoji: emojis[decorType],
      price: opts[0].price,
      originalPrice: opts[2].price,
      stock: 99,
      warranty: "Hỗ trợ nhận Discord Collectible theo mô tả đơn hàng.",
      description: catName + " · " + typeLabel + " · giá tham khảo quy đổi từ $" + priceUsd.toFixed(2) + ".",
      imageUrl: card || render,
      animationUrl: render || card,
      effectLayers: layers,
      sku,
      decorType,
      collectionCategory: catName,
      discordShopUrl: "https://" + "discord" + ".com/shop#itemSkuId=" + encodeURIComponent(sku),
      decorOptions: opts,
      syncSource: "discord-shop"
    };
    const previous = previousBySku.get(sku);
    if (previous?.imageUrl === product.imageUrl) {
      if (isCachedAsset(previous.animationUrl)) product.animationUrl = previous.animationUrl;
      if (Array.isArray(previous.effectLayers) && previous.effectLayers.length > 0 &&
        previous.effectLayerCount === previous.effectLayers.length &&
        previous.effectLayers.every(isCachedEffectLayer) &&
        previous.effectLayers.length === product.effectLayers.length) {
        product.effectLayers = product.effectLayers.map((layer, index) => {
          const previousLayer = previous.effectLayers[index];
          return {
            ...(typeof previousLayer === "string" ? {} : previousLayer),
            ...layer,
            src: effectLayerSource(previousLayer),
          };
        });
        product.effectLayerCount = product.effectLayers.length;
      }
      if (typeof previous.videoUrl === "string" && /^\/discord-effects\/[\w.-]+\.webm$/i.test(previous.videoUrl)) {
        const videoPath = `public${previous.videoUrl.replace(/\//g, path.sep)}`;
        if (fs.existsSync(videoPath)) product.videoUrl = previous.videoUrl;
      }
    }
    map.set(sku, product);
  }
}

const catalog = [...map.values()];

const bundles = catalog.filter((item) => item.decorType === "bundle" || item.decorType === "bundle-combo");
const bundlePartNames = {
  "avatar-frame": "Avatar Frame",
  "profile-effect": "Profile Effect",
  nameplate: "Nameplate",
  "profile-frame": "Profile Frame",
};
let bundleApiMatches = 0;
let bundleApiFailures = 0;
const apiSyncedBundleSkus = new Set();
await mapLimit(bundles, 6, async (bundle) => {
  const bp = {};
  let bundleItems = [];
  let apiItemsFetched = false;
  try {
    const details = await fetchCollectible(bundle.sku);
    const apiItems = Array.isArray(details.items) ? details.items : [];
    const bundledProducts = new Map(
      (Array.isArray(details.bundled_products) ? details.bundled_products : [])
        .map((item) => [String(item.sku_id || ""), item])
    );
    for (const part of apiItems) {
      const sku = String(part?.sku_id || "");
      const found = map.get(sku);
      const typeByCode = {
        0: "avatar-frame",
        1: "profile-effect",
        2: "nameplate",
        3: "profile-frame",
      };
      const decorType = typeByCode[part.type];
      if (!decorType) continue;
      const effectLayers = normalizeEffectLayers(part.effects);
      const profileFrameLayers = part.type === 3
        ? (part.layers || []).flatMap((layer) => layer?.id ? [{
            src: `${cdn}/media/v1/collectibles-shop/${sku}/${layer.id}/static`,
            ...(layer.order === "front" || layer.order === "back" ? { order: layer.order } : {}),
            ...(layer.anchor === "center" || layer.anchor === "top" || layer.anchor === "bottom"
              ? { anchor: layer.anchor }
              : {}),
          }] : [])
        : [];
      const url = part.type === 0
        ? found?.animationUrl || found?.imageUrl ||
          (part.asset ? `${cdn}/avatar-decoration-presets/${part.asset}.png?size=320&passthrough=true` : undefined)
        : part.type === 1
          ? effectLayers[0]?.src || found?.animationUrl || found?.imageUrl
          : part.type === 2
            ? found?.animationUrl || `${cdn}/media/v1/collectibles-shop/${sku}/animated`
            : profileFrameLayers[0]?.src || found?.animationUrl || found?.imageUrl || (() => {
                const layer = (part.layers || []).find((item) => item?.id)?.id;
                return layer ? `${cdn}/media/v1/collectibles-shop/${sku}/${layer}/static` : undefined;
              })();
      const bundleItem = {
        sku,
        name: String(
          part.title ||
          found?.name ||
          bundledProducts.get(sku)?.name ||
          previousBySku.get(bundle.sku)?.bundleParts?.items?.find((item) => item.sku === sku)?.name ||
          bundlePartNames[decorType]
        ),
        decorType,
        ...(url ? { url } : {}),
        ...(effectLayers.length > 0 ? { effectLayers } : {}),
        ...(profileFrameLayers.length > 0 ? { profileFrameLayers } : {}),
      };
      bundleItems.push(bundleItem);
      if (part.type === 0 && !bp.avatarFrameSku) {
        bp.avatarFrameSku = sku;
        bp.avatarFrameUrl = url;
      } else if (part.type === 1 && !bp.effectSku) {
        bp.effectSku = sku;
        bp.effectLayers = effectLayers;
        bp.effectUrl = url;
      } else if (part.type === 2 && !bp.nameplateSku) {
        bp.nameplateSku = sku;
        bp.nameplateUrl = url;
      } else if (part.type === 3 && !bp.profileFrameSku) {
        bp.profileFrameSku = sku;
        bp.profileFrameUrl = url;
        if (profileFrameLayers.length > 0) bp.profileFrameLayers = profileFrameLayers;
      }
    }
    apiItemsFetched = apiItems.length > 0 && bundleItems.length === apiItems.length;
    bp.items = bundleItems;
    if (apiItemsFetched) {
      apiSyncedBundleSkus.add(bundle.sku);
      bundleApiMatches++;
    }
  } catch (error) {
    bundleApiFailures++;
    console.warn(`Không lấy được thành phần Discord cho bundle ${bundle.name} (${bundle.sku}): ${error.message}`);
  }

  const subs = apiItemsFetched ? [] : (rawBundleSubs.get(bundle.sku) || []);
  for (const sub of subs) {
    const subId = String(sub?.id || sub?.sku_id || sub || "").replace(/\D/g, "");
    const found = subId ? map.get(subId) : null;
    if (!found) continue;
    if (found.decorType === "avatar-frame" && !bp.avatarFrameSku) {
      bp.avatarFrameSku = found.sku;
      bp.avatarFrameUrl = found.animationUrl || found.imageUrl;
    }
    if (found.decorType === "profile-frame" && !bp.profileFrameSku) {
      bp.profileFrameSku = found.sku;
      bp.profileFrameUrl = found.animationUrl || found.imageUrl;
    }
    if (found.decorType === "nameplate" && !bp.nameplateSku) {
      bp.nameplateSku = found.sku;
      bp.nameplateUrl = `${cdn}/media/v1/collectibles-shop/${found.sku}/animated`;
    }
    if (found.decorType === "profile-effect" && !bp.effectSku) {
      bp.effectSku = found.sku;
      bp.effectUrl = found.animationUrl || found.imageUrl;
      bp.effectLayers = found.effectLayers;
    }
  }

  if (!apiItemsFetched) {
    bundleItems = [
      ["avatarFrameSku", "avatarFrameUrl", "avatar-frame"],
      ["effectSku", "effectUrl", "profile-effect"],
      ["nameplateSku", "nameplateUrl", "nameplate"],
      ["profileFrameSku", "profileFrameUrl", "profile-frame"],
    ].flatMap(([skuKey, urlKey, decorType]) => {
      const sku = bp[skuKey];
      const url = bp[urlKey];
      if (!sku || !url) return [];
      const found = map.get(String(sku));
      return [{
        sku: String(sku),
        name: found?.name || String(decorType),
        decorType,
        url,
        ...(decorType === "profile-effect" && bp.effectLayers?.length
          ? { effectLayers: bp.effectLayers }
          : {}),
      }];
    });
    if (bundleItems.length > 0) bp.items = bundleItems;
  }

  const previousParts = previousBySku.get(bundle.sku)?.bundleParts;
  if (!apiItemsFetched && previousParts && Object.keys(previousParts).length > 0) {
    Object.assign(bp, previousParts);
    bundleItems = Array.isArray(previousParts.items) ? previousParts.items : [];
  }
  if (previousParts) {
    for (const [skuKey, urlKey] of [
      ["avatarFrameSku", "avatarFrameUrl"],
      ["profileFrameSku", "profileFrameUrl"],
      ["nameplateSku", "nameplateUrl"],
      ["effectSku", "effectUrl"],
    ]) {
      if (bp[skuKey] && bp[skuKey] === previousParts[skuKey] && isCachedAsset(previousParts[urlKey])) {
        bp[urlKey] = previousParts[urlKey];
      }
    }
    if (bp.effectSku && bp.effectSku === previousParts.effectSku &&
      Array.isArray(previousParts.effectLayers) && previousParts.effectLayers.every(isCachedEffectLayer)) {
      bp.effectLayers = previousParts.effectLayers;
    }
    if (bp.profileFrameSku && bp.profileFrameSku === previousParts.profileFrameSku &&
      Array.isArray(previousParts.profileFrameLayers) &&
      previousParts.profileFrameLayers.every((layer) => isCachedAsset(layer.src))) {
      bp.profileFrameLayers = previousParts.profileFrameLayers;
    }
    if (Array.isArray(bp.items) && Array.isArray(previousParts.items)) {
      bp.items = bp.items.map((item) => {
        const previousItem = previousParts.items.find((candidate) => candidate.sku === item.sku);
        if (!previousItem) return item;
        const merged = isCachedAsset(previousItem.url)
          ? { ...item, url: previousItem.url }
          : item;
        if (Array.isArray(item.effectLayers) && Array.isArray(previousItem.effectLayers) &&
          item.effectLayers.length === previousItem.effectLayers.length &&
          previousItem.effectLayers.every(isCachedEffectLayer)) {
          merged.effectLayers = item.effectLayers.map((layer, index) => ({
            ...(typeof previousItem.effectLayers[index] === "string" ? {} : previousItem.effectLayers[index]),
            ...layer,
            src: effectLayerSource(previousItem.effectLayers[index]),
          }));
        }
        if (Array.isArray(item.profileFrameLayers) && Array.isArray(previousItem.profileFrameLayers) &&
          item.profileFrameLayers.length === previousItem.profileFrameLayers.length &&
          previousItem.profileFrameLayers.every((layer) => isCachedAsset(layer.src))) {
          merged.profileFrameLayers = previousItem.profileFrameLayers;
        }
        return merged;
      });
    }
  }
  if (Object.keys(bp).length > 0) bundle.bundleParts = bp;
});

const incompleteBundles = bundles.filter((bundle) => {
  const items = bundle.bundleParts?.items;
  return !apiSyncedBundleSkus.has(bundle.sku) ||
    !Array.isArray(items) || items.length < 2 ||
    new Set(items.map((item) => item.sku)).size !== items.length ||
    items.some((item) =>
      !item.sku ||
      !item.name ||
      !item.decorType ||
      (!item.url && !item.effectLayers?.some((layer) => effectLayerSource(layer)))
    );
});
if (incompleteBundles.length > 0) {
  const details = incompleteBundles.map((bundle) => `${bundle.name} (${bundle.sku})`).join(", ");
  throw new Error(`Refusing to overwrite the Discord catalog; bundles are missing complete Discord API item data: ${details}`);
}

fs.writeFileSync("data/discordCatalogCache.json", JSON.stringify(catalog), "utf8");
console.log(`Đã cập nhật ${catalog.length} sản phẩm và ${bundleApiMatches}/${bundles.length} bundle từ Discord API.`);
if (bundleApiFailures > 0) console.warn(`Không lấy được API details cho ${bundleApiFailures} bundle; đã dùng dữ liệu thành phần dự phòng nếu có.`);
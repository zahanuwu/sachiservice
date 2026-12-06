import fs from "node:fs";
import { execSync } from "node:child_process";

const url = "https://" + "itemshop" + ".gg/api/v1/shop/discord";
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

    const layers = [];
    if (Array.isArray(it?.effects)) {
      for (const ef of it.effects) {
        const u = typeof ef === "string" ? ef : (ef?.src || ef?.url || ef?.asset || "");
        if (u && String(u).startsWith("http")) layers.push(String(u).trim());
      }
    }
    if (layers.length === 0) {
      if (card) layers.push(card);
      if (render && render !== card) layers.push(render);
    }

    const subs = Array.isArray(it?.items) ? it.items : (Array.isArray(it?.bundledItems) ? it.bundledItems : []);
    if (subs.length > 0) rawBundleSubs.set(sku, subs);

    const priceUsd = parseUsd(it?.price);
    const opts = getPriceOptions(priceUsd);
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
    });
  }
}

const catalog = [...map.values()];

const normWords = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/\b(bundle|pack|set|combo|avatar|decoration|frame|profile|effect|nameplate|discord|nitro)\b/gi, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((w) => w.length >= 2);

for (const b of catalog) {
  if (b.decorType !== "bundle" && b.decorType !== "bundle-combo") continue;
  const bp = {};
  const subs = rawBundleSubs.get(b.sku) || [];
  for (const sub of subs) {
    const subId = String(sub?.id || sub?.sku_id || sub || "").replace(/\D/g, "");
    const found = subId ? map.get(subId) : null;
    if (found) {
      if (found.decorType === "avatar-frame" && !bp.avatarFrameUrl) bp.avatarFrameUrl = found.animationUrl || found.imageUrl;
      if (found.decorType === "profile-frame" && !bp.profileFrameUrl) bp.profileFrameUrl = found.animationUrl || found.imageUrl;
      if (found.decorType === "nameplate" && !bp.nameplateUrl) bp.nameplateUrl = found.animationUrl || found.imageUrl;
      if (found.decorType === "profile-effect" && !bp.effectUrl) {
        bp.effectUrl = found.animationUrl || found.imageUrl;
        bp.effectLayers = found.effectLayers;
      }
    }
  }

  const sameCat = catalog.filter(
    (c) => c.sku !== b.sku && c.collectionCategory === b.collectionCategory && c.decorType !== "bundle" && c.decorType !== "bundle-combo"
  );
  const bundlesInCat = catalog.filter(
    (c) => c.collectionCategory === b.collectionCategory && (c.decorType === "bundle" || c.decorType === "bundle-combo")
  );
  const bw = normWords(b.name);

  for (const c of sameCat) {
    const cw = normWords(c.name);
    const overlap = bw.filter((w) => cw.includes(w)).length;
    const isMatch = bundlesInCat.length === 1 || overlap >= 1;
    if (!isMatch) continue;
    const u = c.animationUrl || c.imageUrl || "";
    if (!u || u.includes("bundle-fg")) continue;
    if (c.decorType === "avatar-frame" && !bp.avatarFrameUrl) bp.avatarFrameUrl = u;
    if (c.decorType === "profile-frame" && !bp.profileFrameUrl) bp.profileFrameUrl = u;
    if (c.decorType === "nameplate" && !bp.nameplateUrl) bp.nameplateUrl = u;
    if (c.decorType === "profile-effect" && !bp.effectUrl) {
      bp.effectUrl = u;
      bp.effectLayers = c.effectLayers;
    }
  }

  if (Object.keys(bp).length > 0) b.bundleParts = bp;
}

fs.writeFileSync("data/discordCatalogCache.json", JSON.stringify(catalog), "utf8");
console.log("Da cap nhat:", catalog.length, "san pham! Dang tai & luu vinh vien hieu ung dong...");
execSync("node scripts/cache-discord-effects.mjs", { stdio: "inherit" });
console.log("Dang day len GitHub & Vercel...");
try {
  execSync("git add -A && git commit -m \"chore: sync latest discord shop items with animated effects\"", { stdio: "inherit" });
} catch {}
execSync("git push origin main", { stdio: "inherit" });
#!/usr/bin/env node
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import ffmpegPath from "ffmpeg-static";

const catalogPath = path.resolve("data/discordCatalogCache.json");
const effectsDir = path.resolve("public/discord-effects");
const discordApi = "https://discord.com/api/v9";
const cdn = "https://" + "cdn.discordapp" + ".com";
const userAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";
const maxAssetBytes = 40 * 1024 * 1024;
const crcTable = new Uint32Array(256);
let nextDiscordRequestAt = 0;

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForDiscordSlot() {
  const now = Date.now();
  const scheduledAt = Math.max(now, nextDiscordRequestAt);
  nextDiscordRequestAt = scheduledAt + 250;
  if (scheduledAt > now) await delay(scheduledAt - now);
}
for (let n = 0; n < crcTable.length; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  crcTable[n] = c >>> 0;
}

function crc32(buffer, start = 0, end = buffer.length) {
  let crc = 0xffffffff;
  for (let index = start; index < end; index++) {
    crc = crcTable[(crc ^ buffer[index]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function readPng(buffer) {
  if (buffer.length < 8 || buffer.toString("hex", 0, 8) !== "89504e470d0a1a0a") {
    return { type: "not-png" };
  }

  let offset = 8;
  let actl = null;
  let frames = 0;
  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const end = offset + 12 + length;
    if (end > buffer.length) throw new Error("PNG chunk extends past end of file.");
    const tag = buffer.toString("ascii", offset + 4, offset + 8);
    if (tag === "acTL") {
      if (length !== 8) throw new Error("Invalid APNG acTL chunk length.");
      const crcOffset = offset + 8 + length;
      actl = {
        offset,
        length,
        frames: buffer.readUInt32BE(offset + 8),
        plays: buffer.readUInt32BE(offset + 12),
        crc: buffer.readUInt32BE(crcOffset),
        expectedCrc: crc32(buffer, offset + 4, crcOffset),
      };
    } else if (tag === "fcTL") {
      frames++;
    }
    if (tag === "IEND") {
      if (end !== buffer.length) throw new Error("Unexpected data after PNG IEND chunk.");
      break;
    }
    offset = end;
  }

  if (!actl) return { type: "static-png" };
  if (frames < 2 || actl.frames < 2) throw new Error("APNG contains fewer than two animation frames.");
  return { type: "apng", frames, plays: actl.plays, actl };
}

function setInfiniteLoop(buffer) {
  const info = readPng(buffer);
  if (info.type !== "apng") return { buffer, info, changed: false };
  if (info.actl.plays === 0 && info.actl.crc === info.actl.expectedCrc) {
    return { buffer, info, changed: false };
  }
  const output = Buffer.from(buffer);
  const { offset, length } = info.actl;
  output.writeUInt32BE(0, offset + 12);
  output.writeUInt32BE(crc32(output, offset + 4, offset + 8 + length), offset + 8 + length);
  const verified = readPng(output);
  const savedCrc = output.readUInt32BE(offset + 8 + length);
  const expectedCrc = crc32(output, offset + 4, offset + 8 + length);
  if (verified.plays !== 0 || savedCrc !== expectedCrc) {
    throw new Error("Failed to set APNG infinite-loop count or recalculate acTL CRC32.");
  }
  return {
    buffer: output,
    info: verified,
    changed: info.actl.plays !== 0 || info.actl.crc !== info.actl.expectedCrc,
  };
}

function assetKey(url) {
  const parsed = new URL(url);
  const hash = parsed.pathname.match(/\/(?:media\/v1\/collectibles-shop|assets\/content)\/([a-f0-9]{64})(?:\/|$)/i);
  if (hash) return hash[1].toLowerCase();
  const avatar = parsed.pathname.match(/\/avatar-decoration-presets\/(a_[a-f0-9]+)\.png$/i);
  if (avatar) return avatar[1].toLowerCase();
  const sku = parsed.pathname.match(/\/collectibles-shop\/(\d+)(?:\/(\d+))?\/(?:animated|video)$/i);
  if (sku) return sku[2] ? `${sku[1]}_${sku[2]}` : sku[1];
  return crypto.createHash("sha256").update(url).digest("hex");
}

function isCachedLocalAsset(url) {
  return typeof url === "string" &&
    /^\/discord-effects\/[\w.-]+\.png$/i.test(url) &&
    fs.existsSync(path.join(effectsDir, path.basename(url)));
}

function effectLayerSource(layer) {
  return typeof layer === "string" ? layer : layer?.src;
}

function normalizeEffectLayers(layers) {
  if (!Array.isArray(layers)) return [];
  return layers.flatMap((layer) => {
    const src = effectLayerSource(layer);
    if (typeof src !== "string" || !src) return [];
    if (typeof layer === "string") return [{ src }];
    return [{
      ...layer,
      src,
    }];
  });
}

function hasCompleteEffectTiming(layer) {
  return layer && typeof layer === "object" &&
    typeof layer.start === "number" &&
    typeof layer.duration === "number" &&
    typeof layer.loop === "boolean" &&
    typeof layer.loopDelay === "number" &&
    typeof layer.zIndex === "number";
}

async function fetchBytes(url) {
  let lastError;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { "User-Agent": userAgent, "Accept": "image/avif,image/webp,image/apng,image/png,video/webm,*/*" },
        signal: AbortSignal.timeout(60000),
      });
      if (!response.ok) {
        const error = new Error(`HTTP ${response.status} for ${url}`);
        error.status = response.status;
        if (response.status < 500 && response.status !== 429) throw error;
        lastError = error;
      } else {
        const bytes = Buffer.from(await response.arrayBuffer());
        if (bytes.length > maxAssetBytes) throw new Error(`Asset exceeds ${maxAssetBytes} bytes: ${url}`);
        return { bytes, contentType: response.headers.get("content-type") || "" };
      }
    } catch (error) {
      lastError = error;
      if (error.status && error.status < 500 && error.status !== 429) throw error;
      if (String(error.message).startsWith("Asset exceeds")) throw error;
    }
    if (attempt < 2) await delay(500 * (attempt + 1));
  }
  throw lastError;
}

function convertVideoToApng(webmBytes, key) {
  if (!ffmpegPath) throw new Error("ffmpeg-static did not provide an FFmpeg executable.");
  const suffix = `${process.pid}-${crypto.randomBytes(6).toString("hex")}`;
  const inputPath = path.join(os.tmpdir(), `discord-effect-${suffix}.webm`);
  const outputPath = path.join(os.tmpdir(), `discord-effect-${suffix}.png`);
  try {
    fs.writeFileSync(inputPath, webmBytes);
    execFileSync(ffmpegPath, [
      "-hide_banner", "-loglevel", "error", "-y", "-i", inputPath,
      "-an", "-vsync", "0", "-plays", "0", "-f", "apng", outputPath,
    ], { stdio: "pipe" });
    const converted = setInfiniteLoop(fs.readFileSync(outputPath));
    if (converted.info.type !== "apng") throw new Error(`FFmpeg did not produce an animated PNG for ${key}.`);
    return converted.buffer;
  } finally {
    for (const file of [inputPath, outputPath]) {
      if (fs.existsSync(file)) fs.unlinkSync(file);
    }
  }
}

async function cacheSource(url) {
  if (typeof url !== "string" || !/^https:\/\//i.test(url)) return null;
  const key = assetKey(url);
  const pngPath = path.join(effectsDir, `${key}.png`);
  try {
    if (fs.existsSync(pngPath)) {
      const existing = setInfiniteLoop(fs.readFileSync(pngPath));
      if (existing.info.type === "apng") {
        if (existing.changed) fs.writeFileSync(pngPath, existing.buffer);
        const webmPath = path.join(effectsDir, `${key}.webm`);
        return {
          localUrl: `/discord-effects/${key}.png`,
          ...(fs.existsSync(webmPath) ? { videoUrl: `/discord-effects/${key}.webm` } : {}),
        };
      }
    }
    const { bytes, contentType } = await fetchBytes(url);
    if (bytes.subarray(0, 4).toString("hex") === "1a45dfa3" || contentType.includes("video/webm")) {
      const webmPath = path.join(effectsDir, `${key}.webm`);
      fs.writeFileSync(webmPath, bytes);
      const converted = convertVideoToApng(bytes, key);
      fs.writeFileSync(pngPath, converted);
      return { localUrl: `/discord-effects/${key}.png`, videoUrl: `/discord-effects/${key}.webm` };
    }

    const normalized = setInfiniteLoop(bytes);
    if (normalized.info.type !== "apng") return null;
    fs.writeFileSync(pngPath, normalized.buffer);
    return { localUrl: `/discord-effects/${key}.png` };
  } catch (error) {
    console.warn(`Không cache được asset động ${url}: ${error.message}`);
    return null;
  }
}

async function fetchProduct(sku) {
  for (let attempt = 0; attempt < 5; attempt++) {
    await waitForDiscordSlot();
    const response = await fetch(`${discordApi}/collectibles-products/${encodeURIComponent(sku)}?include_bundles=true`, {
      headers: { "User-Agent": userAgent, "Accept": "application/json" },
      signal: AbortSignal.timeout(30000),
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

function itemType(product) {
  return ({
    "avatar-frame": 0,
    "profile-effect": 1,
    nameplate: 2,
    "profile-frame": 3,
  })[product.decorType];
}

function matchingApiItem(details, product) {
  const expectedType = itemType(product);
  return (details.items || []).find((item) =>
    item.type === expectedType && String(item.sku_id || "") === String(product.sku)
  ) || (details.items || []).find((item) => item.type === expectedType);
}

function animationSources(product, item) {
  const explicitAssets = item?.assets || {};
  const sources = [];
  if (product.decorType === "nameplate") {
    sources.push(`${cdn}/media/v1/collectibles-shop/${product.sku}/video`);
  }
  if (Array.isArray(item?.effects)) {
    for (const effect of item.effects) {
      if (effect?.src) sources.push(effect.src);
    }
  }
  if (explicitAssets.animated_image_url) sources.push(explicitAssets.animated_image_url);

  if (product.decorType === "avatar-frame" && item?.asset) {
    sources.push(`${cdn}/avatar-decoration-presets/${item.asset}.png?size=320&passthrough=true`);
  } else if (product.decorType === "nameplate") {
    sources.push(`${cdn}/media/v1/collectibles-shop/${product.sku}/animated`);
  }

  return [...new Set(sources.filter((source) => typeof source === "string" && source.startsWith("https://")))];
}

function videoSources(product, item) {
  const sources = [item?.assets?.video_url, item?.video_url].filter((source) => typeof source === "string");
  if (product.decorType === "nameplate") {
    sources.push(`${cdn}/media/v1/collectibles-shop/${product.sku}/video`);
  }
  return [...new Set(sources)];
}

async function cacheVideoSource(url, convert = false) {
  try {
    const { bytes, contentType } = await fetchBytes(url);
    if (bytes.subarray(0, 4).toString("hex") !== "1a45dfa3" && !contentType.includes("video/webm")) return null;
    const key = assetKey(url);
    fs.writeFileSync(path.join(effectsDir, `${key}.webm`), bytes);
    if (!convert) return { videoUrl: `/discord-effects/${key}.webm` };
    const apng = convertVideoToApng(bytes, key);
    fs.writeFileSync(path.join(effectsDir, `${key}.png`), apng);
    return { localUrl: `/discord-effects/${key}.png`, videoUrl: `/discord-effects/${key}.webm` };
  } catch (error) {
    console.warn(`Không cache được video gốc ${url}: ${error.message}`);
    return null;
  }
}

async function mapLimit(items, limit, callback) {
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next++;
      await callback(items[index], index);
    }
  });
  await Promise.all(workers);
}

function normalizeAllCachedApngs() {
  let inspected = 0;
  let updated = 0;
  for (const name of fs.readdirSync(effectsDir)) {
    if (!name.toLowerCase().endsWith(".png")) continue;
    const file = path.join(effectsDir, name);
    const result = setInfiniteLoop(fs.readFileSync(file));
    inspected++;
    if (result.changed) {
      fs.writeFileSync(file, result.buffer);
      updated++;
    }
  }
  return { inspected, updated };
}

function removeMislabelledPngWebms() {
  let removed = 0;
  for (const name of fs.readdirSync(effectsDir)) {
    if (!name.toLowerCase().endsWith(".webm")) continue;
    const file = path.join(effectsDir, name);
    const header = Buffer.alloc(8);
    const fd = fs.openSync(file, "r");
    try {
      fs.readSync(fd, header, 0, header.length, 0);
    } finally {
      fs.closeSync(fd);
    }
    if (header.toString("hex") === "89504e470d0a1a0a") {
      fs.unlinkSync(file);
      removed++;
    }
  }
  return removed;
}

const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
fs.mkdirSync(effectsDir, { recursive: true });

const animatedProducts = catalog.filter((product) =>
  ["avatar-frame", "profile-effect", "nameplate", "profile-frame"].includes(product.decorType) &&
  /^\d{15,22}$/.test(String(product.sku || ""))
);
const bySku = new Map(catalog.map((product) => [String(product.sku || ""), product]));
let apiFailures = 0;
let videoAssets = 0;
let staticOnly = 0;
const cachedApngPaths = new Set();

await mapLimit(animatedProducts, 8, async (product, index) => {
  const cachedLayers = product.decorType === "profile-effect"
    ? normalizeEffectLayers(product.effectLayers)
    : [];
  if (
    product.decorType !== "profile-frame" &&
    isCachedLocalAsset(product.animationUrl) &&
    (product.decorType !== "profile-effect" || (
      cachedLayers.length > 0 &&
      product.effectLayerCount === cachedLayers.length &&
      cachedLayers.every((layer) => isCachedLocalAsset(layer.src) && hasCompleteEffectTiming(layer))
    ))
  ) {
    cachedApngPaths.add(product.animationUrl);
    for (const layer of cachedLayers) cachedApngPaths.add(layer);
    if (typeof product.videoUrl === "string" && /\.webm$/i.test(product.videoUrl)) videoAssets++;
    return;
  }

  try {
    const details = await fetchProduct(product.sku);
    const item = matchingApiItem(details, product);
    if (!item) {
      staticOnly++;
      return;
    }
    const apiLayers = product.decorType === "profile-effect"
      ? normalizeEffectLayers(item.effects)
      : [];
    const sources = apiLayers.length > 0 ? apiLayers : animationSources(product, item).map((src) => ({ src }));
    const sourceLayerCount = sources.length;
    const cachedLayers = [];
    for (const source of sources) {
      const cached = await cacheSource(source.src);
      if (!cached) continue;
      const cachedLayer = product.decorType === "profile-effect"
        ? { ...source, src: cached.localUrl }
        : cached.localUrl;
      if (product.decorType === "profile-effect" ||
        !cachedLayers.some((layer) => effectLayerSource(layer) === cached.localUrl)) {
        cachedLayers.push(cachedLayer);
      }
      cachedApngPaths.add(cached.localUrl);
      if (cached.videoUrl) {
        product.videoUrl = cached.videoUrl;
        videoAssets++;
      }
      if (product.decorType === "nameplate") break;
    }

    if (cachedLayers.length === 0) {
      for (const source of videoSources(product, item)) {
        const cached = await cacheVideoSource(source, true);
        if (!cached) continue;
        if (cached.localUrl && !cachedLayers.includes(cached.localUrl)) {
          cachedLayers.push(product.decorType === "profile-effect"
            ? { src: cached.localUrl, start: 0, duration: 0, loop: true, loopDelay: 0, zIndex: 100 }
            : cached.localUrl);
          cachedApngPaths.add(cached.localUrl);
        }
        if (cached.videoUrl) videoAssets++;
      }
    }

    if (cachedLayers.length === 0) {
      staticOnly++;
    } else {
      product.animationUrl = effectLayerSource(cachedLayers[0]);
      if (product.decorType === "profile-effect") {
        product.effectLayers = cachedLayers;
        product.effectLayerCount = sourceLayerCount || cachedLayers.length;
      }
    }
  } catch (error) {
    apiFailures++;
    console.warn(`Không lấy được asset Discord cho ${product.name} (${product.sku}): ${error.message}`);
  }

  if ((index + 1) % 100 === 0) {
    console.log(`Đã xử lý ${index + 1}/${animatedProducts.length} sản phẩm Discord.`);
  }
});

for (const bundle of catalog) {
  if (bundle.decorType !== "bundle" && bundle.decorType !== "bundle-combo") continue;
  const parts = bundle.bundleParts;
  if (!parts) continue;
  for (const item of parts.items || []) {
    if (item.decorType === "profile-effect") {
      const cachedEffectLayers = [];
      for (const layer of normalizeEffectLayers(item.effectLayers)) {
        const source = layer.src;
        if (isCachedLocalAsset(source)) {
          cachedEffectLayers.push(layer);
          continue;
        }
        const cached = await cacheSource(source);
        if (cached) {
          cachedEffectLayers.push({ ...layer, src: cached.localUrl });
          cachedApngPaths.add(cached.localUrl);
        }
      }
      if (cachedEffectLayers.length > 0) {
        item.effectLayers = cachedEffectLayers;
        item.url = cachedEffectLayers[0].src;
      }
    } else if (item.decorType === "profile-frame" && item.profileFrameLayers?.length) {
      for (const layer of item.profileFrameLayers) {
        if (!layer.src.startsWith("https://")) continue;
        const cached = await cacheSource(layer.src);
        if (cached) layer.src = cached.localUrl;
      }
      item.url = item.profileFrameLayers.find((layer) => layer.anchor === "center")?.src ||
        item.profileFrameLayers[0].src;
    } else if (typeof item.url === "string" && item.url.startsWith("https://")) {
      const cached = await cacheSource(item.url);
      if (cached) item.url = cached.localUrl;
    }
  }
  for (const layer of parts.profileFrameLayers || []) {
    if (!layer.src.startsWith("https://")) continue;
    const cached = await cacheSource(layer.src);
    if (cached) layer.src = cached.localUrl;
  }
  if (parts.profileFrameLayers?.length) {
    parts.profileFrameUrl = parts.profileFrameLayers.find((layer) => layer.anchor === "center")?.src ||
      parts.profileFrameLayers[0].src;
  }
  for (const urlKey of ["avatarFrameUrl", "nameplateUrl"]) {
    const source = parts[urlKey];
    if (typeof source !== "string" || !source.startsWith("https://")) continue;
    const cached = await cacheSource(source);
    if (cached) parts[urlKey] = cached.localUrl;
  }
  const effectSources = normalizeEffectLayers(
    Array.isArray(parts.effectLayers) && parts.effectLayers.length > 0
      ? parts.effectLayers
      : (parts.effectUrl ? [parts.effectUrl] : []),
  );
  const cachedEffectLayers = [];
  for (const source of effectSources) {
    if (!source.src.startsWith("https://")) {
      if (isCachedLocalAsset(source.src)) cachedEffectLayers.push(source);
      continue;
    }
    const cached = await cacheSource(source.src);
    if (cached) cachedEffectLayers.push({ ...source, src: cached.localUrl });
  }
  if (cachedEffectLayers.length > 0) {
    parts.effectLayers = cachedEffectLayers;
    parts.effectUrl = effectLayerSource(parts.effectLayers[0]);
  }

  const linkedParts = [
    ["avatarFrameSku", "avatarFrameUrl"],
    ["profileFrameSku", "profileFrameUrl"],
    ["nameplateSku", "nameplateUrl"],
  ];
  for (const [skuKey, urlKey] of linkedParts) {
    const component = bySku.get(String(parts[skuKey] || ""));
    if (component?.animationUrl) parts[urlKey] = component.animationUrl;
    else if (component?.imageUrl && !parts[urlKey]) parts[urlKey] = component.imageUrl;
  }
  if (parts.profileFrameLayers?.length) {
    parts.profileFrameUrl = parts.profileFrameLayers.find((layer) => layer.anchor === "center")?.src ||
      parts.profileFrameLayers[0].src;
  }
  const effect = bySku.get(String(parts.effectSku || ""));
  if (effect) {
    parts.effectUrl = effect.animationUrl || effect.imageUrl || parts.effectUrl;
    parts.effectLayers = effect.effectLayers?.length
      ? effect.effectLayers
      : (effect.animationUrl ? [{ src: effect.animationUrl }] : parts.effectLayers);
  }
  for (const item of parts.items || []) {
    const component = bySku.get(String(item.sku || ""));
    if (!component) continue;
    item.url = component.animationUrl || component.imageUrl || item.url;
    if (component.decorType === "profile-frame" && item.profileFrameLayers?.length) {
      item.url = item.profileFrameLayers.find((layer) => layer.anchor === "center")?.src ||
        item.profileFrameLayers[0].src;
    }
    if (component.decorType === "profile-effect" && component.effectLayers?.length) {
      item.effectLayers = component.effectLayers;
      item.url = effectLayerSource(component.effectLayers[0]);
    }
  }
}

const apngLoopResults = normalizeAllCachedApngs();
const badHare = catalog.find((product) => String(product.sku) === "1572014774433353779");
if (!badHare || badHare.effectLayers?.length < 2) {
  throw new Error("Bad Hare Day is missing one or more animated effect layers.");
}
for (const source of badHare.effectLayers) {
  const url = effectLayerSource(source);
  const file = path.join(effectsDir, path.basename(url));
  if (!fs.existsSync(file)) throw new Error(`Bad Hare Day APNG is missing: ${url}`);
  const info = readPng(fs.readFileSync(file));
  if (info.type !== "apng" || info.plays !== 0) {
    throw new Error(`Bad Hare Day asset is not an infinitely looping APNG: ${url}`);
  }
}

const incompleteEffects = catalog.filter((product) =>
  product.decorType === "profile-effect" &&
  (!Number.isInteger(product.effectLayerCount) ||
    product.effectLayers?.length !== product.effectLayerCount ||
    product.effectLayers.some((layer) => {
      const source = effectLayerSource(layer);
      if (!isCachedLocalAsset(source) || !hasCompleteEffectTiming(layer)) return true;
      const info = readPng(fs.readFileSync(path.join(effectsDir, path.basename(source))));
      return info.type !== "apng" || info.plays !== 0;
    }))
);
if (incompleteEffects.length > 0) {
  throw new Error(`Incomplete profile-effect APNG layers: ${incompleteEffects.slice(0, 10).map((product) => `${product.name} (${product.sku})`).join(", ")}`);
}

fs.writeFileSync(catalogPath, JSON.stringify(catalog), "utf8");
const removedWebms = removeMislabelledPngWebms();
console.log(`Đã cache ${cachedApngPaths.size} APNG động; ${videoAssets} video gốc được giữ lại; ${staticOnly} sản phẩm không có nguồn động hợp lệ.`);
console.log(`Đã chuẩn hóa ${apngLoopResults.inspected} PNG (sửa num_plays cho ${apngLoopResults.updated} APNG); xóa ${removedWebms} file .webm thực chất là PNG; lỗi API: ${apiFailures}.`);
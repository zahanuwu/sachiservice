#!/usr/bin/env node
// For a sample of items per decorType, test candidate animation URL schemes,
// download whichever returns 200, and report content type + whether APNG/webm.
import fs from "node:fs";

const catalog = JSON.parse(fs.readFileSync("data/discordCatalogCache.json", "utf8"));
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";

function classify(buf) {
  if (buf.length < 8) return "empty";
  const head = buf.toString("hex", 0, 8);
  if (head.startsWith("1a45dfa3")) return "webm(EBML)";
  if (head.startsWith("89504e470d0a")) {
    // walk chunks for acTL
    let i = 8;
    while (i + 8 <= buf.length) {
      const len = buf.readUInt32BE(i);
      const tag = buf.toString("ascii", i + 4, i + 8);
      if (tag === "acTL") return "APNG(animated png)";
      if (tag === "IEND") break;
      i += 12 + len;
    }
    return "static-png";
  }
  return "other(" + head + ")";
}

async function probe(url) {
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow" });
    if (!r.ok) return { status: r.status, type: r.headers.get("content-type") || "", size: 0 };
    const buf = Buffer.from(await r.arrayBuffer());
    return { status: 200, type: r.headers.get("content-type") || "", size: buf.length, kind: classify(buf) };
  } catch (e) {
    return { status: 0, err: String(e).slice(0, 40) };
  }
}

const types = ["nameplate", "profile-effect", "profile-frame", "avatar-frame"];
for (const t of types) {
  const items = catalog.filter((i) => i.decorType === t).slice(0, 4);
  console.log(`\n===== ${t.toUpperCase()} =====`);
  for (const it of items) {
    const sku = it.sku;
    const url = it.animationUrl || it.imageUrl || "";
    const hashM = url.match(/\/(media\/v1\/collectibles-shop|assets\/content)\/([a-f0-9]{64})/i);
    const hash = hashM ? hashM[2] : null;
    const candidates = [];
    if (sku) candidates.push(["sku/video", `https://cdn.discordapp.com/media/v1/collectibles-shop/${sku}/video?size=256&passthrough=true`]);
    if (sku) candidates.push(["sku/animated", `https://cdn.discordapp.com/media/v1/collectibles-shop/${sku}/animated?size=256&passthrough=true`]);
    if (hash) candidates.push(["hash/video", `https://cdn.discordapp.com/media/v1/collectibles-shop/${hash}/video?size=256&passthrough=true`]);
    if (hash) candidates.push(["hash/animated", `https://cdn.discordapp.com/media/v1/collectibles-shop/${hash}/animated?size=256&passthrough=true`]);
    console.log(`\n  ${it.name} (sku=${sku})`);
    for (const [label, u] of candidates) {
      const r = await probe(u);
      if (r.status === 200) console.log(`    [${label}] 200 ${r.type} ${r.size}b -> ${r.kind}`);
      else if (r.err) console.log(`    [${label}] ERR ${r.err}`);
    }
  }
}

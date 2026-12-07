#!/usr/bin/env node
// Probe which Discord CDN endpoint patterns yield real WebM for each URL scheme
// in the catalog. Usage: node scripts/probe-video-endpoints.mjs [limitPerPattern]
import { execSync } from "node:child_process";

const catalog = JSON.parse((await import("node:fs")).readFileSync("data/discordCatalogCache.json", "utf8"));
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";

function probe(url) {
  try {
    const out = execSync(
      `curl -s -o NUL -w "%{http_code} %{content_type} %{size_download}" --max-time 20 -H "User-Agent: ${UA}" "${url}"`,
      { encoding: "utf8", timeout: 30000 }
    ).trim();
    return out;
  } catch {
    return "TIMEOUT";
  }
}

const patterns = [
  { name: "sku-static", re: /\/collectibles-shop\/(\d{15,22})\/static/i },
  { name: "sku-bare", re: /\/collectibles-shop\/(\d{15,22})(?:\?|$)/i },
  { name: "sku-nested", re: /\/collectibles-shop\/(\d{15,22})\/(\d{15,22})\/static/i },
  { name: "hash-card", re: /\/collectibles-shop\/([a-f0-9]{64})(?:\?|$)/i },
  { name: "preset", re: /\/avatar-decoration-presets\/(a_[a-f0-9]+)\.png/i },
];

// Sample 3 items per pattern
const samples = {};
for (const item of catalog) {
  const url = item.animationUrl || item.imageUrl || "";
  if (!url || url.includes("bundle-fg")) continue;
  for (const p of patterns) {
    const m = url.match(p.re);
    if (m && (samples[p.name] = samples[p.name] || []).length < 3) {
      samples[p.name].push({ item: item.name, type: item.decorType, url, m });
    }
  }
}

const results = [];
for (const [patName, list] of Object.entries(samples)) {
  console.log(`\n===== Pattern: ${patName} (${list.length} samples) =====`);
  for (const s of list) {
    let id = s.m[1];
    const variants = [];
    if (patName === "hash-card") {
      variants.push(`https://cdn.discordapp.com/media/v1/collectibles-shop/${id}/video?size=256&passthrough=true`);
      variants.push(`https://cdn.discordapp.com/media/v1/collectibles-shop/${id}/animated?size=256&passthrough=true`);
    } else if (patName === "sku-static" || patName === "sku-bare") {
      variants.push(`https://cdn.discordapp.com/media/v1/collectibles-shop/${id}/video?size=256&passthrough=true`);
      variants.push(`https://cdn.discordapp.com/media/v1/collectibles-shop/${id}/animated?size=256&passthrough=true`);
      variants.push(`https://cdn.discordapp.com/media/v1/collectibles-shop/${id}/static?size=256&passthrough=true`);
    } else if (patName === "sku-nested") {
      const nested = `https://cdn.discordapp.com/media/v1/collectibles-shop/${s.m[1]}/${s.m[2]}/video?size=256&passthrough=true`;
      const outer = `https://cdn.discordapp.com/media/v1/collectibles-shop/${s.m[2]}/video?size=256&passthrough=true`;
      const animatedNested = `https://cdn.discordapp.com/media/v1/collectibles-shop/${s.m[1]}/${s.m[2]}/animated?size=256&passthrough=true`;
      const animatedOuter = `https://cdn.discordapp.com/media/v1/collectibles-shop/${s.m[2]}/animated?size=256&passthrough=true`;
      variants.push(nested, outer, animatedNested, animatedOuter);
    } else if (patName === "preset") {
      const base = s.url.split("?")[0];
      const animated = base.replace(/\/static(\?|$)/i, "/animated$1").replace(/\.png/i, "");
      const variants2 = [
        base.replace(/\/static/i, "/video?size=256&passthrough=true"),
        base.replace(/\.png(\?.*)?$/i, "/video?size=256&passthrough=true"),
        base.replace(/\/static/i, "/animated?size=256&passthrough=true"),
      ];
      for (const v of variants2) {
        console.log(`  [${s.type}] ${s.item} :: ${v}\n       -> ${probe(v)}`);
      }
      continue;
    }
    for (const v of variants) {
      const r = probe(v);
      console.log(`  [${s.type}] ${s.item} :: ${v}\n       -> ${r}`);
      results.push({ pattern: patName, item: s.item, url: v, result: r });
    }
  }
}

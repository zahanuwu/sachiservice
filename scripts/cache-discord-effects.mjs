import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import ffmpegPath from "ffmpeg-static";

const execFileAsync = promisify(execFile);
const cachePath = "data/discordCatalogCache.json";
const outDir = "public/discord-effects";
fs.mkdirSync(outDir, { recursive: true });

const rawTxt = fs.readFileSync(cachePath, "utf8");
const rawObj = JSON.parse(rawTxt);
const list = Array.isArray(rawObj) ? rawObj : (rawObj.items || []);

// Thu thap tat ca URL hieu ung (animationUrl, effectLayers, bundleParts.effectUrl)
const urlMap = new Map();
const collect = (u) => {
  const s = String(u || "").trim();
  if (!s.startsWith("http")) return;
  const m64 = s.match(/\/([a-f0-9]{64})(?:\?|$)/i);
  if (m64) {
    urlMap.set(m64[1].toLowerCase(), s);
    return;
  }
  const mId = s.match(/collectibles-shop\/(\d+\/\d+\/animated|\d+\/animated)/i);
  if (mId) {
    urlMap.set(mId[1].replace(/\//g, "_"), s);
  }
};

for (const it of list) {
  collect(it?.animationUrl);
  if (Array.isArray(it?.effectLayers)) it.effectLayers.forEach(collect);
  if (it?.parts && typeof it.parts === "object") {
    Object.values(it.parts).forEach(collect);
  }
  if (Array.isArray(it?.bundleParts)) {
    for (const bp of it.bundleParts) {
      collect(bp?.animationUrl);
      if (Array.isArray(bp?.effectLayers)) bp.effectLayers.forEach(collect);
    }
  }
}

const entries = [...urlMap.entries()];
console.log(`Tim thay ${entries.length} link hieu ung that. Bat dau tai & luu vinh vien...`);

let done = 0;
let saved = 0;

async function processEntry([key, url]) {
  const outWebm = path.join(outDir, `${key}.webm`);
  const outPng = path.join(outDir, `${key}.png`);
  if (fs.existsSync(outPng) && fs.statSync(outPng).size > 2000) {
    done++; saved++;
    return;
  }
  const tmpFile = path.join(outDir, `${key}.tmp`);
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Referer": "https://discord.com"
      }
    });
    clearTimeout(timer);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 2000) throw new Error("Too small");
    const hex = buf.subarray(0, 8).toString("hex");
    if (hex.startsWith("3c21") || hex.startsWith("3c68") || hex.startsWith("7b22")) throw new Error("HTML/JSON");

    if (hex === "89504e470d0a1a0a") {
      fs.writeFileSync(outPng, buf);
      fs.writeFileSync(outWebm, buf);
      saved++;
    } else {
      fs.writeFileSync(outWebm, buf);
      await execFileAsync(ffmpegPath, [
        "-y", "-c:v", "libvpx-vp9", "-i", outWebm,
        "-vf", "fps=18,scale=320:-1:flags=lanczos", "-plays", "0", "-f", "apng", outPng
      ]);
      if (fs.existsSync(outPng) && fs.statSync(outPng).size > 2000) saved++;
    }
  } catch {
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  }
  done++;
  if (done % 10 === 0 || done === entries.length) {
    console.log(`Tien do: ${done}/${entries.length} (Da luu vinh vien: ${saved})`);
  }
}

const q = [...entries];
await Promise.all(Array.from({ length: 8 }, async () => {
  while (q.length > 0) await processEntry(q.shift());
}));
console.log(`HOAN TAT LUU VINH VIEN ${saved}/${entries.length} HIEU UNG VAO public/discord-effects/!`);
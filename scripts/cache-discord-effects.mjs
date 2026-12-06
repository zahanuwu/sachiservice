import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import ffmpegPath from "ffmpeg-static";

const cachePath = "data/discordCatalogCache.json";
let raw = fs.readFileSync(cachePath, "utf8");

// 1. Chuyen toan bo link /media/v1/collectibles-shop/<hash>?passthrough=true sang https://discordapp.com<hash>
raw = raw.replace(
  /https?:\/\/cdn\.discordapp\.com\/media\/v1\/collectibles-shop\/([a-f0-9]{64})(?:\?[^"'\s]*)?/gi,
  "https://discordapp.com"
);
fs.writeFileSync(cachePath, raw, "utf8");
console.log("1. Da chuan hoa toan bo link sang https://discordapp.com<hash>!");

// 2. Tai & luu vinh vien toan bo file goc + ban APNG chuan iPhone Safari vao public/discord-effects/
const outDir = "public/discord-effects";
fs.mkdirSync(outDir, { recursive: true });

const hashes = [...new Set([...raw.matchAll(/cdn\.discordapp\.com\/assets\/content\/([a-f0-9]{64})/gi)].map(m => m[1].toLowerCase()))];
console.log(`2. Tim thay ${hashes.length} file hieu ung. Bat dau tai & luu vinh vien...`);

let saved = 0;
for (let i = 0; i < hashes.length; i++) {
  const h = hashes[i];
  const outWebm = path.join(outDir, `${h}.webm`);
  const outPng = path.join(outDir, `${h}.png`);
  if (fs.existsSync(outPng) && fs.statSync(outPng).size > 2000) {
    saved++;
    continue;
  }
  const tmpFile = path.join(outDir, `${h}.tmp`);
  try {
    execFileSync("curl.exe", [
      "-s", "-L", "--fail",
      "-H", "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      "-o", tmpFile,
      `https://discordapp.com{h}`
    ], { stdio: "ignore" });

    if (!fs.existsSync(tmpFile) || fs.statSync(tmpFile).size < 2000) {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
      continue;
    }

    const hex = fs.readFileSync(tmpFile).subarray(0, 8).toString("hex");
    if (hex.startsWith("3c21") || hex.startsWith("3c68") || hex.startsWith("7b22")) {
      fs.unlinkSync(tmpFile);
      continue;
    }

    if (hex === "89504e470d0a1a0a") {
      fs.copyFileSync(tmpFile, outPng);
      fs.renameSync(tmpFile, outWebm);
      saved++;
      continue;
    }

    fs.renameSync(tmpFile, outWebm);
    execFileSync(ffmpegPath, [
      "-y", "-c:v", "libvpx-vp9", "-i", outWebm,
      "-vf", "fps=20,scale=360:-1:flags=lanczos", "-plays", "0", "-f", "apng",
      outPng
    ], { stdio: "ignore" });

    if (fs.existsSync(outPng) && fs.statSync(outPng).size > 2000) {
      saved++;
      if (saved % 10 === 0) console.log(`   Da luu vinh vien ${saved}/${hashes.length} file...`);
    }
  } catch {
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  }
}
console.log(`3. HOAN TAT LUU VINH VIEN ${saved}/${hashes.length} hieu ung vao public/discord-effects/!`);
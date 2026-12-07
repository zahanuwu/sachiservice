#!/usr/bin/env node
// Inspect PNG/APNG chunk structure of files in public/discord-effects/
import fs from "node:fs";
import path from "node:path";

const dir = "public/discord-effects";
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".png"));

function inspect(b) {
  if (b.length < 8 || b.toString("hex", 0, 8) !== "89504e470d0a1a0a") return { type: "not-png" };
  let i = 8;
  let hasActl = false;
  let frames = 0;
  let numPlays = null;
  let iend = false;
  while (i + 8 <= b.length) {
    const len = b.readUInt32BE(i);
    const tag = b.toString("ascii", i + 4, i + 8);
    if (!/^[A-Za-z]{4}$/.test(tag)) return { type: "corrupt", tag };
    if (tag === "acTL") {
      hasActl = true;
      numPlays = b.readUInt32BE(i + 8 + 4); // acTL data: num_frames(4), num_plays(4), ...
    }
    if (tag === "fcTL") frames++;
    if (tag === "IEND") { iend = true; break; }
    i += 12 + len;
    if (!Number.isFinite(len) || i > b.length + 8) return { type: "corrupt", tag };
  }
  if (hasActl) return { type: "apng", frames, numPlays, iend };
  return { type: "static-png", iend };
}

const counts = {};
const samples = { apng: [], static: [], corrupt: [] };
for (const f of files) {
  const b = fs.readFileSync(path.join(dir, f));
  const r = inspect(b);
  counts[r.type] = (counts[r.type] || 0) + 1;
  const key = r.type === "apng" ? "apng" : r.type === "static-png" ? "static" : "corrupt";
  if (samples[key].length < 15) samples[key].push(`${f} (${b.length}b)${r.type === "apng" ? ` frames=${r.frames} num_plays=${r.numPlays}` : ""}`);
}
console.log("=== PNG type counts ===", JSON.stringify(counts));
for (const k of Object.keys(samples)) {
  if (samples[k].length) {
    console.log(`\n=== ${k} samples ===`);
    samples[k].forEach((s) => console.log("  " + s));
  }
}

// Also check .webm files signature
const webms = fs.readdirSync(dir).filter((f) => f.endsWith(".webm"));
const webmSigs = {};
for (const f of webms) {
  const b = fs.readFileSync(path.join(dir, f));
  const sig = b.toString("hex", 0, 12);
  webmSigs[sig] = (webmSigs[sig] || 0) + 1;
}
console.log("\n=== .webm file signature distribution ===");
for (const [sig, n] of Object.entries(webmSigs)) console.log(`  ${n}x  ${sig} ${sig.startsWith("52494646") ? "(real WebM/RIFF)" : sig.startsWith("89504e47") ? "(actually a PNG!)" : "(unknown)"}`);
console.log("total .webm:", webms.length, "| total .png:", files.length);

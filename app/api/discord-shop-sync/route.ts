import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface SyncedDecorItem {
  sku: string;
  name: string;
  decorType: "avatar-decoration" | "profile-effect" | "nameplate" | "bundle" | "profile-frame";
  imageUrl: string;
  animationUrl?: string;
  effectLayers?: string[];
  priceVnd: number;
  originalPriceVnd: number;
  tag: string;
  summary: string;
}

function mapPriceVnd(priceUsd: number, isBundle: boolean): [number, number] {
  if (isBundle) {
    if (priceUsd <= 10.99) return;
    if (priceUsd <= 13.99) return;
    if (priceUsd <= 16.99) return;
    if (priceUsd <= 19.99) return;
    return;
  }
  if (priceUsd <= 4.99) return;
  if (priceUsd <= 5.99) return;
  if (priceUsd <= 6.99) return;
  if (priceUsd <= 7.99) return;
  if (priceUsd <= 8.49) return;
  if (priceUsd <= 8.99) return;
  if (priceUsd <= 9.99) return;
  if (priceUsd <= 10.99) return;
  if (priceUsd <= 11.99) return;
  if (priceUsd <= 13.99) return;
  if (priceUsd <= 15.99) return;
  if (priceUsd <= 17.99) return;
  return;
}

function resolveDecorType(typeNum: number, name: string, items: any[]): SyncedDecorItem["decorType"] {
  const lower = name.toLowerCase();
  if (typeNum === 1000 || items.length > 1 || lower.includes("bundle")) return "bundle";
  if (typeNum === 2) return "nameplate";
  if (typeNum === 1) return "profile-effect";
  if (typeNum === 3 || lower.includes("profile frame")) return "profile-frame";
  return "avatar-decoration";
}

function buildAssetUrl(asset: string, decorType: SyncedDecorItem["decorType"]): { staticUrl: string; animUrl: string } {
  if (!asset) return { staticUrl: "", animUrl: "" };
  if (asset.startsWith("http")) {
    return { staticUrl: asset, animUrl: asset };
  }
  const clean = asset.replace(/^\/+/, "");
  if (decorType === "nameplate") {
    const base = clean.endsWith("/") ? clean : `${clean}/`;
    return {
      staticUrl: `https://discordapp.com{base}static.png`,
      animUrl: `https://discordapp.com{base}asset.webm`,
    };
  }
  if (decorType === "avatar-decoration") {
    const url = `https://discordapp.com{clean}.png?size=240&passthrough=true`;
    return { staticUrl: url, animUrl: url };
  }
  const url = `https://discordapp.com{clean}`;
  return { staticUrl: url, animUrl: url };
}

function parseCategories(raw: any): SyncedDecorItem[] {
  const cats = Array.isArray(raw) ? raw : (raw?.categories || raw?.data || []);
  if (!Array.isArray(cats)) return [];

  const result: SyncedDecorItem[] = [];
  const seen = new Set<string>();

  for (const cat of cats) {
    const catName = String(cat?.name || "Discord Collectibles").trim();
    const products = Array.isArray(cat?.products) ? cat.products : [];

    for (const prod of products) {
      const skuId = String(prod?.sku_id || prod?.id || "").trim();
      const name = String(prod?.name || "").trim();
      if (!skuId || !name || seen.has(skuId)) continue;

      const items = Array.isArray(prod?.items) ? prod.items : [];
      const firstItem = items[0] || {};
      const typeNum = Number(prod?.type ?? firstItem?.type ?? 0);
      const decorType = resolveDecorType(typeNum, name, items);

      let staticUrl = "";
      let animUrl = "";
      const effectLayers: string[] = [];

      for (const it of items) {
        if (Array.isArray(it?.effects)) {
          for (const ef of it.effects) {
            if (ef?.src) effectLayers.push(String(ef.src));
          }
        }
        const asset = String(it?.asset || it?.src || "");
        if (asset && !staticUrl) {
          const itType = resolveDecorType(Number(it?.type ?? typeNum), name, [it]);
          const built = buildAssetUrl(asset, itType);
          staticUrl = built.staticUrl;
          animUrl = built.animUrl;
        }
      }

      if (!staticUrl) {
        const fallbackAsset = String(prod?.asset || prod?.banner || prod?.logo || "");
        const built = buildAssetUrl(fallbackAsset, decorType);
        staticUrl = built.staticUrl;
        animUrl = built.animUrl;
      }

      if (effectLayers.length > 0 && !animUrl) {
        animUrl = effectLayers[0];
        if (!staticUrl) staticUrl = effectLayers[0];
      }

      if (!staticUrl && !animUrl) continue;
      seen.add(skuId);

      const rawPrice = Number(prod?.prices?.[0]?.countryPrices?.prices?.[0]?.amount ?? prod?.price ?? 799);
      const priceUsd = rawPrice > 100 ? rawPrice / 100 : rawPrice;
      const [priceVnd, originalPriceVnd] = mapPriceVnd(priceUsd, decorType === "bundle");

      const typeLabel =
        decorType === "bundle"
          ? "Bundle Combo"
          : decorType === "profile-effect"
            ? "Profile Effect"
            : decorType === "nameplate"
              ? "Nameplate"
              : decorType === "profile-frame"
                ? "Profile Frame"
                : "Avatar Decoration";

      result.push({
        sku: `discord-shop-${skuId}`,
        name,
        decorType,
        imageUrl: staticUrl || animUrl,
        animationUrl: animUrl || staticUrl,
        effectLayers: effectLayers.length > 0 ? effectLayers : undefined,
        priceVnd,
        originalPriceVnd,
        tag: `${typeLabel} • ${catName}`,
        summary: String(prod?.summary || `${typeLabel} chính hãng từ bộ sưu tập ${catName} trên Discord Shop.`).trim(),
      });
    }
  }

  return result;
}

export async function GET() {
  const sources = [
    "https://jsdelivr.net",
    "https://githubusercontent.com",
  ];

  for (const url of sources) {
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) continue;
      const data = await res.json();
      const items = parseCategories(data);
      if (items.length > 0) {
        return NextResponse.json({
          ok: true,
          count: items.length,
          items,
        });
      }
    } catch {
      // Thử nguồn dự phòng kế tiếp
    }
  }

  return NextResponse.json(
    { ok: false, error: "Không thể tải danh mục Discord Shop lúc này." },
    { status: 502 }
  );
}

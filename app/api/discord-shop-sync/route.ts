import type { CatalogProduct } from "@/data/sachiData";
import catalogData from "@/data/discordCatalogCache.json";

export async function GET() {
  const items = Array.isArray(catalogData) ? (catalogData as CatalogProduct[]) : [];
  if (items.length === 0) {
    return Response.json(
      { items: [], count: 0, error: "Danh mục Discord Shop trống." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
  return Response.json(
    {
      items,
      count: items.length,
      source: "discord",
      warning: null,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
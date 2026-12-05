import { NextResponse } from "next/server";
import { readSharedSettings } from "@/lib/site-settings";

function fallback(request: Request) {
  return NextResponse.redirect(new URL("/apple-icon", request.url));
}

export async function GET(request: Request) {
  const settings = await readSharedSettings<{ pwaIconUrl?: string }>();
  const source = settings?.pwaIconUrl?.trim();
  if (!source) return fallback(request);
  if (/^https?:\/\//i.test(source)) return NextResponse.redirect(source);
  const match = source.match(/^data:(image\/[\w.+-]+);base64,(.+)$/);
  if (!match) return fallback(request);
  return new NextResponse(Buffer.from(match[2], "base64"), { headers: { "Content-Type": match[1], "Cache-Control": "no-store, max-age=0" } });
}

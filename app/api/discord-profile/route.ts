import { NextResponse } from "next/server";
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = (searchParams.get("id") || "").trim();
  if (!/^\d{17,20}$/.test(id)) {
    return NextResponse.json({ error: "Discord ID cần 17-20 chữ số!" }, { status: 400 });
  }
  try {
    const r = await fetch(`https://discordlookup.mesalytic.moe/v1/user/${encodeURIComponent(id)}`, { cache: "no-store" });
    if (r.ok) {
      const json = await r.json();
      const u = json.data || json;
      if (u && (u.username || u.global_name)) {
        return NextResponse.json({
          id: u.id || id,
          username: u.username || "discord.user",
          globalName: u.global_name || u.username,
          avatarUrl: u.avatarURL || u.avatar?.link || `https://cdn.discordapp.com/embed/avatars/${Number(BigInt(id) >> BigInt(22)) % 6}.png`,
          bannerUrl: u.bannerURL || u.banner?.link || "",
        });
      }
    }
  } catch {}
  return NextResponse.json({ error: "Không lấy được công khai ID này — hãy bấm Đăng ký / Đăng nhập Discord ở trên!" }, { status: 404 });
}

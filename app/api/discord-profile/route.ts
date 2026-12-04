import { NextResponse } from "next/server";
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = (searchParams.get("id") || "").trim();
  if (!/^\d{17,20}$/.test(id)) {
    return NextResponse.json({ error: "Discord ID không hợp lệ (cần 17-20 chữ số)" }, { status: 400 });
  }
  try {
    const res = await fetch(`https://mesalytic.moe{id}`, { next: { revalidate: 300 } });
    if (!res.ok) throw new Error("lookup failed");
    const data = await res.json();
    return NextResponse.json({
      id: data.id || id,
      username: data.username || "discord.user",
      globalName: data.global_name || data.username || "Discord Member",
      avatarUrl: data.avatar?.link || "",
      bannerUrl: data.banner?.link || "",
      accentColor: data.accent_color || "#eab8c8",
    });
  } catch {
    const idx = Number(BigInt(id) >> BigInt(22)) % 6;
    return NextResponse.json({
      id,
      username: "user_" + id.slice(-4),
      globalName: "Discord User #" + id.slice(-4),
      avatarUrl: `https://discordapp.com{idx}.png`,
      bannerUrl: "",
      accentColor: "#eab8c8",
    });
  }
}
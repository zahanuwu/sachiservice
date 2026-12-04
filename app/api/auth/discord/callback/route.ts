import { NextResponse } from "next/server";
export async function GET(req: Request) {
  const { origin, searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state") || "/preview";
  const clientId = process.env.DISCORD_CLIENT_ID || "";
  const clientSecret = process.env.DISCORD_CLIENT_SECRET || "";
  if (!code || !clientId || !clientSecret) {
    return NextResponse.redirect(`${origin}/preview?oauth_err=auth_failed`);
  }
  try {
    const tokenRes = await fetch("https://discord.com", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "authorization_code",
        code,
        redirect_uri: `${origin}/api/auth/discord/callback`,
      }),
    });
    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) throw new Error("no token");
    const userRes = await fetch("https://discord.com", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const u = await userRes.json();
    const avExt = u.avatar?.startsWith("a_") ? "gif" : "png";
    const bnExt = u.banner?.startsWith("a_") ? "gif" : "png";
    const profile = {
      id: u.id,
      username: u.username,
      globalName: u.global_name || u.username,
      avatarUrl: u.avatar ? `https://discordapp.com{u.id}/${u.avatar}.${avExt}?size=256` : `https://discordapp.com`,
      bannerUrl: u.banner ? `https://discordapp.com{u.id}/${u.banner}.${bnExt}?size=600` : "",
    };
    const sep = state.includes("?") ? "&" : "?";
    const res = NextResponse.redirect(`${origin}${state}`); res.cookies.set("sachi_discord_oauth", JSON.stringify(profile), { path: "/", maxAge: 300, sameSite: "lax" }); return res;
  } catch {
    return NextResponse.redirect(`${origin}/preview?oauth_err=callback_error`);
  }
}


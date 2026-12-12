import { NextResponse } from "next/server";
export async function GET(req: Request) {
  const { origin, searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const requestedState = searchParams.get("state") || "/account";
  const state = requestedState.startsWith("/") && !requestedState.startsWith("//") ? requestedState : "/account";
  const clientId = process.env.DISCORD_CLIENT_ID || "";
  const clientSecret = process.env.DISCORD_CLIENT_SECRET || "";
  if (!code || !clientId || !clientSecret) {
    return NextResponse.redirect(`${origin}/preview?oauth_err=auth_failed`);
  }
  try {
    const tokenRes = await fetch("https://discord.com/api/oauth2/token", {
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
    const userRes = await fetch("https://discord.com/api/users/@me", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
      cache: "no-store",
    });
    const u = await userRes.json();
    const assetVersion = Date.now().toString(36);
    const avExt = u.avatar?.startsWith("a_") ? "gif" : "png";
    const bnExt = u.banner?.startsWith("a_") ? "gif" : "png";
    const profile = {
      id: u.id,
      username: u.username,
      global_name: typeof u.global_name === "string" ? u.global_name : "",
      displayName: typeof u.global_name === "string" && u.global_name ? u.global_name : u.username,
      globalName: typeof u.global_name === "string" && u.global_name ? u.global_name : u.username,
      avatarUrl: u.avatar ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.${avExt}?size=256&v=${assetVersion}` : `https://cdn.discordapp.com/embed/avatars/${Number(BigInt(u.id) >> BigInt(22)) % 6}.png?v=${assetVersion}`,
      bannerUrl: u.banner ? `https://cdn.discordapp.com/banners/${u.id}/${u.banner}.${bnExt}?size=600&v=${assetVersion}` : "",
    };
    const target = new URL(state, origin);
    target.searchParams.set("linked_profile", JSON.stringify(profile));
    const res = NextResponse.redirect(target);
    res.cookies.set("sachi_discord_oauth", JSON.stringify(profile), { path: "/", maxAge: 300, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
    return res;
  } catch {
    return NextResponse.redirect(`${origin}/preview?oauth_err=callback_error`);
  }
}


import { NextResponse } from "next/server";
export async function GET(req: Request) {
  const { origin, searchParams } = new URL(req.url);
  const clientId = process.env.DISCORD_CLIENT_ID;
  if (!clientId) {
    return NextResponse.redirect(`${origin}/account?oauth_err=missing_discord_env`);
  }
  const requestedReturnTo = searchParams.get("returnTo") || "/account";
  const returnTo = requestedReturnTo.startsWith("/") && !requestedReturnTo.startsWith("//") ? requestedReturnTo : "/account";
  const redirectUri = `${origin}/api/auth/discord/callback`;
  const authUrl = `https://discord.com/oauth2/authorize?client_id=${encodeURIComponent(clientId)}&response_type=code&redirect_uri=${encodeURIComponent(redirectUri)}&scope=identify&state=${encodeURIComponent(returnTo)}`;
  return NextResponse.redirect(authUrl);
}






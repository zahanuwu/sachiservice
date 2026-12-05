import { NextResponse } from "next/server";

type DiscordProfile = {
  id: string;
  username: string;
  globalName: string;
  avatarUrl: string;
  bannerUrl: string;
  bannerColor: string;
  avatarDecorationUrl: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function nestedRecord(value: unknown, key: string) {
  return isRecord(value) && isRecord(value[key]) ? value[key] : {};
}

function discordCdnUrl(kind: "avatars" | "banners", id: string, hash: unknown) {
  if (typeof hash !== "string" || !hash) return "";
  const extension = hash.startsWith("a_") ? "gif" : "png";
  return `https://cdn.discordapp.com/${kind}/${id}/${hash}.${extension}?size=512`;
}

function decorationUrl(asset: unknown) {
  if (typeof asset !== "string" || !asset) return "";
  if (/^https?:\/\//i.test(asset)) return asset;
  return `https://cdn.discordapp.com/avatar-decoration-presets/${asset}.png?size=512`;
}

function normalizeProfile(value: unknown, id: string): DiscordProfile | null {
  if (!isRecord(value)) return null;
  const data = isRecord(value.data) ? value.data : value;
  const user = isRecord(data.discord_user) ? data.discord_user : data;
  const avatar = nestedRecord(user, "avatar");
  const banner = nestedRecord(user, "banner");
  const decoration = nestedRecord(user, "avatar_decoration");
  const decorationData = nestedRecord(user, "avatar_decoration_data");
  const username = typeof user.username === "string" ? user.username : "";
  if (!username) return null;

  const globalName =
    (typeof user.global_name === "string" && user.global_name) ||
    (typeof user.globalName === "string" && user.globalName) ||
    username;
  const avatarUrl =
    (typeof avatar.link === "string" && avatar.link) ||
    (typeof user.avatarURL === "string" && user.avatarURL) ||
    discordCdnUrl("avatars", id, user.avatar) ||
    `https://cdn.discordapp.com/embed/avatars/${Number(BigInt(id) >> BigInt(22)) % 6}.png`;
  const bannerUrl =
    (typeof banner.link === "string" && banner.link) ||
    (typeof user.bannerURL === "string" && user.bannerURL) ||
    discordCdnUrl("banners", id, user.banner);
  const bannerColor =
    (typeof user.banner_color === "string" && user.banner_color) ||
    (typeof user.bannerColor === "string" && user.bannerColor) ||
    "";
  const avatarDecorationUrl =
    decorationUrl(decoration.asset) ||
    decorationUrl(decorationData.asset) ||
    "";

  return { id, username, globalName, avatarUrl, bannerUrl, bannerColor, avatarDecorationUrl };
}

async function fetchProfile(url: string, init?: RequestInit): Promise<unknown | null> {
  const response = await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(7000) });
  if (!response.ok) return null;
  return response.json();
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = (searchParams.get("id") || "").trim();
  if (!/^\d{17,20}$/.test(id)) {
    return NextResponse.json({ error: "Discord UID cần 17–20 chữ số." }, { status: 400 });
  }

  const sources: Array<() => Promise<unknown | null>> = [];
  if (process.env.DISCORD_BOT_TOKEN) {
    sources.push(() =>
      fetchProfile(`https://discord.com/api/v10/users/${encodeURIComponent(id)}`, {
        headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` },
      }),
    );
  }
  sources.push(
    () => fetchProfile(`https://discordlookup.mesalytic.moe/v1/user/${encodeURIComponent(id)}`),
    () => fetchProfile(`https://japi.rest/discord/v1/user/${encodeURIComponent(id)}`),
    () => fetchProfile(`https://api.lanyard.rest/v1/users/${encodeURIComponent(id)}`),
  );

  for (const source of sources) {
    try {
      const payload = await source();
      const profile = normalizeProfile(payload, id);
      if (profile) return NextResponse.json(profile, { headers: { "Cache-Control": "no-store" } });
    } catch (error) {
      console.warn("Không thể tra cứu Discord profile từ một nguồn:", error);
    }
  }

  return NextResponse.json(
    { error: "Không tìm thấy hồ sơ Discord từ các nguồn tra cứu hiện có." },
    { status: 404 },
  );
}

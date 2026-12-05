import { NextResponse } from "next/server";

type DiscordBadge = { id: string; description: string; iconUrl: string };
type DiscordConnection = { type: string; name: string; verified: boolean };
type DiscordProfile = {
  id: string;
  username: string;
  globalName: string;
  avatarUrl: string;
  bannerUrl: string;
  bannerColor: string;
  accentColor: string;
  avatarDecorationUrl: string;
  bio: string;
  clanTag: string;
  clanBadgeUrl: string;
  badges: DiscordBadge[];
  connections: DiscordConnection[];
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}
function nestedRecord(v: unknown, key: string) {
  return isRecord(v) && isRecord(v[key]) ? v[key] : {};
}
function discordCdnUrl(kind: "avatars" | "banners", id: string, hash: unknown) {
  if (typeof hash !== "string" || !hash) return "";
  const ext = hash.startsWith("a_") ? "gif" : "png";
  return `https://discordapp.com{kind}/${id}/${hash}.${ext}?size=512`;
}
function decorationUrl(asset: unknown) {
  if (typeof asset !== "string" || !asset) return "";
  if (/^https?:\/\//i.test(asset)) return asset.replace(/passthrough=false/gi, "passthrough=true");
  return `https://discordapp.com{asset}.png?size=512&passthrough=true`;
}

const FLAG_BADGES = [
  { flag: 1 << 0, id: "staff", description: "Discord Staff", icon: "5e74e9b61934fc1f67c65515d1f7e60d" },
  { flag: 1 << 1, id: "partner", description: "Partnered Server Owner", icon: "3f9748e53446a137a052f3454e2de41e" },
  { flag: 1 << 2, id: "hypesquad", description: "HypeSquad Events", icon: "bf01d1073931f921909045f3a39fd264" },
  { flag: 1 << 6, id: "bravery", description: "HypeSquad Bravery", icon: "8a88d63823d8a71cd5e390baa45efa02" },
  { flag: 1 << 7, id: "brilliance", description: "HypeSquad Brilliance", icon: "011940fd013da3f7fb926e4a1cd2e618" },
  { flag: 1 << 8, id: "balance", description: "HypeSquad Balance", icon: "3aa41de486fa12454c3761e8e223442e" },
  { flag: 1 << 9, id: "early_supporter", description: "Early Supporter", icon: "7060786766c9c840eb3019e725d2b358" },
  { flag: 1 << 17, id: "verified_dev", description: "Early Verified Bot Developer", icon: "6df5892e0f35b051f8b61eace34f4967" },
  { flag: 1 << 22, id: "active_dev", description: "Active Developer", icon: "6bdc42827a38498929a4920da12695d9" },
];

function parseBadges(rawBadges: unknown, publicFlags: number): DiscordBadge[] {
  const list: DiscordBadge[] = [];
  if (Array.isArray(rawBadges)) {
    for (const item of rawBadges) {
      if (isRecord(item)) {
        const id = String(item.id || item.name || "badge");
        const description = String(item.description || item.id || "Discord Badge");
        const iconHash = typeof item.icon === "string" ? item.icon : "";
        const iconUrl = iconHash.startsWith("http")
          ? iconHash
          : iconHash
          ? `https://discordapp.com{iconHash}.png`
          : "";
        if (iconUrl) list.push({ id, description, iconUrl });
      }
    }
  }
  if (list.length === 0 && publicFlags > 0) {
    for (const b of FLAG_BADGES) {
      if ((publicFlags & b.flag) === b.flag) {
        list.push({ id: b.id, description: b.description, iconUrl: `https://discordapp.com{b.icon}.png` });
      }
    }
  }
  return list;
}

function parseConnections(raw: unknown): DiscordConnection[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => isRecord(item) && typeof item.name === "string" && Boolean(item.name))
    .map((item) => ({ type: String(item.type || "link"), name: String(item.name), verified: item.verified !== false }));
}

function normalizeProfile(value: unknown, id: string): DiscordProfile | null {
  if (!isRecord(value)) return null;
  const data = isRecord(value.data) ? value.data : value;
  const user = isRecord(data.discord_user) ? data.discord_user : data;
  const userProfile = nestedRecord(data, "user_profile");
  const avatar = nestedRecord(user, "avatar");
  const banner = nestedRecord(user, "banner");
  const decoration = nestedRecord(user, "avatar_decoration");
  const decorationData = nestedRecord(user, "avatar_decoration_data");
  const clan = isRecord(user.clan) ? user.clan : nestedRecord(user, "primary_guild");
  const username = typeof user.username === "string" ? user.username : "";
  if (!username) return null;

  const globalName = (typeof user.global_name === "string" && user.global_name) || (typeof user.globalName === "string" && user.globalName) || username;
  const avatarUrl =
    (typeof avatar.link === "string" && avatar.link) ||
    (typeof user.avatarURL === "string" && user.avatarURL) ||
    discordCdnUrl("avatars", id, user.avatar) ||
    `https://discordapp.com{Number(BigInt(id) >> BigInt(22)) % 6}.png`;
  const bannerUrl =
    (typeof banner.link === "string" && banner.link) ||
    (typeof user.bannerURL === "string" && user.bannerURL) ||
    discordCdnUrl("banners", id, user.banner);
  const bannerColor =
    (typeof user.banner_color === "string" && user.banner_color) ||
    (typeof user.bannerColor === "string" && user.bannerColor) ||
    (typeof banner.color === "string" && banner.color) ||
    "";
  const accentColor = typeof user.accent_color === "number" ? `#${user.accent_color.toString(16).padStart(6, "0")}` : bannerColor;
  const avatarDecorationUrl = decorationUrl(decoration.asset) || decorationUrl(decorationData.asset) || "";
  const bio = (typeof userProfile.bio === "string" && userProfile.bio) || (typeof user.bio === "string" && user.bio) || (typeof data.bio === "string" && data.bio) || "";
  const clanTag = typeof clan.tag === "string" ? clan.tag : "";
  const clanGuildId = String(clan.identity_guild_id || clan.guild_id || "");
  const clanBadgeHash = typeof clan.badge === "string" ? clan.badge : "";
  const clanBadgeUrl = clanGuildId && clanBadgeHash ? `https://discordapp.com{clanGuildId}/${clanBadgeHash}.png?size=64` : "";
  const publicFlags = Number(user.public_flags ?? user.flags ?? 0);
  const badges = parseBadges(data.badges ?? user.badges, publicFlags);
  const connections = parseConnections(data.connected_accounts ?? user.connected_accounts ?? data.connections);

  return { id, username, globalName, avatarUrl, bannerUrl, bannerColor, accentColor, avatarDecorationUrl, bio, clanTag, clanBadgeUrl, badges, connections };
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
    sources.push(() => fetchProfile(`https://discord.com{encodeURIComponent(id)}`, { headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` } }));
  }
  sources.push(
    () => fetchProfile(`https://mesalytic.moe{encodeURIComponent(id)}`),
    () => fetchProfile(`https://japi.rest{encodeURIComponent(id)}`),
    () => fetchProfile(`https://lanyard.rest{encodeURIComponent(id)}`),
  );
  let best: DiscordProfile | null = null;
  for (const source of sources) {
    try {
      const payload = await source();
      const profile = normalizeProfile(payload, id);
      if (profile) {
        if (!best) best = profile;
        else {
          best = {
            ...(typeof best === 'object' && best !== null ? best : {}),
            bannerUrl: best.bannerUrl || profile.bannerUrl,
            bannerColor: best.bannerColor || profile.bannerColor,
            bio: best.bio || profile.bio,
            clanTag: best.clanTag || profile.clanTag,
            clanBadgeUrl: best.clanBadgeUrl || profile.clanBadgeUrl,
            badges: best.badges.length > 0 ? best.badges : profile.badges,
            connections: best.connections.length > 0 ? best.connections : profile.connections,
            avatarDecorationUrl: best.avatarDecorationUrl || profile.avatarDecorationUrl,
          };
        }
        if (best.bio && best.badges.length > 0) break;
      }
    } catch {}
  }
  if (best) return NextResponse.json(best, { headers: { "Cache-Control": "no-store" } });
  return NextResponse.json({ error: "Không tìm thấy hồ sơ Discord." }, { status: 404 });
}

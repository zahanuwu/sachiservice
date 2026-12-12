import { NextResponse } from "next/server";

type DiscordBadge = { id: string; description: string; iconUrl: string };
type DiscordConnection = { type: string; name: string; verified: boolean };
type DiscordProfile = {
  id: string;
  username: string;
  global_name: string;
  displayName: string;
  globalName: string;
  avatarUrl: string;
  bannerUrl: string;
  bannerColor: string;
  accentColor: string;
  avatarDecorationUrl: string;
  pronouns: string;
  bio: string;
  customStatus: string;
  clanTag: string;
  clanBadgeUrl: string;
  badges: DiscordBadge[];
  connections: DiscordConnection[];
};

const noStoreHeaders = { "Cache-Control": "no-store" };

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}
function nestedRecord(v: unknown, key: string) {
  return isRecord(v) && isRecord(v[key]) ? v[key] : {};
}
function discordCdnUrl(kind: "avatars" | "banners", id: string, hash: unknown) {
  if (typeof hash !== "string" || !hash) return "";
  const ext = hash.startsWith("a_") ? "gif" : "png";
  return `https://cdn.discordapp.com/${kind}/${id}/${hash}.${ext}?size=512`;
}
function withCacheVersion(url: string, version: string) {
  if (!url) return "";
  return `${url}${url.includes("?") ? "&" : "?"}v=${encodeURIComponent(version)}`;
}
function decorationUrl(asset: unknown) {
  if (typeof asset !== "string" || !asset) return "";
  if (/^https?:\/\//i.test(asset)) return asset.replace(/passthrough=false/gi, "passthrough=true");
  return `https://cdn.discordapp.com/avatar-decoration-presets/${asset}.png?size=512&passthrough=true`;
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
          ? `https://cdn.discordapp.com/badge-icons/${iconHash}.png`
          : "";
        if (iconUrl) list.push({ id, description, iconUrl });
      }
    }
  }
  if (list.length === 0 && publicFlags > 0) {
    for (const b of FLAG_BADGES) {
      if ((publicFlags & b.flag) === b.flag) {
        list.push({ id: b.id, description: b.description, iconUrl: `https://cdn.discordapp.com/badge-icons/${b.icon}.png` });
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
  const assetVersion = Date.now().toString(36);

  const globalName = [
    user.global_name,
    user.display_name,
    user.globalName,
    user.displayName,
    userProfile.global_name,
    userProfile.display_name,
    userProfile.globalName,
    userProfile.displayName,
    data.global_name,
    data.display_name,
    data.globalName,
    data.displayName,
  ].find(
    (name): name is string =>
      typeof name === "string" &&
      Boolean(name.trim()) &&
      name.trim() !== username,
  )?.trim() || "";
  const displayName = globalName || username;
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
    (typeof banner.color === "string" && banner.color) ||
    "";
  const accentColor = typeof user.accent_color === "number" ? `#${user.accent_color.toString(16).padStart(6, "0")}` : bannerColor;
  const avatarDecorationUrl = decorationUrl(decoration.asset) || decorationUrl(decorationData.asset) || "";
  const bio = (typeof userProfile.bio === "string" && userProfile.bio) || (typeof user.bio === "string" && user.bio) || (typeof data.bio === "string" && data.bio) || "";
  const pronouns = [
    userProfile.pronouns,
    user.pronouns,
    data.pronouns,
  ].find((value): value is string => typeof value === "string" && Boolean(value.trim()))?.trim() || "";
  const clanTag = typeof clan.tag === "string" ? clan.tag : "";
  const clanGuildId = String(clan.identity_guild_id || clan.guild_id || "");
  const clanBadgeHash = typeof clan.badge === "string" ? clan.badge : "";
  const clanBadgeUrl = clanGuildId && clanBadgeHash
    ? `https://cdn.discordapp.com/clan-badges/${clanGuildId}/${clanBadgeHash}.png?size=64`
    : "";
  const publicFlags = Number(user.public_flags ?? user.flags ?? 0);
  const badges = parseBadges(data.badges ?? user.badges, publicFlags);
  const connections = parseConnections(data.connected_accounts ?? user.connected_accounts ?? data.connections);
  const presence = nestedRecord(data, "presence");
  const activities = Array.isArray(data.activities)
    ? data.activities
    : Array.isArray(presence.activities)
      ? presence.activities
      : [];
  const statusActivity = activities.find(
    (activity) =>
      isRecord(activity) &&
      (activity.type === 4 || String(activity.type).toLowerCase() === "custom_status"),
  );
  const statusData = isRecord(statusActivity) ? statusActivity : {};
  const statusEmoji = nestedRecord(statusData, "emoji");
  const customStatus = [
    typeof statusEmoji.name === "string" ? statusEmoji.name : "",
    typeof statusData.state === "string" ? statusData.state : "",
  ].filter(Boolean).join(" ");

  return {
    id,
    username,
    global_name: globalName,
    displayName,
    globalName,
    avatarUrl: withCacheVersion(avatarUrl, assetVersion),
    bannerUrl: withCacheVersion(bannerUrl, assetVersion),
    bannerColor,
    accentColor,
    avatarDecorationUrl,
    pronouns,
    bio,
    customStatus,
    clanTag,
    clanBadgeUrl,
    badges,
    connections,
  };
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
    return NextResponse.json({ error: "Discord UID cần 17–20 chữ số." }, { status: 400, headers: noStoreHeaders });
  }
  const sources: Array<() => Promise<unknown | null>> = [];
  if (process.env.DISCORD_BOT_TOKEN) {
    sources.push(() => fetchProfile(
      `https://discord.com/api/v10/users/${encodeURIComponent(id)}`,
      { headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` } },
    ));
  }
  sources.push(() => fetchProfile(`https://api.lanyard.rest/v1/users/${encodeURIComponent(id)}`));
  let best: DiscordProfile | null = null;
  for (const source of sources) {
    try {
      const payload = await source();
      const profile = normalizeProfile(payload, id);
      if (profile) {
        if (!best) best = profile;
        else {
          const current: DiscordProfile = best;
          const globalName = current.global_name || profile.global_name;
          const displayName = globalName || current.username;
          best = {
            ...current,
            global_name: globalName,
            displayName,
            globalName,
            bannerUrl: current.bannerUrl || profile.bannerUrl,
            bannerColor: current.bannerColor || profile.bannerColor,
            bio: current.bio || profile.bio,
            pronouns: current.pronouns || profile.pronouns,
            customStatus: current.customStatus || profile.customStatus,
            clanTag: current.clanTag || profile.clanTag,
            clanBadgeUrl: current.clanBadgeUrl || profile.clanBadgeUrl,
            badges: current.badges.length > 0 ? current.badges : profile.badges,
            connections: current.connections.length > 0 ? current.connections : profile.connections,
            avatarDecorationUrl: current.avatarDecorationUrl || profile.avatarDecorationUrl,
          };
        }
        if (best.bio && best.badges.length > 0) break;
      }
    } catch {}
  }
  if (best) return NextResponse.json(best, { headers: noStoreHeaders });
  return NextResponse.json({ error: "Không tìm thấy hồ sơ Discord." }, { status: 404, headers: noStoreHeaders });
}

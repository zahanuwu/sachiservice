export function getOrderBotConfig() {
  const token = process.env.ORDER_BOT_TOKEN || "";
  const orderChannelId = process.env.ORDER_CHANNEL_ID || "";
  const bankChannelId = process.env.BANK_CHANNEL_ID || "";
  return {
    configured: Boolean(token && (orderChannelId || bankChannelId)),
    token,
    orderChannelId,
    bankChannelId,
  };
}

export function getPointsBotConfig() {
  const token = process.env.POINTS_BOT_TOKEN || "";
  const channelId = process.env.POINTS_CHANNEL_ID || "";
  return {
    configured: Boolean(token && channelId),
    token,
    channelId,
  };
}

export function getOrderWebhookUrl() {
  return process.env.DISCORD_WEBHOOK_ORDER_URL ||
    process.env.DISCORD_WEBHOOK_URL ||
    process.env.DISCORD_GAME_TOPUP_WEBHOOK_URL ||
    "";
}

export function getPointsWebhookUrl() {
  return process.env.DISCORD_WEBHOOK_POINTS_URL || "";
}

export function getBankWebhookUrl() {
  return process.env.DISCORD_WEBHOOK_BANK_URL || "";
}

export function getDiscordWebhookUrl() {
  return getOrderWebhookUrl();
}


export function parseDiscordWebhook(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (
    url.protocol !== "https:" ||
    !["discord.com", "discordapp.com"].includes(url.hostname) ||
    !/^\/api\/webhooks\/\d+\/[^/]+$/.test(url.pathname)
  ) {
    return null;
  }
  return url;
}

export function isSameOriginRequest(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  try {
    const originUrl = new URL(origin);
    const requestUrl = new URL(request.url);
    const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    const expectedHost = forwardedHost || request.headers.get("host") || requestUrl.host;
    const forwardedProtocol = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const expectedProtocol = forwardedProtocol || requestUrl.protocol.slice(0, -1);
    return originUrl.host === expectedHost && originUrl.protocol === `${expectedProtocol}:`;
  } catch {
    return false;
  }
}

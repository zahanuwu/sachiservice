export function getDiscordWebhookUrl() {
  return process.env.DISCORD_WEBHOOK_URL ??
    process.env.DISCORD_GAME_TOPUP_WEBHOOK_URL ??
    "";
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

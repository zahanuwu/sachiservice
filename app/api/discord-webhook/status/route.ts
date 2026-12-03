import { getDiscordWebhookUrl, parseDiscordWebhook } from "@/lib/discord/webhook";

export async function GET() {
  return Response.json({
    configured: Boolean(parseDiscordWebhook(getDiscordWebhookUrl())),
  });
}

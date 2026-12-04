import {
  getBankWebhookUrl,
  getOrderWebhookUrl,
  getPointsWebhookUrl,
  parseDiscordWebhook,
} from "@/lib/discord/webhook";

// export const dynamic = "force-dynamic";).

export async function GET() {
  return Response.json({
    orderConfigured: Boolean(parseDiscordWebhook(getOrderWebhookUrl())),
    bankConfigured: Boolean(parseDiscordWebhook(getBankWebhookUrl())),
    pointsConfigured: Boolean(parseDiscordWebhook(getPointsWebhookUrl())),
  }, { headers: { "Cache-Control": "no-store" } });
}

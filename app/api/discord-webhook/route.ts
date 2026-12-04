import { NextResponse } from "next/server";

async function sendDiscordMessage(options: {
  botToken?: string;
  channelId?: string;
  webhookUrl?: string;
  content: string;
  embeds?: unknown[];
}) {
  const { botToken, channelId, webhookUrl, content, embeds } = options;

  if (botToken && channelId) {
    const res = await fetch(`https://discord.com{channelId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bot ${botToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ content, embeds }),
    });
    if (res.ok) return { ok: true, mode: "bot_token" };
  }

  if (webhookUrl) {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content, embeds }),
    });
    if (res.ok) return { ok: true, mode: "webhook" };
  }

  return { ok: false };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      type = "order",
      orderId = `SC-${Date.now().toString().slice(-5)}`,
      customerName = "Khách hàng",
      discordId = "guest",
      itemTitle = "Dịch vụ Sachi",
      amount = 0,
      paymentMethod = "VietQR",
      note = "none",
      txType = "TOPUP",
      bankOrCardInfo = "VietQR",
      status = "pending",
      webhookOverride,
    } = body;

    const cleanDiscordId = String(discordId || "").trim();
    const isValidDiscordId = /^\d{17,20}$/.test(cleanDiscordId);
    const pointsToAdd = Math.floor(Number(amount || 0) / 1000);

    if (type === "bank") {
      const content = `BANK_LOG|${txType}|${orderId}|${cleanDiscordId || "guest"}|${customerName}|${amount}|${bankOrCardInfo}|${status}`;
      const result = await sendDiscordMessage({
        botToken: process.env.ORDER_BOT_TOKEN,
        channelId: process.env.BANK_CHANNEL_ID,
        webhookUrl: webhookOverride || process.env.DISCORD_WEBHOOK_BANK_URL || process.env.DISCORD_WEBHOOK_URL,
        content,
        embeds: [
          {
            title: `💳 LOG BANK / GIAO DỊCH #${orderId}`,
            description: `**Loại:** ${txType}\n**Khách hàng:** ${customerName} (${isValidDiscordId ? `<@${cleanDiscordId}>` : cleanDiscordId || "Khách"})\n**Số tiền:** ${Number(amount).toLocaleString("vi-VN")}đ\n**Chi tiết:** ${bankOrCardInfo}\n**Trạng thái:** ${status}`,
            color: 0x10b981,
          },
        ],
      });
      return NextResponse.json({ success: result.ok, mode: result.mode });
    }

    if (type === "points") {
      if (!isValidDiscordId || pointsToAdd <= 0) {
        return NextResponse.json({ success: false, message: "Thiếu Discord ID hợp lệ hoặc điểm <= 0" });
      }
      const content = `ADD_POINTS|${cleanDiscordId}|${pointsToAdd}|${orderId}|${amount}`;
      const result = await sendDiscordMessage({
        botToken: process.env.POINTS_BOT_TOKEN,
        channelId: process.env.POINTS_CHANNEL_ID,
        webhookUrl: webhookOverride || process.env.DISCORD_WEBHOOK_POINTS_URL,
        content,
        embeds: [
          {
            title: `✨ CỘNG ĐIỂM TÍCH LŨY #${orderId}`,
            description: `**Khách hàng:** <@${cleanDiscordId}>\n**Điểm cộng:** +${pointsToAdd} điểm\n**Giá trị đơn:** ${Number(amount).toLocaleString("vi-VN")}đ`,
            color: 0xf472b6,
          },
        ],
      });
      return NextResponse.json({ success: result.ok, mode: result.mode });
    }

    const orderContent = `NEW_ORDER|${orderId}|${cleanDiscordId || "guest"}|${customerName}|${itemTitle}|${amount}|${paymentMethod}|${note || "none"}`;
    const orderResult = await sendDiscordMessage({
      botToken: process.env.ORDER_BOT_TOKEN,
      channelId: process.env.ORDER_CHANNEL_ID,
      webhookUrl: webhookOverride || process.env.DISCORD_WEBHOOK_ORDER_URL || process.env.DISCORD_WEBHOOK_URL,
      content: orderContent,
      embeds: [
        {
          title: `🌸 ĐƠN HÀNG MỚI #${orderId}`,
          description: `**Dịch vụ:** ${itemTitle}\n**Khách hàng:** ${customerName} (${isValidDiscordId ? `<@${cleanDiscordId}>` : cleanDiscordId || "Khách"})\n**Số tiền:** ${Number(amount).toLocaleString("vi-VN")}đ\n**Thanh toán:** ${paymentMethod}\n**Ghi chú:** ${note || "Không có"}`,
          color: 0xec4899,
        },
      ],
    });

    if (isValidDiscordId && pointsToAdd > 0 && (status === "completed" || status === "paid")) {
      await sendDiscordMessage({
        botToken: process.env.POINTS_BOT_TOKEN,
        channelId: process.env.POINTS_CHANNEL_ID,
        webhookUrl: process.env.DISCORD_WEBHOOK_POINTS_URL,
        content: `ADD_POINTS|${cleanDiscordId}|${pointsToAdd}|${orderId}|${amount}`,
      });
    }

    return NextResponse.json({ success: orderResult.ok, mode: orderResult.mode });
  } catch (error) {
    return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
  }
}

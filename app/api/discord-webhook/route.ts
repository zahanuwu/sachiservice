import { getDiscordWebhookUrl, parseDiscordWebhook } from "@/lib/discord/webhook";

type JsonRecord = Record<string, unknown>;

type WebhookEvent =
  | { type: "order" | "booking"; orderId: string; itemCount: number; total: number }
  | { type: "wallet-topup"; reference: string; amount: number }
  | {
      type: "card-topup";
      transactionId: string;
      telco: string;
      amount: number;
      realAmount: number;
      gameInfo?: string;
    };

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSafeAmount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 && value <= 1_000_000_000;
}

function isWebhookEvent(value: unknown): value is WebhookEvent {
  if (!isRecord(value)) return false;
  if (value.type === "order" || value.type === "booking") {
    return (
      typeof value.orderId === "string" &&
      /^[A-Z0-9-]{8,40}$/.test(value.orderId) &&
      typeof value.itemCount === "number" &&
      Number.isInteger(value.itemCount) &&
      value.itemCount >= 1 &&
      value.itemCount <= 100 &&
      isSafeAmount(value.total)
    );
  }
  if (value.type === "wallet-topup") {
    return (
      typeof value.reference === "string" &&
      /^[A-Z0-9-]{8,40}$/.test(value.reference) &&
      isSafeAmount(value.amount)
    );
  }
  if (value.type === "card-topup") {
    return (
      typeof value.transactionId === "string" &&
      /^[A-Z0-9-]{8,40}$/.test(value.transactionId) &&
      typeof value.telco === "string" &&
      ["Viettel", "Mobifone", "Vinaphone", "Vietnamobile", "Zing", "Garena"].includes(value.telco) &&
      isSafeAmount(value.amount) &&
      isSafeAmount(value.realAmount) &&
      (value.gameInfo === undefined ||
        (typeof value.gameInfo === "string" && value.gameInfo.length <= 120))
    );
  }
  return false;
}

function createEmbed(event: WebhookEvent) {
  const common = {
    color: 0xec4899,
    timestamp: new Date().toISOString(),
    footer: { text: "Sachi Service · Thông báo demo, cần đối soát thủ công" },
  };
  if (event.type === "order" || event.type === "booking") {
    return {
      ...common,
      title: event.type === "booking" ? "Lịch hẹn Tìm bạn đồng hành mới" : "Đơn hàng mới",
      fields: [
        { name: "Mã đơn", value: event.orderId, inline: true },
        { name: "Số sản phẩm", value: String(event.itemCount), inline: true },
        { name: "Tổng giá trị", value: `${event.total.toLocaleString("vi-VN")}đ`, inline: true },
      ],
    };
  }
  if (event.type === "wallet-topup") {
    return {
      ...common,
      title: "Yêu cầu nạp VietQR",
      fields: [
        { name: "Mã tham chiếu", value: event.reference, inline: true },
        { name: "Số tiền khách báo", value: `${event.amount.toLocaleString("vi-VN")}đ`, inline: true },
      ],
    };
  }
  if (event.type !== "card-topup") throw new Error("Loại sự kiện Discord không hợp lệ.");
  return {
    ...common,
    title: "Yêu cầu nạp thẻ cào",
    fields: [
      { name: "Mã giao dịch", value: event.transactionId, inline: true },
      { name: "Nhà mạng", value: event.telco, inline: true },
      { name: "Mệnh giá thẻ", value: `${event.amount.toLocaleString("vi-VN")}đ`, inline: true },
      { name: "Số dư dự kiến", value: `${event.realAmount.toLocaleString("vi-VN")}đ`, inline: true },
      ...(event.gameInfo ? [{ name: "Ghi chú game", value: event.gameInfo, inline: false }] : []),
    ],
  };
}

export async function GET() {
  return Response.json({ configured: Boolean(parseDiscordWebhook(getDiscordWebhookUrl())) });
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) {
    return Response.json({ error: "Origin không hợp lệ." }, { status: 403 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 16_384) {
    return Response.json({ error: "Yêu cầu vượt quá giới hạn kích thước." }, { status: 413 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Nội dung yêu cầu không phải JSON hợp lệ." }, { status: 400 });
  }
  if (!isWebhookEvent(payload)) {
    return Response.json({ error: "Thông tin thông báo không hợp lệ." }, { status: 400 });
  }

  const webhook = parseDiscordWebhook(getDiscordWebhookUrl());
  if (!webhook) {
    return Response.json({ error: "Discord Webhook chưa được cấu hình hợp lệ trên máy chủ." }, { status: 503 });
  }

  try {
    const response = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        embeds: [createEmbed(payload)],
        allowed_mentions: { parse: [] },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) {
      return Response.json({ error: `Discord Webhook từ chối yêu cầu (HTTP ${response.status}).` }, { status: 502 });
    }
  } catch (error) {
    console.error("Không thể gửi thông báo Discord:", error);
    return Response.json({ error: "Không thể kết nối Discord Webhook." }, { status: 502 });
  }

  return Response.json({ accepted: true });
}

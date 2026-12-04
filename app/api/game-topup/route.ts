import {
  getBankWebhookUrl,
  getOrderWebhookUrl,
  isSameOriginRequest,
  parseDiscordWebhook,
} from "@/lib/discord/webhook";
import { isDiscordId } from "@/lib/discord/identity";

interface GameTopupRequest {
  orderId: string;
  gameId: string;
  gameName: string;
  packageId: string;
  coinAmount: number;
  uid: string;
  server: string;
  faceValue: number;
  amount: number;
  discountPercent: number;
  paymentMethod: "vietqr" | "card";
  discordId: string;
  customerName: string;
  telco?: "Viettel" | "Mobifone" | "Vinaphone" | "Vietnamobile" | "Zing" | "Garena";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isGameTopupRequest(value: unknown): value is GameTopupRequest {
  if (!isRecord(value)) return false;
  return Boolean(
    typeof value.orderId === "string" &&
    /^GAME-[A-Z0-9]{6}$/.test(value.orderId) &&
    typeof value.gameId === "string" &&
    /^[a-z0-9-]{1,80}$/i.test(value.gameId) &&
    typeof value.gameName === "string" &&
    value.gameName.trim().length >= 1 &&
    value.gameName.length <= 100 &&
    typeof value.packageId === "string" &&
    value.packageId.length >= 1 &&
    value.packageId.length <= 100 &&
    typeof value.coinAmount === "number" &&
    Number.isInteger(value.coinAmount) &&
    value.coinAmount > 0 &&
    typeof value.uid === "string" &&
    value.uid.trim().length >= 2 &&
    value.uid.trim().length <= 80 &&
    typeof value.server === "string" &&
    value.server.trim().length >= 1 &&
    value.server.trim().length <= 80 &&
    typeof value.faceValue === "number" &&
    Number.isInteger(value.faceValue) &&
    value.faceValue > 0 &&
    value.faceValue <= 100_000_000 &&
    typeof value.amount === "number" &&
    Number.isInteger(value.amount) &&
    value.amount > 0 &&
    value.amount <= 100_000_000 &&
    typeof value.discordId === "string" &&
    isDiscordId(value.discordId) &&
    typeof value.customerName === "string" &&
    value.customerName.trim().length > 0 &&
    value.customerName.length <= 100 &&
    typeof value.discountPercent === "number" &&
    Number.isInteger(value.discountPercent) &&
    value.discountPercent >= 0 &&
    value.discountPercent <= 90 &&
    (value.paymentMethod === "vietqr" || value.paymentMethod === "card") &&
    (value.paymentMethod === "vietqr"
      ? value.telco === undefined
      : ["Viettel", "Mobifone", "Vinaphone", "Vietnamobile", "Zing", "Garena"].includes(
          String(value.telco),
        ))
  );
}

function pipeField(value: string, maxLength: number) {
  return value.replace(/[|\r\n]+/g, " ").trim().slice(0, maxLength) || "-";
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return Response.json({ error: "Origin không hợp lệ." }, { status: 403 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Nội dung yêu cầu không phải JSON hợp lệ." }, { status: 400 });
  }
  if (!isGameTopupRequest(payload)) {
    return Response.json({ error: "Thông tin đơn nạp game không hợp lệ." }, { status: 400 });
  }

  const orderWebhook = parseDiscordWebhook(getOrderWebhookUrl());
  const bankWebhook = parseDiscordWebhook(getBankWebhookUrl());
  if (!orderWebhook || !bankWebhook) {
    return Response.json({ error: "Cần cấu hình hợp lệ cho cả cầu nối Đơn hàng và Log Bank Auto." }, { status: 503 });
  }

  const paymentMethod = payload.paymentMethod === "card" ? `Thẻ cào ${payload.telco}` : "VietQR";
  const itemTitle = `${payload.gameName} · ${payload.packageId} · ${payload.coinAmount.toLocaleString("vi-VN")} coin`;
  const content = {
    content: [
      "NEW_ORDER",
      pipeField(payload.orderId, 40),
      payload.discordId,
      pipeField(payload.customerName, 80),
      pipeField(itemTitle, 240),
      String(payload.amount),
      pipeField(paymentMethod, 50),
      "none",
    ].join("|"),
    embeds: [{
      title: `Yêu cầu nạp ${pipeField(payload.gameName, 100)}`,
      color: 0xf4a7c7,
      fields: [
        { name: "Mã đơn", value: pipeField(payload.orderId, 100), inline: true },
        { name: "Discord ID", value: payload.discordId, inline: true },
        { name: "Khách hàng", value: pipeField(payload.customerName, 100), inline: true },
        { name: "Gói nhận", value: pipeField(`${payload.coinAmount.toLocaleString("vi-VN")} coin · ${payload.packageId}`, 1000), inline: true },
        { name: "UID nhân vật", value: pipeField(payload.uid.trim(), 100), inline: true },
        { name: "Server / khu vực", value: pipeField(payload.server.trim(), 100), inline: true },
        { name: "Phương thức", value: pipeField(paymentMethod, 60), inline: true },
        { name: "Số tiền", value: `${payload.amount.toLocaleString("vi-VN")}đ`, inline: true },
        { name: "Giá gói gốc", value: `${payload.faceValue.toLocaleString("vi-VN")}đ`, inline: true },
        { name: "Chiết khấu", value: `${payload.discountPercent}%`, inline: true },
      ],
      footer: { text: "Yêu cầu chưa xác minh · shop cần đối soát thủ công" },
      timestamp: new Date().toISOString(),
    }],
    allowed_mentions: { parse: [] },
  };
  const bankInfo = payload.paymentMethod === "card"
    ? `Thẻ cào ${payload.telco}; mệnh giá ${payload.faceValue.toLocaleString("vi-VN")}đ; UID ${payload.uid.trim()}`
    : `${payload.gameName}; ${payload.packageId}; ${payload.coinAmount.toLocaleString("vi-VN")} coin; nội dung ${payload.orderId}`;
  const bankPayload = {
    content: [
      "BANK_LOG",
      "GAME_TOPUP",
      pipeField(payload.orderId, 40),
      payload.discordId,
      pipeField(payload.customerName, 80),
      String(payload.amount),
      pipeField(bankInfo, 240),
      "Khách báo đã thanh toán · chờ xác minh",
    ].join("|"),
    embeds: [{
      title: "Đối soát nạp game",
      color: payload.paymentMethod === "card" ? 0xf59e0b : 0x14b8a6,
      fields: [
        { name: "Mã giao dịch", value: payload.orderId, inline: true },
        { name: "Khách hàng", value: pipeField(payload.customerName, 100), inline: true },
        { name: "Discord ID", value: payload.discordId, inline: true },
        { name: "Số tiền", value: `${payload.amount.toLocaleString("vi-VN")}đ`, inline: true },
        { name: "Nội dung", value: pipeField(bankInfo, 1000), inline: false },
        { name: "Trạng thái", value: "Khách báo đã thanh toán · chờ xác minh", inline: true },
        { name: "Thời gian", value: new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }), inline: true },
      ],
      footer: { text: "Yêu cầu chưa xác minh · shop cần đối soát thủ công" },
      timestamp: new Date().toISOString(),
    }],
    allowed_mentions: { parse: [] },
  };

  try {
    const [orderResponse, bankResponse] = await Promise.all([
      fetch(orderWebhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(content),
        cache: "no-store",
        signal: AbortSignal.timeout(7000),
      }),
      fetch(bankWebhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bankPayload),
        cache: "no-store",
        signal: AbortSignal.timeout(7000),
      }),
    ]);
    if (!orderResponse.ok || !bankResponse.ok) {
      return Response.json({
        error: "Một hoặc nhiều kênh Discord Webhook từ chối yêu cầu.",
        orderAccepted: orderResponse.ok,
        bankAccepted: bankResponse.ok,
      }, { status: 502 });
    }
  } catch {
    return Response.json({ error: "Không thể kết nối một hoặc nhiều Discord Webhook." }, { status: 502 });
  }

  return Response.json({ accepted: true, status: "awaiting-manual-payment-verification" });
}

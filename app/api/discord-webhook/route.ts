import { createClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/config";
import { isDiscordId } from "@/lib/discord/identity";
import {
  getBankWebhookUrl,
  getOrderWebhookUrl,
  getPointsWebhookUrl,
  isSameOriginRequest,
  parseDiscordWebhook,
} from "@/lib/discord/webhook";

type JsonRecord = Record<string, unknown>;

type OrderEvent = {
  type: "order" | "booking";
  orderId: string;
  discordId: string;
  customerName: string;
  itemTitle: string;
  amount: number;
  paymentMethod: string;
  note?: string;
};

type BankEvent = {
  type: "bank-log";
  txType: "VIETQR_CONFIRM" | "WALLET_TOPUP" | "CARD_EXCHANGE" | "WITHDRAWAL" | "GAME_TOPUP";
  orderId: string;
  discordId: string;
  customerName: string;
  amount: number;
  bankOrCardInfo: string;
  status: string;
};

type PointsEvent = {
  type: "points";
  orderId: string;
  discordId: string;
  amount: number;
};

type TestEvent =
  | { type: "test-order" }
  | { type: "test-bank" }
  | { type: "test-points"; discordId: string };

type WebhookEvent = OrderEvent | BankEvent | PointsEvent | TestEvent;

const orderIdPattern = /^[A-Z0-9-]{8,40}$/;
const allowedTransactionTypes = ["VIETQR_CONFIRM", "WALLET_TOPUP", "CARD_EXCHANGE", "WITHDRAWAL", "GAME_TOPUP"];

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSafeAmount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 && value <= 1_000_000_000;
}

function isValidIdentity(value: unknown): value is string {
  return typeof value === "string" && (value === "guest" || isDiscordId(value));
}

function isOrderEvent(value: JsonRecord): value is JsonRecord & OrderEvent {
  return (
    (value.type === "order" || value.type === "booking") &&
    typeof value.orderId === "string" &&
    orderIdPattern.test(value.orderId) &&
    isValidIdentity(value.discordId) &&
    typeof value.customerName === "string" &&
    value.customerName.trim().length > 0 &&
    value.customerName.length <= 100 &&
    typeof value.itemTitle === "string" &&
    value.itemTitle.trim().length > 0 &&
    value.itemTitle.length <= 300 &&
    typeof value.paymentMethod === "string" &&
    value.paymentMethod.trim().length > 0 &&
    value.paymentMethod.length <= 60 &&
    isSafeAmount(value.amount) &&
    (value.note === undefined || (typeof value.note === "string" && value.note.length <= 500))
  );
}

function isBankEvent(value: JsonRecord): value is JsonRecord & BankEvent {
  return (
    value.type === "bank-log" &&
    allowedTransactionTypes.includes(String(value.txType)) &&
    typeof value.orderId === "string" &&
    orderIdPattern.test(value.orderId) &&
    isValidIdentity(value.discordId) &&
    typeof value.customerName === "string" &&
    value.customerName.trim().length > 0 &&
    value.customerName.length <= 100 &&
    isSafeAmount(value.amount) &&
    typeof value.bankOrCardInfo === "string" &&
    value.bankOrCardInfo.trim().length > 0 &&
    value.bankOrCardInfo.length <= 300 &&
    typeof value.status === "string" &&
    value.status.trim().length > 0 &&
    value.status.length <= 60
  );
}

function isPointsEvent(value: JsonRecord): value is JsonRecord & PointsEvent {
  return (
    value.type === "points" &&
    typeof value.orderId === "string" &&
    orderIdPattern.test(value.orderId) &&
    typeof value.discordId === "string" &&
    isDiscordId(value.discordId) &&
    isSafeAmount(value.amount)
  );
}

function isTestEvent(value: JsonRecord): value is JsonRecord & TestEvent {
  return value.type === "test-order" ||
    value.type === "test-bank" ||
    (value.type === "test-points" && typeof value.discordId === "string" && isDiscordId(value.discordId));
}

function isWebhookEvent(value: unknown): value is WebhookEvent {
  if (!isRecord(value)) return false;
  return isOrderEvent(value) || isBankEvent(value) || isPointsEvent(value) || isTestEvent(value);
}

function pipeField(value: string, maxLength: number) {
  return value.replace(/[|\r\n]+/g, " ").trim().slice(0, maxLength) || "-";
}

function newTestOrderId() {
  return `TEST-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

function createOrderPayload(event: OrderEvent) {
  const content = [
    "NEW_ORDER",
    pipeField(event.orderId, 40),
    isDiscordId(event.discordId) ? event.discordId : "guest",
    pipeField(event.customerName, 80),
    pipeField(event.itemTitle, 240),
    String(event.amount),
    pipeField(event.paymentMethod, 50),
    pipeField(event.note || "none", 400),
  ].join("|");

  return {
    content,
    embeds: [{
      title: event.type === "booking" ? "Lịch hẹn Tìm bạn đồng hành mới" : "Đơn hàng mới",
      color: 0xf4a7c7,
      fields: [
        { name: "Mã đơn", value: pipeField(event.orderId, 100), inline: true },
        { name: "Discord ID", value: isDiscordId(event.discordId) ? event.discordId : "guest", inline: true },
        { name: "Khách hàng", value: pipeField(event.customerName, 100), inline: true },
        { name: "Sản phẩm / dịch vụ", value: pipeField(event.itemTitle, 1000), inline: false },
        { name: "Số tiền", value: `${event.amount.toLocaleString("vi-VN")}đ`, inline: true },
        { name: "Phương thức", value: pipeField(event.paymentMethod, 60), inline: true },
        { name: "Ghi chú", value: pipeField(event.note || "none", 1000), inline: false },
      ],
      footer: { text: "Sachi Service · đơn hàng cần xác minh thanh toán" },
      timestamp: new Date().toISOString(),
    }],
    allowed_mentions: { parse: [] },
  };
}

function createBankPayload(event: BankEvent) {
  return {
    content: [
      "BANK_LOG",
      pipeField(event.txType, 40),
      pipeField(event.orderId, 40),
      isDiscordId(event.discordId) ? event.discordId : "guest",
      pipeField(event.customerName, 80),
      String(event.amount),
      pipeField(event.bankOrCardInfo, 240),
      pipeField(event.status, 50),
    ].join("|"),
    embeds: [{
      title: `Đối soát tài chính · ${event.txType}`,
      color: event.txType === "WITHDRAWAL" ? 0xf59e0b : 0x14b8a6,
      fields: [
        { name: "Mã giao dịch", value: pipeField(event.orderId, 100), inline: true },
        { name: "Discord ID", value: isDiscordId(event.discordId) ? event.discordId : "guest", inline: true },
        { name: "Khách hàng", value: pipeField(event.customerName, 100), inline: true },
        { name: "Số tiền", value: `${event.amount.toLocaleString("vi-VN")}đ`, inline: true },
        { name: "Nội dung chuyển khoản / thẻ", value: pipeField(event.bankOrCardInfo, 1000), inline: false },
        { name: "Trạng thái đối soát", value: pipeField(event.status, 100), inline: true },
        { name: "Thời gian", value: new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }), inline: true },
      ],
      footer: { text: "Sachi Service · chưa xác minh giao dịch ngân hàng tự động" },
      timestamp: new Date().toISOString(),
    }],
    allowed_mentions: { parse: [] },
  };
}

function createPointsPayload(discordId: string, orderId: string, amount: number) {
  return {
    content: `ADD_POINTS|${discordId}|${Math.floor(amount / 1000)}|${orderId}|${amount}`,
    allowed_mentions: { parse: [] },
  };
}

async function isAdminRequest() {
  if (!supabaseConfigured) return false;
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return false;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) {
    console.error("Không thể xác minh quyền Admin cho Discord Webhook:", profileError.message);
    return false;
  }
  return profile?.role === "admin";
}

async function sendWebhook(webhookUrl: string, body: object) {
  const webhook = parseDiscordWebhook(webhookUrl);
  if (!webhook) {
    return Response.json({ error: "Webhook chưa được cấu hình hợp lệ trên máy chủ." }, { status: 503 });
  }

  try {
    const response = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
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

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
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

  if (payload.type === "points" || payload.type === "test-order" || payload.type === "test-bank" || payload.type === "test-points") {
    if (!(await isAdminRequest())) {
      return Response.json({ error: "Chỉ Admin đã đăng nhập mới được gửi thử hoặc cộng điểm." }, { status: 403 });
    }
  }

  if (payload.type === "points") {
    if (Math.floor(payload.amount / 1000) <= 0) {
      return Response.json({ error: "Đơn hàng chưa đạt mức tối thiểu 1.000đ để cộng điểm." }, { status: 400 });
    }
    return sendWebhook(getPointsWebhookUrl(), createPointsPayload(payload.discordId, payload.orderId, payload.amount));
  }

  if (payload.type === "test-points") {
    return sendWebhook(getPointsWebhookUrl(), createPointsPayload(payload.discordId, newTestOrderId(), 1000));
  }

  if (payload.type === "test-order") {
    const testEvent: OrderEvent = {
      type: "order",
      orderId: newTestOrderId(),
      discordId: "guest",
      customerName: "Kiểm thử cầu nối",
      itemTitle: "Tin nhắn kiểm tra webhook",
      amount: 1000,
      paymentMethod: "Test",
      note: "none",
    };
    return sendWebhook(getOrderWebhookUrl(), createOrderPayload(testEvent));
  }

  if (payload.type === "test-bank") {
    const testEvent: BankEvent = {
      type: "bank-log",
      txType: "VIETQR_CONFIRM",
      orderId: newTestOrderId(),
      discordId: "guest",
      customerName: "Kiểm thử cầu nối",
      amount: 1000,
      bankOrCardInfo: "Test · không phải giao dịch thật",
      status: "test",
    };
    return sendWebhook(getBankWebhookUrl(), createBankPayload(testEvent));
  }

  if (payload.type === "bank-log") {
    return sendWebhook(getBankWebhookUrl(), createBankPayload(payload));
  }

  return sendWebhook(getOrderWebhookUrl(), createOrderPayload(payload));
}

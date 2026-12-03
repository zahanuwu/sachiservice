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
  telco?: "Viettel" | "Mobifone" | "Vinaphone" | "Vietnamobile" | "Zing" | "Garena";
}

interface WithdrawalWebhookRequest {
  type: "withdrawal";
  requestId: string;
  amount: number;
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

function isWithdrawalWebhookRequest(value: unknown): value is WithdrawalWebhookRequest {
  if (!isRecord(value)) return false;
  return value.type === "withdrawal" &&
    typeof value.requestId === "string" &&
    /^[A-Z0-9-]{8,40}$/.test(value.requestId) &&
    typeof value.amount === "number" &&
    Number.isInteger(value.amount) &&
    value.amount >= 10000 &&
    value.amount <= 100_000_000;
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) {
    return Response.json({ error: "Origin không hợp lệ." }, { status: 403 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Nội dung yêu cầu không phải JSON hợp lệ." }, { status: 400 });
  }
  if (!isGameTopupRequest(payload) && !isWithdrawalWebhookRequest(payload)) {
    return Response.json({ error: "Thông tin đơn nạp game không hợp lệ." }, { status: 400 });
  }

  const webhookUrl = process.env.DISCORD_GAME_TOPUP_WEBHOOK_URL;
  if (!webhookUrl) {
    return Response.json({ error: "Chưa cấu hình Discord webhook trên máy chủ." }, { status: 503 });
  }

  let parsedWebhook: URL;
  try {
    parsedWebhook = new URL(webhookUrl);
  } catch {
    return Response.json({ error: "Discord webhook cấu hình không hợp lệ." }, { status: 500 });
  }
  if (
    parsedWebhook.protocol !== "https:" ||
    !["discord.com", "discordapp.com"].includes(parsedWebhook.hostname) ||
    !parsedWebhook.pathname.startsWith("/api/webhooks/")
  ) {
    return Response.json({ error: "Chỉ chấp nhận URL Discord Webhook HTTPS hợp lệ." }, { status: 500 });
  }

  const content = isWithdrawalWebhookRequest(payload)
    ? {
        content: `Yêu cầu rút tiền demo cần xác minh · ${payload.requestId}`,
        embeds: [{
          title: "Yêu cầu rút tiền",
          color: 0xec4899,
          fields: [
            { name: "Mã yêu cầu", value: payload.requestId, inline: true },
            { name: "Số tiền", value: `${payload.amount.toLocaleString("vi-VN")}đ`, inline: true },
          ],
          footer: { text: "Không kèm tên, số tài khoản hoặc dữ liệu thanh toán; xác minh riêng với khách." },
          timestamp: new Date().toISOString(),
        }],
        allowed_mentions: { parse: [] },
      }
    : {
        content: `🎮 Khách gửi yêu cầu nạp · chờ shop đối soát · ${payload.orderId}`,
        embeds: [{
          title: `Yêu cầu nạp ${payload.gameName}`,
          color: 0xec4899,
          fields: [
            { name: "Mã đơn", value: payload.orderId, inline: true },
            { name: "Gói nhận", value: `${payload.coinAmount.toLocaleString("vi-VN")} coin · ${payload.packageId}`, inline: true },
            { name: "UID nhân vật", value: payload.uid.trim(), inline: true },
            { name: "Server / khu vực", value: payload.server.trim(), inline: true },
            { name: "Phương thức", value: payload.paymentMethod === "card" ? `Thẻ cào · ${payload.telco}` : "VietQR Timo", inline: true },
            { name: "Giá trị nạp", value: `${payload.faceValue.toLocaleString("vi-VN")}đ`, inline: true },
            { name: payload.paymentMethod === "card" ? "Giá trị thẻ dự kiến" : "Số tiền khách báo đã chuyển", value: `${payload.amount.toLocaleString("vi-VN")}đ`, inline: true },
            { name: "Chiết khấu", value: `${payload.discountPercent}%`, inline: true },
          ],
          footer: { text: "Yêu cầu chưa xác minh · thẻ cào không được gửi qua website" },
          timestamp: new Date().toISOString(),
        }],
        allowed_mentions: { parse: [] },
      };

  try {
    const response = await fetch(parsedWebhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(content),
      cache: "no-store",
    });
    if (!response.ok) {
      return Response.json({ error: "Discord Webhook từ chối yêu cầu." }, { status: 502 });
    }
  } catch {
    return Response.json({ error: "Không thể kết nối Discord Webhook." }, { status: 502 });
  }

  return Response.json({ accepted: true, status: "awaiting-manual-payment-verification" });
}

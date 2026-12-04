"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2, ShieldAlert, X } from "lucide-react";
import type { ShopSettings } from "@/components/storefrontTypes";
import { isDiscordId } from "@/lib/discord/identity";

interface CheckoutIdentity {
  discordName: string;
  discordId: string;
  orderId: string;
}

interface CheckoutDialogProps {
  open: boolean;
  orderId: string;
  amount: number;
  bank: ShopSettings["bank"];
  discordInvite: string;
  onClose: () => void;
  onConfirmDemoPayment: (identity: CheckoutIdentity) => void;
  initialDiscordId: string;
  onDiscordIdChange: (value: string) => void;
}

export default function CheckoutDialog({
  open,
  orderId,
  amount,
  bank,
  discordInvite,
  onClose,
  onConfirmDemoPayment,
  initialDiscordId,
  onDiscordIdChange,
}: CheckoutDialogProps) {
  const [discordName, setDiscordName] = useState("");
  const [joinedServer, setJoinedServer] = useState(false);
  const [qrUnlocked, setQrUnlocked] = useState(false);
  const [error, setError] = useState("");
  const discordId = initialDiscordId;

  if (!open) return null;

  const unlockQr = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!discordName.trim()) {
      setError("Nhập tên Discord của bạn.");
      return;
    }
    if (!isDiscordId(discordId.trim())) {
      setError("Discord ID cần gồm 17–20 chữ số.");
      return;
    }
    if (!joinedServer) {
      setError("Vui lòng xác nhận đã tham gia server Discord.");
      return;
    }
    setError("");
    setQrUnlocked(true);
  };

  const transferInfo = `${bank.transferPrefix} ${orderId.replace(/^SACHI-/i, "")}`;
  const accountNo = bank.accountNumber;
  const qrUrl = `https://img.vietqr.io/image/${encodeURIComponent(
    bank.bankId,
  )}-${encodeURIComponent(accountNo)}-compact2.png?amount=${amount}&addInfo=${encodeURIComponent(
    transferInfo,
  )}&accountName=${encodeURIComponent(bank.accountName)}`;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-zinc-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        className="stream-panel max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-t-[2rem] border border-white/10 bg-white p-5 pt-8 shadow-2xl dark:bg-[#1b1730] sm:rounded-[2rem] sm:p-6"
      >
        <header className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-black tracking-[0.17em] text-pink-600 dark:text-violet-300">SECURE CHECKOUT · DEMO</p>
            <h2 id="checkout-title" className="mt-1 text-xl font-black">Hoàn tất đơn hàng</h2>
            <p className="mt-1 text-xs text-zinc-500">Mã đơn {orderId} · {amount.toLocaleString("vi-VN")}đ · thanh toán một lần 100%</p>
          </div>
          <button onClick={onClose} aria-label="Đóng checkout" className="rounded-full p-2 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/10"><X className="h-5 w-5" /></button>
        </header>

        <div className="my-4 flex gap-2 rounded-xl border border-amber-300/70 bg-amber-50 p-3 text-[10px] leading-5 text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/25 dark:text-amber-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <p>Prototype local: xác nhận server là tự khai báo, không được Discord xác minh. QR là ảnh chuyển khoản; nút xác nhận bên dưới chỉ mô phỏng thanh toán và không kiểm tra ngân hàng.</p>
        </div>

        <div className="grid gap-5 md:grid-cols-[1fr_0.85fr]">
          <form onSubmit={unlockQr} className="space-y-3">
            <label className="block text-xs font-bold">
              Tên Discord
              <input required value={discordName} onChange={(event) => setDiscordName(event.target.value)} placeholder="username" className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-3 text-sm outline-none focus:border-pink-400 dark:border-zinc-700 dark:bg-[#12101c]" />
            </label>
            <label className="block text-xs font-bold">
              Discord ID · 17–20 chữ số
              <input required inputMode="numeric" pattern="[0-9]{17,20}" maxLength={20} value={discordId} onChange={(event) => onDiscordIdChange(event.target.value.replace(/\D/g, "").slice(0, 20))} placeholder="000000000000000000" className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-3 text-sm outline-none focus:border-pink-400 dark:border-zinc-700 dark:bg-[#12101c]" />
              <span className="mt-1 block text-[9px] font-normal leading-4 text-zinc-500">Bật Chế độ nhà phát triển trong Discord → bấm chuột phải/nhấn giữ Avatar → Sao chép ID người dùng.</span>
            </label>
            <a href={discordInvite} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 underline dark:text-indigo-300">
              Tham gia Server Discord Sachi <ArrowRight className="h-3 w-3" />
            </a>
            <label className="flex cursor-pointer items-start gap-2 rounded-xl bg-indigo-50 p-3 text-[10px] leading-5 text-indigo-900 dark:bg-indigo-950/30 dark:text-indigo-200">
              <input type="checkbox" checked={joinedServer} onChange={(event) => setJoinedServer(event.target.checked)} className="mt-1 accent-indigo-600" />
              <span>Tôi xác nhận đã tham gia server Discord Sachi (tự khai báo, chưa xác minh membership).</span>
            </label>
            {error && <p role="alert" className="text-xs font-semibold text-rose-600">{error}</p>}
            <button className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-xs font-bold text-white hover:bg-indigo-700">
              Mở mã QR thanh toán
            </button>
          </form>

          <div className="stream-widget rounded-3xl border border-pink-100 bg-white p-4 text-center dark:border-violet-900/50 dark:bg-[#161321]">
            {qrUnlocked ? (
              <>
                <p className="text-[10px] font-black tracking-widest text-pink-600 dark:text-violet-300">VIETQR · {bank.bankName}</p>
                <p className="mt-1 text-xl font-black">{amount.toLocaleString("vi-VN")}đ</p>
                <img src={qrUrl} alt={`VietQR thanh toán đơn ${orderId}`} className="mx-auto mt-3 aspect-square w-full max-w-56 rounded-2xl bg-white object-contain" />
                <p className="mt-2 break-all text-[10px] font-bold">Nội dung: {transferInfo}</p>
                <button onClick={() => onConfirmDemoPayment({ discordName: discordName.trim(), discordId: discordId.trim(), orderId })} className="mt-4 w-full rounded-xl bg-emerald-600 px-3 py-3 text-[10px] font-bold text-white hover:bg-emerald-700">
                  <CheckCircle2 className="mr-1 inline h-4 w-4" /> Mô phỏng đã thanh toán đủ 100%
                </button>
                <p className="mt-2 text-[9px] leading-4 text-zinc-500">Chỉ dùng để test quy trình và tài khoản giả.</p>
              </>
            ) : (
              <div className="flex h-full min-h-56 flex-col items-center justify-center px-4">
                <span className="text-4xl">🔒</span>
                <p className="mt-3 text-xs font-bold">Hoàn tất thông tin Discord để mở QR</p>
                <p className="mt-1 text-[10px] leading-4 text-zinc-500">Không chia sẻ dữ liệu định danh ở bản demo công khai.</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

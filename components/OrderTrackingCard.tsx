"use client";

import { Check, Copy, PackageCheck } from "lucide-react";
import type { StoreOrder } from "@/components/storefrontTypes";

interface OrderTrackingCardProps {
  order: StoreOrder;
  onCopy: (value: string, label: string) => void;
  canManageStatus?: boolean;
  onStatusChange?: (status: StoreOrder["status"]) => void;
}

const deliveryFields = [
  ["gmail", "Gmail"],
  ["password", "Mật khẩu"],
  ["twoFactorKey", "2FA"],
  ["activationKey", "Key kích hoạt"],
] as const;

export function getOrderStage(status: StoreOrder["status"]) {
  if (status === "Hoàn thành" || status === "Đã hoàn thành" || status === "Đã giao demo") {
    return 2;
  }
  if (status === "Đang xử lý" || status === "Chờ xử lý") return 1;
  return 0;
}

export default function OrderTrackingCard({
  order,
  onCopy,
  canManageStatus = false,
  onStatusChange,
}: OrderTrackingCardProps) {
  const stage = getOrderStage(order.status);
  const credentials = order.deliveryCredentials ?? {};
  const visibleCredentials = deliveryFields.reduce<{ label: string; value: string }[]>(
    (rows, [key, label]) => {
      const value = credentials[key];
      if (value?.trim()) rows.push({ label, value });
      return rows;
    },
    [],
  );

  if (visibleCredentials.length === 0) {
    order.deliveredCredentials.forEach((value, index) => {
      if (value.trim()) visibleCredentials.push({ label: `Mã giao tự động ${index + 1}`, value });
    });
  }

  return (
    <article className="rounded-2xl border border-pink-100 bg-white p-4 shadow-sm dark:border-violet-900/50 dark:bg-[#1a1725]">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-black">{order.id}</p>
          <p className="mt-1 text-[10px] text-zinc-500">
            {new Date(order.createdAt).toLocaleString("vi-VN")} · {order.total.toLocaleString("vi-VN")}đ
          </p>
        </div>
        {canManageStatus ? (
          <select aria-label={`Cập nhật trạng thái đơn ${order.id}`} value={stage === 2 ? "Hoàn thành" : stage === 1 ? "Đang xử lý" : "Chờ duyệt"} onChange={(event) => onStatusChange?.(event.target.value as StoreOrder["status"])} className="rounded-full border border-pink-200 bg-white px-2.5 py-1 text-[9px] font-bold dark:border-violet-800 dark:bg-[#1a1725]">
            <option value="Chờ duyệt">Chờ duyệt</option>
            <option value="Đang xử lý">Đang xử lý</option>
            <option value="Hoàn thành">Hoàn thành</option>
          </select>
        ) : (
          <span className="rounded-full bg-pink-50 px-2.5 py-1 text-[9px] font-bold text-pink-700 dark:bg-violet-950/40 dark:text-violet-200">
            {stage === 2 ? "Hoàn thành" : stage === 1 ? "Đang xử lý" : "Chờ duyệt"}
          </span>
        )}
      </header>

      <ol aria-label="Tiến trình đơn hàng" className="mt-4 grid grid-cols-3 gap-2">
        {["Chờ duyệt", "Đang xử lý", "Hoàn thành"].map((label, index) => (
          <li key={label} className={`rounded-xl px-2 py-2 text-center text-[9px] font-bold ${index <= stage ? "bg-pink-100 text-pink-800 dark:bg-violet-900/40 dark:text-violet-100" : "bg-zinc-100 text-zinc-400 dark:bg-white/5 dark:text-zinc-500"}`}>
            {index < stage ? <Check className="mx-auto mb-0.5 h-3 w-3" /> : null}
            {label}
          </li>
        ))}
      </ol>

      <p className="mt-3 text-xs leading-5">{order.items.join(" · ")}</p>
      {stage === 2 ? (
        <section className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/20">
          <h3 className="flex items-center gap-1.5 text-[10px] font-extrabold text-emerald-800 dark:text-emerald-200">
            <PackageCheck className="h-4 w-4" /> Giao hàng thành công
          </h3>
          {visibleCredentials.length > 0 ? (
            <dl className="mt-2 space-y-2">
              {visibleCredentials.map(({ label, value }) => (
                <div key={label} className="flex items-center gap-2 rounded-lg bg-white/70 p-2 dark:bg-black/10">
                  <div className="min-w-0 flex-1">
                    <dt className="text-[9px] font-bold text-zinc-500">{label}</dt>
                    <dd className="break-all font-mono text-[10px] text-emerald-950 dark:text-emerald-100">{value}</dd>
                  </div>
                  <button type="button" onClick={() => onCopy(value, label)} aria-label={`Sao chép ${label}`} className="shrink-0 rounded-lg border border-emerald-200 p-2 text-emerald-800 dark:border-emerald-800 dark:text-emerald-200">
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-2 text-[10px] leading-4 text-emerald-900 dark:text-emerald-100">
              Shop chưa nhập thông tin bàn giao cho đơn này.
            </p>
          )}
        </section>
      ) : (
        <p className="mt-3 rounded-xl bg-zinc-50 p-3 text-[10px] leading-4 text-zinc-500 dark:bg-white/5">
          {order.deliveryNote}
        </p>
      )}
    </article>
  );
}

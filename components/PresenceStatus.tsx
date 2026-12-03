"use client";

import { Moon } from "lucide-react";
import type { BookingTalent } from "@/data/sachiData";

export type PresenceStatus = "online" | "busy" | "offline";

export function getPresenceStatus(
  talent: Pick<BookingTalent, "online" | "presenceStatus">,
): PresenceStatus {
  return talent.presenceStatus ?? (talent.online ? "online" : "offline");
}

export function getPresenceLabel(status: PresenceStatus) {
  if (status === "online") return "Trực tuyến · Có thể nhận đơn";
  if (status === "busy") return "Đang bận · Có kèo chạy khách";
  return "Đang Off · Tạm nghỉ";
}

export function PresenceIndicator({
  status,
  className = "",
}: {
  status: PresenceStatus;
  className?: string;
}) {
  const label = getPresenceLabel(status);
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-white dark:bg-[#1a1725] ${className}`}
    >
      {status === "online" && <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />}
      {status === "busy" && <Moon className="h-3.5 w-3.5 fill-amber-300 text-amber-500" />}
      {status === "offline" && <span className="h-2.5 w-2.5 rounded-full border-2 border-zinc-400 bg-transparent" />}
    </span>
  );
}

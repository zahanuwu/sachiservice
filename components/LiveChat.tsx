"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { MessageCircle, Send, ShieldAlert, X } from "lucide-react";
import type { ChatStaff } from "@/data/sachiData";

type DemoRole = "customer" | "staff" | "admin";

interface ChatMessage {
  id: string;
  role: DemoRole;
  sender: string;
  text: string;
  createdAt: string;
}

interface ChatThread {
  id: string;
  staffId: string;
  staffName: string;
  customerName: string;
  messages: ChatMessage[];
}

interface LiveChatProps {
  open: boolean;
  preferredStaffId: string;
  staff?: ChatStaff[];
  onOpen: () => void;
  onClose: () => void;
}

const STORAGE_KEY = "sachi-chat-demo-v1";
const STAFF_CODES: Record<string, string> = {
  "STAFF-NANA": "nana",
  "STAFF-TICH": "tich",
};
const ADMIN_CODE = "SACHI-ADMIN";
const CUSTOMER_ID = "visitor-local";

export default function LiveChat({
  open,
  preferredStaffId,
  staff = [],
  onOpen,
  onClose,
}: LiveChatProps) {
  const [role, setRole] = useState<DemoRole>("customer");
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [activeThreadId, setActiveThreadId] = useState("");
  const [selectedStaffId, setSelectedStaffId] = useState(staff?.[0]?.id ?? "support");
  const [customerName, setCustomerName] = useState("Bạn");
  const [draft, setDraft] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed: unknown = JSON.parse(saved);
          if (!Array.isArray(parsed) || !parsed.every(isChatThread)) {
            throw new Error("Dữ liệu hội thoại đã lưu không đúng định dạng.");
          }
          setThreads(parsed);
        }
      } catch (caught) {
        console.error("Không thể tải lịch sử chat demo:", caught);
        setError("Không đọc được lịch sử chat đã lưu trên trình duyệt này.");
      } finally {
        setLoaded(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(threads));
    } catch (caught) {
      console.error("Không thể lưu lịch sử chat demo:", caught);
      window.setTimeout(
        () => setError("Không thể lưu hội thoại (có thể bộ nhớ trình duyệt đã đầy)."),
        0,
      );
    }
  }, [loaded, threads]);

  useEffect(() => {
    if (!open || !(staff ?? []).some((member) => member.id === preferredStaffId)) return;
    const timer = window.setTimeout(() => {
      setSelectedStaffId(preferredStaffId);
      setActiveThreadId(threadId(CUSTOMER_ID, preferredStaffId));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open, preferredStaffId, staff]);

  useEffect(() => {
    const handlePrefill = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (typeof detail === "string") setDraft(`Mình muốn tư vấn gói: ${detail}`);
    };
    window.addEventListener("sachi-chat-prefill", handlePrefill);
    return () => window.removeEventListener("sachi-chat-prefill", handlePrefill);
  }, []);

  const customerThreadId = threadId(CUSTOMER_ID, selectedStaffId);
  const visibleThreads = useMemo(() => {
    if (role === "admin") return threads;
    if (role === "staff") {
      const currentStaff = (staff ?? []).find(
        (staff) => staff.id === activeStaffId(accessCode),
      );
      return currentStaff
        ? threads.filter((thread) => thread.staffId === currentStaff.id)
        : [];
    }
    return threads.filter((thread) => thread.id === customerThreadId);
  }, [accessCode, customerThreadId, role, staff, threads]);

  const currentThread =
    role === "customer"
      ? threads.find((thread) => thread.id === customerThreadId)
      : visibleThreads.find((thread) => thread.id === activeThreadId) ??
        visibleThreads[0];

  const handleLogin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = accessCode.trim().toUpperCase();
    if (normalized === ADMIN_CODE) {
      setRole("admin");
      setActiveThreadId("");
      setError("");
      return;
    }
    const staffId = STAFF_CODES[normalized];
    if (staffId) {
      setRole("staff");
      setActiveThreadId("");
      setError("");
      return;
    }
    setError("Mã demo không hợp lệ.");
  };

  const sendMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;

    const staffId =
      role === "customer"
        ? selectedStaffId
        : currentThread?.staffId ?? activeStaffId(accessCode);
    if (!staffId) {
      setError("Chọn một hội thoại trước khi gửi tin nhắn.");
      return;
    }
    const assignedStaff = (staff ?? []).find((item) => item.id === staffId) ??
      (staffId === "support"
        ? { id: "support", name: "Sachi Bot", title: "Hỗ trợ chung", avatar: "☁️", online: true }
        : undefined);
    if (!assignedStaff) {
      setError("Không tìm thấy nhân viên phụ trách.");
      return;
    }
    const id =
      role === "customer"
        ? customerThreadId
        : currentThread?.id ?? threadId(CUSTOMER_ID, staffId);
    const sender =
      role === "customer"
        ? customerName.trim() || "Khách"
        : role === "admin"
          ? "Admin · Sachi"
          : assignedStaff.name;
    const message: ChatMessage = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      role,
      sender,
      text,
      createdAt: new Date().toISOString(),
    };

    setThreads((current) => {
      const existing = current.find((thread) => thread.id === id);
      const botReply: ChatMessage | null =
        role === "customer" && (staffId === "support" || !assignedStaff.online)
          ? {
              id: `${Date.now()}-bot`,
              role: "staff",
              sender: "Sachi Bot",
              text: "Sachi Bot đã nhận lời nhắn demo 💖 Nhân viên sẽ phản hồi khi online. Không gửi mật khẩu hoặc thông tin nhạy cảm trong chat.",
              createdAt: new Date().toISOString(),
            }
          : null;
      if (existing) {
        return current.map((thread) =>
          thread.id === id
            ? { ...thread, messages: [...thread.messages, message, ...(botReply ? [botReply] : [])] }
            : thread,
        );
      }
      return [
        ...current,
        {
          id,
          staffId,
          staffName: assignedStaff.name,
          customerName: customerName.trim() || "Khách",
          messages: [message, ...(botReply ? [botReply] : [])],
        },
      ];
    });
    setActiveThreadId(id);
    setDraft("");
    setError("");
  };

  const threadLabel = (thread: ChatThread) =>
    `${thread.customerName} · ${thread.staffName}`;

  if (!open) {
    return (
      <button
        onClick={onOpen}
        aria-label="Mở Live Chat"
        className="fixed bottom-20 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-pink-600 text-white shadow-xl shadow-pink-800/25 transition hover:-translate-y-1 hover:bg-pink-700 dark:bg-violet-600 md:bottom-6"
      >
        <MessageCircle className="h-6 w-6" />
        <span className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-400" />
      </button>
    );
  }

  return (
    <aside className="fixed bottom-20 right-3 z-[90] flex h-[min(650px,calc(100dvh-7rem))] w-[min(390px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-3xl border border-pink-200 bg-white shadow-2xl shadow-fuchsia-950/20 dark:border-violet-800 dark:bg-[#1b1730] md:bottom-5 md:right-5">
      <header className="flex items-center justify-between bg-gradient-to-r from-pink-600 to-rose-500 px-4 py-3 text-white dark:from-violet-700 dark:to-indigo-700">
        <div className="flex items-center gap-2">
          <MessageCircle className="h-4 w-4" />
          <div>
            <p className="text-sm font-extrabold">Sachi Live Chat</p>
            <p className="text-[9px] text-white/75">Bản demo · lưu trên thiết bị này</p>
          </div>
        </div>
        <button onClick={onClose} aria-label="Đóng Live Chat" className="rounded-full p-1.5 hover:bg-white/15">
          <X className="h-4 w-4" />
        </button>
      </header>

      <div className="flex flex-1 flex-col overflow-hidden p-3">
        <div className="mb-3 flex gap-1 rounded-xl bg-pink-50 p-1 dark:bg-white/5">
          {(["customer", "staff", "admin"] as const).map((nextRole) => (
            <button
              key={nextRole}
              onClick={() => {
                setRole(nextRole);
                setError("");
              }}
              className={`flex-1 rounded-lg px-2 py-1.5 text-[10px] font-bold ${
                role === nextRole
                  ? "bg-white text-pink-700 shadow-sm dark:bg-violet-500 dark:text-white"
                  : "text-zinc-500 dark:text-zinc-400"
              }`}
            >
              {nextRole === "customer" ? "Khách" : nextRole === "staff" ? "Nhân viên" : "Admin"}
            </button>
          ))}
        </div>

        {role === "customer" ? (
          <div className="mb-3 space-y-2">
            <input
              aria-label="Tên hiển thị trong chat"
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              placeholder="Tên của bạn"
              className="w-full rounded-xl border border-pink-100 bg-white px-3 py-2 text-xs outline-none focus:border-pink-400 dark:border-violet-900 dark:bg-[#12101c]"
            />
            <div className="flex gap-2">
              <button
                onClick={() => setSelectedStaffId("support")}
                className={`rounded-full px-3 py-1.5 text-[10px] font-bold ${selectedStaffId === "support" ? "bg-pink-600 text-white dark:bg-violet-600" : "bg-pink-50 dark:bg-white/5"}`}
              >
                Hỗ trợ chung
              </button>
              {(staff ?? []).map((member) => (
                <button
                  key={member.id}
                  onClick={() => setSelectedStaffId(member.id)}
                  className={`rounded-full px-3 py-1.5 text-[10px] font-bold ${selectedStaffId === member.id ? "bg-pink-600 text-white dark:bg-violet-600" : "bg-pink-50 dark:bg-white/5"}`}
                >
                  {member.name}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mb-3 space-y-2">
            <form onSubmit={handleLogin} className="flex gap-2">
              <input
                value={accessCode}
                onChange={(event) => setAccessCode(event.target.value)}
                placeholder={role === "staff" ? "STAFF-NANA / STAFF-TICH" : "SACHI-ADMIN"}
                className="min-w-0 flex-1 rounded-xl border border-pink-100 bg-white px-3 py-2 text-[10px] outline-none dark:border-violet-900 dark:bg-[#12101c]"
              />
              <button className="rounded-xl bg-zinc-900 px-3 text-[10px] font-bold text-white dark:bg-violet-600">
                Vào
              </button>
            </form>
            {role === "staff" && visibleThreads.length > 0 && (
              <select
                value={currentThread?.id ?? ""}
                onChange={(event) => setActiveThreadId(event.target.value)}
                className="w-full rounded-xl border border-pink-100 bg-white px-3 py-2 text-[10px] dark:border-violet-900 dark:bg-[#12101c]"
              >
                {visibleThreads.map((thread) => (
                  <option key={thread.id} value={thread.id}>{threadLabel(thread)}</option>
                ))}
              </select>
            )}
            {role === "admin" && visibleThreads.length > 0 && (
              <select
                value={currentThread?.id ?? ""}
                onChange={(event) => setActiveThreadId(event.target.value)}
                className="w-full rounded-xl border border-pink-100 bg-white px-3 py-2 text-[10px] dark:border-violet-900 dark:bg-[#12101c]"
              >
                {visibleThreads.map((thread) => (
                  <option key={thread.id} value={thread.id}>{threadLabel(thread)}</option>
                ))}
              </select>
            )}
          </div>
        )}

        {role !== "customer" && (
          <div className="mb-2 flex gap-1.5 rounded-lg bg-amber-50 p-2 text-[9px] leading-4 text-amber-800 dark:bg-amber-950/20 dark:text-amber-200">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
            {role === "staff"
              ? "Demo: nhân viên chỉ thấy hội thoại được gán cho mình. Không có dữ liệu đơn hàng/doanh thu."
              : "Demo: quyền admin chỉ là giao diện cục bộ, không có xác thực máy chủ."}
          </div>
        )}

        <div className="flex-1 space-y-2 overflow-y-auto rounded-2xl bg-zinc-50 p-3 dark:bg-[#12101c]">
          {currentThread?.messages.map((message) => (
            <div key={message.id} className={`flex ${message.role === role ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-[11px] leading-5 ${message.role === role ? "bg-pink-600 text-white dark:bg-violet-600" : "bg-white text-zinc-700 shadow-sm dark:bg-white/10 dark:text-zinc-100"}`}>
                {role !== "customer" && <p className="mb-0.5 text-[9px] font-extrabold opacity-70">{message.sender}</p>}
                <p>{message.text}</p>
                <time className="mt-1 block text-right text-[8px] opacity-60">{new Date(message.createdAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}</time>
              </div>
            </div>
          ))}
          {!currentThread?.messages.length && (
            <div className="flex h-full flex-col items-center justify-center px-5 text-center text-zinc-400">
              <MessageCircle className="mb-2 h-7 w-7 opacity-40" />
              <p className="text-[10px]">Chưa có tin nhắn. Để lại lời nhắn, Sachi sẽ hồi âm nhé.</p>
            </div>
          )}
        </div>

        {error && <p role="alert" className="mt-2 text-[10px] font-semibold text-rose-600">{error}</p>}
        <form onSubmit={sendMessage} className="mt-2 flex gap-2">
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Nhập tin nhắn..."
            className="min-w-0 flex-1 rounded-xl border border-pink-100 bg-white px-3 py-2.5 text-xs outline-none focus:border-pink-400 dark:border-violet-900 dark:bg-[#12101c]"
          />
          <button aria-label="Gửi tin nhắn" className="rounded-xl bg-pink-600 px-3 text-white dark:bg-violet-600">
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </aside>
  );
}

function threadId(customerId: string, staffId: string) {
  return `${customerId}:${staffId}`;
}

function activeStaffId(code: string) {
  return STAFF_CODES[code.trim().toUpperCase()] ?? "";
}

function isChatThread(value: unknown): value is ChatThread {
  if (typeof value !== "object" || value === null) return false;
  const thread = value as Partial<ChatThread>;
  return (
    typeof thread.id === "string" &&
    typeof thread.staffId === "string" &&
    typeof thread.staffName === "string" &&
    typeof thread.customerName === "string" &&
    Array.isArray(thread.messages) &&
    thread.messages.every(isChatMessage)
  );
}

function isChatMessage(value: unknown): value is ChatMessage {
  if (typeof value !== "object" || value === null) return false;
  const message = value as Partial<ChatMessage>;
  return (
    typeof message.id === "string" &&
    (message.role === "customer" || message.role === "staff" || message.role === "admin") &&
    typeof message.sender === "string" &&
    typeof message.text === "string" &&
    typeof message.createdAt === "string"
  );
}

"use client";

import { useState, type FormEvent } from "react";
import { Crown, LogOut, Moon, Sun, UserRound, Wrench, X } from "lucide-react";
import OrderTrackingCard from "@/components/OrderTrackingCard";
import type { StoreOrder } from "@/components/storefrontTypes";
import type { AuthenticatedUser } from "@/lib/auth/types";
import { adminLoginEmail, supabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";
import { isDiscordId } from "@/lib/discord/identity";

type AuthMode = "login" | "register" | "admin-pin";

interface AuthDialogProps {
  open: boolean;
  user: AuthenticatedUser | null;
  onClose: () => void;
  onRefreshUser: () => Promise<AuthenticatedUser | null>;
  onSignOut: () => Promise<void>;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  orders: StoreOrder[];
  onCopy: (value: string, label: string) => void;
  discordId: string;
  onDiscordIdChange: (value: string) => void;
}

const roleDetails = {
  admin: {
    label: "👑 Admin",
    className: "bg-pink-100 text-pink-800 dark:bg-pink-950/50 dark:text-pink-200",
    icon: Crown,
  },
  staff: {
    label: "🛠️ Nhân viên",
    className: "bg-violet-100 text-violet-800 dark:bg-violet-950/50 dark:text-violet-200",
    icon: Wrench,
  },
  customer: {
    label: "🌸 Thành viên",
    className: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-200",
    icon: UserRound,
  },
} as const;

export default function AuthDialog({
  open,
  user,
  onClose,
  onRefreshUser,
  onSignOut,
  darkMode,
  onToggleDarkMode,
  orders,
  onCopy,
  discordId,
  onDiscordIdChange,
}: AuthDialogProps) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);
  const [orderLookupDraft, setOrderLookupDraft] = useState("");
  const [searchedOrderId, setSearchedOrderId] = useState("");

  if (!open) return null;

  const changeMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError("");
    setNotice("");
    setPassword("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setPending(true);

    try {
      if (!supabaseConfigured) {
        throw new Error("Chưa cấu hình Supabase. Hãy xem hướng dẫn trong README.");
      }

      const supabase = createClient();
      const loginEmail = mode === "admin-pin" ? adminLoginEmail : email.trim();
      if (mode === "admin-pin" && !loginEmail) {
        throw new Error("Chưa cấu hình email Admin chính xác trong NEXT_PUBLIC_ADMIN_EMAIL.");
      }

      const result =
        mode === "register"
          ? await supabase.auth.signUp({
              email: loginEmail,
              password,
              options: { data: { display_name: displayName.trim() } },
            })
          : await supabase.auth.signInWithPassword({
              email: loginEmail,
              password,
            });

      if (result.error) throw result.error;

      if (mode === "register" && !result.data.session) {
        setNotice("Đăng ký thành công. Hãy xác nhận email trước khi đăng nhập.");
        setPending(false);
        return;
      }

      const account = await onRefreshUser();
      if (!account) {
        throw new Error("Chưa tải được hồ sơ tài khoản. Hãy kiểm tra cấu hình Supabase và migration.");
      }

      if (mode === "admin-pin" && account.role !== "admin") {
        const { error: signOutError } = await supabase.auth.signOut();
        if (signOutError) throw signOutError;
        await onRefreshUser();
        throw new Error("Tài khoản này chưa được cấp vai trò Admin.");
      }

      setPassword("");
      onClose();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Không thể hoàn tất đăng nhập. Vui lòng thử lại.",
      );
    } finally {
      setPending(false);
    }
  };

  const handleSignOut = async () => {
    setError("");
    setPending(true);
    try {
      await onSignOut();
      onClose();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Không thể đăng xuất. Vui lòng thử lại.",
      );
    } finally {
      setPending(false);
    }
  };

  const role = user ? roleDetails[user.role] : null;
  const RoleIcon = role?.icon;
  const ownOrders = user
    ? orders.filter((order) => order.customerUserId === user.id)
    : [];
  const searchedOrder = orders.find(
    (order) => order.id.toLowerCase() === searchedOrderId.trim().toLowerCase(),
  );
  const profileOrders = searchedOrderId
    ? searchedOrder
      ? [searchedOrder]
      : []
    : ownOrders;

  return (
    <div
      className="fixed inset-0 z-[150] flex items-end justify-center bg-zinc-950/55 p-0  sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-dialog-title"
        className="stream-panel max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-[2rem] bg-white p-5 shadow-2xl dark:bg-[#1a1725] sm:rounded-[2rem] sm:p-6"
      >
        <header className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[9px] font-black tracking-[0.18em] text-pink-600 dark:text-violet-300">
              SACHI SERVICE ACCOUNT
            </p>
            <h2 id="account-dialog-title" className="mt-1 text-lg font-black">
              {user ? "Hồ sơ tài khoản" : mode === "register" ? "Tạo tài khoản" : "Đăng nhập"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-full p-2 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
<p className="mt-3 text-center text-[11px] font-semibold text-zinc-400">Hoặc nhanh hơn với Discord</p><button type="button" onClick={() => { window.location.href = "/api/auth/discord/login?returnTo=%2Fpreview"; }} className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#5865F2] px-4 py-3 text-xs font-bold text-white shadow-md hover:bg-[#4752C4] active:scale-98">Đăng ký / Đăng nhập bằng Discord</button>
        </header>

        {user && role && RoleIcon ? (
          <div className="mt-5 space-y-4">
            <div className="flex items-center gap-3 rounded-2xl border border-pink-100 p-4 dark:border-violet-900/50">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-pink-200 to-violet-200 text-lg font-black text-zinc-800 dark:from-violet-900 dark:to-pink-900 dark:text-white">
                {user.displayName.trim().charAt(0).toLocaleUpperCase() || "S"}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold">{user.displayName}</p>
                <p className="truncate text-[10px] text-zinc-500">{user.email}</p>
                <span className={`mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[9px] font-extrabold ${role.className}`}>
                  <RoleIcon className="h-3 w-3" />
                  {role.label}
                </span>
              </div>
            </div>
            {user.role === "staff" && (
              <p className="rounded-xl bg-violet-50 p-3 text-[10px] leading-5 text-violet-900 dark:bg-violet-950/30 dark:text-violet-200">
                Quyền nhân viên: đăng bài trên hồ sơ được gán và cập nhật trạng thái đơn demo.
              </p>
            )}
            <section className="space-y-2 rounded-xl border border-pink-100 p-3 dark:border-violet-900/50">
              <label htmlFor="profile-discord-id" className="block text-xs font-extrabold">Discord ID · 17–20 chữ số</label>
              <input
                id="profile-discord-id"
                inputMode="numeric"
                maxLength={20}
                value={discordId}
                onChange={(event) => onDiscordIdChange(event.target.value.replace(/\D/g, "").slice(0, 20))}
                placeholder="000000000000000000"
                aria-invalid={Boolean(discordId) && !isDiscordId(discordId)}
                className="w-full rounded-xl border border-pink-200 bg-transparent px-3 py-2.5 text-xs outline-none focus:border-pink-500 dark:border-violet-800"
              />
              <p className="text-[9px] leading-4 text-zinc-500">Bật Chế độ nhà phát triển trong Discord → bấm chuột phải/nhấn giữ Avatar → Sao chép ID người dùng. Lưu trên thiết bị này để gắn với yêu cầu tiếp theo.</p>
            </section>
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-pressed={darkMode}
              className="flex w-full items-center justify-between rounded-xl border border-pink-200 px-3 py-3 text-xs font-bold dark:border-violet-800"
            >
              <span className="inline-flex items-center gap-2">
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                {darkMode ? "Chuyển sang chế độ Sáng" : "Chuyển sang chế độ Tối"}
              </span>
              <span aria-hidden="true">{darkMode ? "☀️" : "🌙"}</span>
            </button>
<p className="mt-3 text-center text-[11px] font-semibold text-zinc-400">Hoặc nhanh hơn với Discord</p><button type="button" onClick={() => { window.location.href = "/api/auth/discord/login?returnTo=%2Fpreview"; }} className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#5865F2] px-4 py-3 text-xs font-bold text-white shadow-md hover:bg-[#4752C4] active:scale-98">Đăng ký / Đăng nhập bằng Discord</button>
            <section className="space-y-3 rounded-xl border border-pink-100 p-3 dark:border-violet-900/50">
              <div>
                <h3 className="text-xs font-extrabold">Đơn hàng của tôi</h3>
                <p className="mt-1 text-[9px] leading-4 text-zinc-500">Tra cứu bằng mã đơn. Mã đơn hoạt động như mã truy cập; chỉ chia sẻ với người mua.</p>
              </div>
              <form onSubmit={(event) => { event.preventDefault(); setSearchedOrderId(orderLookupDraft.trim()); }} className="flex gap-2">
                <input value={orderLookupDraft} onChange={(event) => setOrderLookupDraft(event.target.value)} placeholder="Nhập mã đơn hàng" aria-label="Tra cứu đơn hàng trong hồ sơ" className="min-w-0 flex-1 rounded-xl border border-pink-200 bg-transparent px-3 py-2 text-[10px] dark:border-violet-800" />
                <button type="submit" className="kawaii-button-primary px-3 py-2 text-[9px]">Tra cứu</button>
<p className="mt-3 text-center text-[11px] font-semibold text-zinc-400">Hoặc nhanh hơn với Discord</p><button type="button" onClick={() => { window.location.href = "/api/auth/discord/login?returnTo=%2Fpreview"; }} className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#5865F2] px-4 py-3 text-xs font-bold text-white shadow-md hover:bg-[#4752C4] active:scale-98">Đăng ký / Đăng nhập bằng Discord</button>
<p className="mt-3 text-center text-[11px] font-semibold text-zinc-400">Hoặc nhanh hơn với Discord</p><button type="button" onClick={() => { window.location.href = "/api/auth/discord/login?returnTo=%2Fpreview"; }} className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#5865F2] px-4 py-3 text-xs font-bold text-white shadow-md hover:bg-[#4752C4] active:scale-98">Đăng ký / Đăng nhập bằng Discord</button>
              </form>
              {searchedOrderId && !searchedOrder && <p role="status" className="text-[10px] text-rose-600">Không tìm thấy mã đơn trên thiết bị này.</p>}
              {searchedOrderId && searchedOrder && searchedOrder.customerUserId && searchedOrder.customerUserId !== user.id && (
                <p className="text-[9px] text-amber-700 dark:text-amber-300">Đơn này không gắn với tài khoản hiện tại; đang tra cứu bằng mã đơn.</p>
              )}
              {profileOrders.length > 0 ? (
                <div className="space-y-2">
                  {profileOrders.map((order) => <OrderTrackingCard key={order.id} order={order} onCopy={onCopy} />)}
                  {searchedOrderId && <button type="button" onClick={() => { setSearchedOrderId(""); setOrderLookupDraft(""); }} className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-[10px] font-bold dark:border-zinc-700">Quay lại đơn của tôi</button>
<p className="mt-3 text-center text-[11px] font-semibold text-zinc-400">Hoặc nhanh hơn với Discord</p><button type="button" onClick={() => { window.location.href = "/api/auth/discord/login?returnTo=%2Fpreview"; }} className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#5865F2] px-4 py-3 text-xs font-bold text-white shadow-md hover:bg-[#4752C4] active:scale-98">Đăng ký / Đăng nhập bằng Discord</button>}
                </div>
              ) : !searchedOrderId ? (
                <p className="text-[10px] text-zinc-500">Chưa có đơn gắn với tài khoản này trên thiết bị hiện tại.</p>
              ) : null}
            </section>
            <div className="rounded-xl bg-pink-50 p-3 text-[10px] leading-5 text-pink-900 dark:bg-violet-950/30 dark:text-violet-200">
              <p className="font-extrabold">📲 Cài Sachi Service làm App trên điện thoại</p>
              <p>Safari: Chia sẻ → Thêm vào Màn hình chính · Chrome: ⋮ → Cài đặt ứng dụng.</p>
            </div>
            {error && <p role="alert" className="text-xs font-semibold text-rose-600">{error}</p>}
            <button
              type="button"
              onClick={handleSignOut}
              disabled={pending}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-pink-200 px-4 py-3 text-xs font-bold text-pink-700 disabled:opacity-50 dark:border-violet-800 dark:text-violet-200"
            >
              <LogOut className="h-4 w-4" />
              {pending ? "Đang đăng xuất..." : "Đăng xuất"}
            </button>
<p className="mt-3 text-center text-[11px] font-semibold text-zinc-400">Hoặc nhanh hơn với Discord</p><button type="button" onClick={() => { window.location.href = "/api/auth/discord/login?returnTo=%2Fpreview"; }} className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#5865F2] px-4 py-3 text-xs font-bold text-white shadow-md hover:bg-[#4752C4] active:scale-98">Đăng ký / Đăng nhập bằng Discord</button>
          </div>
        ) : (
          <>
            {!supabaseConfigured && (
              <p role="status" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[10px] leading-5 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200">
                Supabase chưa được cấu hình. Hãy khai báo URL và publishable key trong `.env.local`.
              </p>
            )}
            <form onSubmit={handleSubmit} className="mt-5 space-y-3">
              {mode === "register" && (
                <label className="block text-[10px] font-bold">
                  Tên hiển thị
                  <input
                    required
                    minLength={2}
                    maxLength={60}
                    autoComplete="name"
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    className="mt-1 w-full rounded-xl border border-pink-200 bg-transparent px-3 py-3 text-xs dark:border-violet-900"
                  />
                </label>
              )}
              {mode !== "admin-pin" && (
                <label className="block text-[10px] font-bold">
                  Email
                  <input
                    required
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="mt-1 w-full rounded-xl border border-pink-200 bg-transparent px-3 py-3 text-xs dark:border-violet-900"
                  />
                </label>
              )}
              {mode === "admin-pin" && (
                <p className="rounded-xl bg-pink-50 p-3 text-[10px] leading-5 text-pink-900 dark:bg-violet-950/30 dark:text-violet-200">
                  Đăng nhập bằng mật khẩu tài khoản Admin{" "}
                  <strong>{adminLoginEmail || "(chưa cấu hình email Admin)"}</strong>.
                  Không có mã PIN mặc định.
                </p>
              )}
              <label className="block text-[10px] font-bold">
                {mode === "admin-pin" ? "PIN / mật khẩu Admin (tối thiểu 8 ký tự)" : "Mật khẩu"}
                <input
                  required
                  minLength={mode === "admin-pin" || mode === "register" ? 8 : 1}
                  type="password"
                  autoComplete={mode === "register" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="mt-1 w-full rounded-xl border border-pink-200 bg-transparent px-3 py-3 text-xs dark:border-violet-900"
                />
              </label>
              {error && <p role="alert" className="text-xs font-semibold text-rose-600">{error}</p>}
              {notice && <p role="status" className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">{notice}</p>}
              <button
                type="submit"
                disabled={pending || !supabaseConfigured}
                className="kawaii-button-primary w-full py-3 text-xs disabled:cursor-not-allowed disabled:opacity-50"
              >
                {pending
                  ? "Đang xử lý..."
                  : mode === "register"
                    ? "Đăng ký"
                    : mode === "admin-pin"
                      ? "Đăng nhập Admin"
                      : "Đăng nhập"}
              </button>
<p className="mt-3 text-center text-[11px] font-semibold text-zinc-400">Hoặc nhanh hơn với Discord</p><button type="button" onClick={() => { window.location.href = "/api/auth/discord/login?returnTo=%2Fpreview"; }} className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#5865F2] px-4 py-3 text-xs font-bold text-white shadow-md hover:bg-[#4752C4] active:scale-98">Đăng ký / Đăng nhập bằng Discord</button>
<p className="mt-3 text-center text-[11px] font-semibold text-zinc-400">Hoặc nhanh hơn với Discord</p><button type="button" onClick={() => { window.location.href = "/api/auth/discord/login?returnTo=%2Fpreview"; }} className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#5865F2] px-4 py-3 text-xs font-bold text-white shadow-md hover:bg-[#4752C4] active:scale-98">Đăng ký / Đăng nhập bằng Discord</button>
            </form>
<p className="mt-3 text-center text-[11px] font-semibold text-zinc-400">Hoặc nhanh hơn với Discord</p><button type="button" onClick={() => { window.location.href = "/api/auth/discord/login?returnTo=%2Fpreview"; }} className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#5865F2] px-4 py-3 text-xs font-bold text-white shadow-md hover:bg-[#4752C4] active:scale-98">Đăng ký / Đăng nhập bằng Discord</button>

            <div className="mt-4 flex flex-wrap justify-between gap-2 text-[10px]">
              {mode === "register" ? (
                <button type="button" onClick={() => changeMode("login")} className="font-bold text-pink-700 dark:text-violet-200">
                  Đã có tài khoản? Đăng nhập
                </button>
<p className="mt-3 text-center text-[11px] font-semibold text-zinc-400">Hoặc nhanh hơn với Discord</p><button type="button" onClick={() => { window.location.href = "/api/auth/discord/login?returnTo=%2Fpreview"; }} className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#5865F2] px-4 py-3 text-xs font-bold text-white shadow-md hover:bg-[#4752C4] active:scale-98">Đăng ký / Đăng nhập bằng Discord</button>
              ) : (
                <button type="button" onClick={() => changeMode("register")} className="font-bold text-pink-700 dark:text-violet-200">
                  Tạo tài khoản khách hàng
                </button>
<p className="mt-3 text-center text-[11px] font-semibold text-zinc-400">Hoặc nhanh hơn với Discord</p><button type="button" onClick={() => { window.location.href = "/api/auth/discord/login?returnTo=%2Fpreview"; }} className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#5865F2] px-4 py-3 text-xs font-bold text-white shadow-md hover:bg-[#4752C4] active:scale-98">Đăng ký / Đăng nhập bằng Discord</button>
              )}
              {mode !== "admin-pin" && (
                <button type="button" onClick={() => changeMode("admin-pin")} className="font-bold text-violet-700 dark:text-violet-200">
                  Đăng nhập Admin (Mã PIN)
                </button>
<p className="mt-3 text-center text-[11px] font-semibold text-zinc-400">Hoặc nhanh hơn với Discord</p><button type="button" onClick={() => { window.location.href = "/api/auth/discord/login?returnTo=%2Fpreview"; }} className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#5865F2] px-4 py-3 text-xs font-bold text-white shadow-md hover:bg-[#4752C4] active:scale-98">Đăng ký / Đăng nhập bằng Discord</button>
              )}
              {mode === "admin-pin" && (
                <button type="button" onClick={() => changeMode("login")} className="font-bold text-pink-700 dark:text-violet-200">
                  Quay lại đăng nhập
                </button>
<p className="mt-3 text-center text-[11px] font-semibold text-zinc-400">Hoặc nhanh hơn với Discord</p><button type="button" onClick={() => { window.location.href = "/api/auth/discord/login?returnTo=%2Fpreview"; }} className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#5865F2] px-4 py-3 text-xs font-bold text-white shadow-md hover:bg-[#4752C4] active:scale-98">Đăng ký / Đăng nhập bằng Discord</button>
              )}
            </div>
            <p className="mt-3 text-[9px] leading-4 text-zinc-500">
              Vai trò do hồ sơ Supabase cấp; email tự chọn không thể tự nhận quyền Admin hoặc Nhân viên.
            </p>
          </>
        )}
      </section>
    </div>
  );
}

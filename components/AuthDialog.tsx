"use client";

import { useState, type FormEvent , useEffect } from "react";
import { createPortal } from "react-dom";
import { Crown, LogOut, Moon, Sun, UserRound, Wrench, X } from "lucide-react";
import OrderTrackingCard from "@/components/OrderTrackingCard";
import type { StoreOrder } from "@/components/storefrontTypes";
import type { AuthenticatedUser } from "@/lib/auth/types";
import { adminLoginEmail, supabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";
import { linkDiscordAccount } from "@/lib/discord/link";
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
  var [linkedDiscord, setLinkedDiscord] = useState<any>(null); useEffect(() => { try { const s = localStorage.getItem("sachi_linked_discord_v1"); if (s) setLinkedDiscord(JSON.parse(s)); } catch {} }, []); var clearLinkedDiscord = () => { setLinkedDiscord(null); try { localStorage.removeItem("sachi_linked_discord_v1"); } catch {} };
  const [searchedOrderId, setSearchedOrderId] = useState("");
  const [mode, setMode] = useState<AuthMode>("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [savedDiscordProfile, setSavedDiscordProfile] = useState<{ globalName: string; username: string; avatarUrl: string } | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const syncLinkedProfile = (event?: Event) => {
        try {
          const profile =
            event instanceof CustomEvent
              ? event.detail
              : JSON.parse(localStorage.getItem("sachi_linked_discord_v1") ?? "null");
          if (profile && typeof profile.globalName === "string") {
            setLinkedDiscord(profile);
            setSavedDiscordProfile(profile);
          }
        } catch (caught) {
          console.error("Không thể đọc hồ sơ Discord đã lưu:", caught);
        }
      };
      syncLinkedProfile();
      window.addEventListener("sachi-discord-linked", syncLinkedProfile);
      window.addEventListener("storage", syncLinkedProfile);
      const cleanup = () => {
        window.removeEventListener("sachi-discord-linked", syncLinkedProfile);
        window.removeEventListener("storage", syncLinkedProfile);
      };
      try {
        const item = localStorage.getItem("sachi_linked_discord_v1");
        if (item) {
          const parsed = JSON.parse(item);
          if (parsed && typeof parsed.globalName === "string") {
            setSavedDiscordProfile(parsed);
          }
        }
      } catch {      }
      if (open && supabaseConfigured) {
        void createClient().auth.getUserIdentities().then(({ data }) => {
          const identity = data?.identities?.find((item) => item.provider === "discord");
          const raw = identity?.identity_data as Record<string, unknown> | undefined;
          if (!raw) return;
          const profile = { id: String(raw.provider_id ?? raw.sub ?? ""), username: String(raw.user_name ?? raw.username ?? ""), globalName: String(raw.full_name ?? raw.name ?? raw.user_name ?? "Discord"), avatarUrl: typeof raw.avatar_url === "string" ? raw.avatar_url : "", bannerUrl: "" };
          localStorage.setItem("sachi_linked_discord_v1", JSON.stringify(profile));
          setLinkedDiscord(profile);
          setSavedDiscordProfile({ globalName: profile.globalName, username: profile.username, avatarUrl: profile.avatarUrl });
        }).catch(() => undefined);
      }
      return cleanup;
    }
  }, [open]);

  if (!open) return null;

  const changeMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError("");
    setNotice("");
    setPassword("");
    setConfirmPassword("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");

    if (mode === "register" && password !== confirmPassword) {
      setError("Mật khẩu nhập lại không khớp.");
      return;
    }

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
              options: { data: { display_name: displayName.trim(), referral_code: referralCode.trim() } },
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
      setConfirmPassword("");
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

    return typeof document !== "undefined" ? createPortal((
    <div onClick={onClose} className="fixed inset-0 z-[220] flex items-end justify-center bg-black/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4">
      <section onClick={(e) => e.stopPropagation()} className="relative max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-white px-5 pb-7 pt-[max(0.75rem,env(safe-area-inset-top))] shadow-2xl dark:bg-zinc-950 sm:h-auto sm:max-h-[90vh] sm:rounded-3xl sm:border sm:border-pink-200/80 sm:p-6 sm:dark:border-zinc-800"><div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-zinc-200 dark:bg-zinc-800 sm:hidden" />
        <div className="mb-4 flex items-center justify-between gap-2">
          <p className="text-[10px] font-extrabold tracking-widest text-pink-500">SACHI SERVICE ACCOUNT</p>
          <button type="button" onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-100 text-base font-bold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">×</button>
        </div>

        {user ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-pink-200/80 bg-pink-50/70 px-4 py-3.5 text-sm dark:border-zinc-800 dark:bg-zinc-900">
              <p className="font-black text-base text-zinc-900 dark:text-white">{user.displayName || user.email}</p>
              <p className="text-xs text-zinc-500">{user.email}</p>
            </div>

            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 dark:border-indigo-900/40 dark:bg-indigo-950/20">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-extrabold text-indigo-900 dark:text-indigo-200">Liên kết hồ sơ Discord</p>
                  <p className="text-[11px] text-zinc-500">{linkedDiscord ? `Đã liên kết: ${linkedDiscord.globalName}` : "Liên kết để tự động xem thử Decor"}</p>
                </div>
                <button type="button" onClick={async () => { try { const result = await linkDiscordAccount(); if (result.error) setError(result.error.message); } catch (error) { setError(error instanceof Error ? error.message : "Không thể liên kết Discord."); } }} className="shrink-0 rounded-xl bg-[#5865F2] px-3.5 py-2 text-xs font-extrabold text-white shadow">{linkedDiscord ? "Đổi acc" : "Liên kết 1 chạm"}</button>
              </div>
              <div className="mt-3 flex gap-2">
                <input value={discordId} onChange={(e) => onDiscordIdChange(e.target.value)} placeholder="Hoặc nhập Discord ID (18 số)" className="min-w-0 flex-1 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-900" />
                <button type="button" onClick={async () => { if (!discordId.trim()) return; try { const r = await fetch(`/api/discord-profile?id=${encodeURIComponent(discordId.trim())}`); const d = await r.json(); if (r.ok) { localStorage.setItem("sachi_linked_discord_v1", JSON.stringify(d)); setLinkedDiscord(d); setNotice("Đã liên kết Discord thành công!"); } else setError(d.error || "ID không hợp lệ"); } catch { setError("Lỗi kết nối"); } }} className="rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-extrabold text-white dark:bg-white dark:text-zinc-900">Lưu ID</button>
              </div>
            </div>

            {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600">{error}</p>}
            {notice && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">{notice}</p>}

            <button type="button" onClick={handleSignOut} disabled={pending} className="w-full rounded-2xl border border-rose-200 bg-rose-50 py-3 text-xs font-extrabold text-rose-600">Đăng xuất</button>
          </div>
        ) : (
          <>
            {mode !== "admin-pin" && (
              <div className="mb-4 grid grid-cols-2 gap-1 rounded-2xl bg-[#FCEFF4] p.1 dark:bg-zinc-900">
                <button type="button" onClick={() => changeMode("login")} className={mode === "login" ? "rounded-xl py-2.5 text-xs font-extrabold transition bg-white text-[#5C2338] shadow-sm dark:bg-zinc-800 dark:text-white" : "rounded-xl py-2.5 text-xs font-extrabold transition text-zinc-500 dark:text-zinc-400"}>Đăng nhập</button>
                <button type="button" onClick={() => changeMode("register")} className={mode === "register" ? "rounded-xl py-2.5 text-xs font-extrabold transition bg-white text-[#5C2338] shadow-sm dark:bg-zinc-800 dark:text-white" : "rounded-xl py-2.5 text-xs font-extrabold transition text-zinc-500 dark:text-zinc-400"}>Đăng ký</button>
              </div>
            )}

            <h2 className="text-2xl font-black text-zinc-900 dark:text-white">{mode === "register" ? "Tạo tài khoản" : mode === "admin-pin" ? "Đăng nhập Admin (Mã PIN)" : "Đăng nhập"}</h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{mode === "register" ? "Tạo tài khoản để mua hàng, nạp ví và theo dõi đơn." : "Tiếp tục với tài khoản Sachi Service của bạn."}</p>

            {mode !== "admin-pin" && (
              <div className="mt-4 space-y-2.5">
                {linkedDiscord && (
                  <div className="space-y-1.5">
                    <button type="button" onClick={async () => { try { const result = await linkDiscordAccount(); if (result.error) setError(result.error.message); } catch (error) { setError(error instanceof Error ? error.message : "Không thể liên kết Discord."); } }} className="flex w-full items-center justify-between gap-3 rounded-2xl border border-pink-200 bg-[#FFF5F9] px-3.5 py-2.5 text-left shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                      <div className="flex min-w-0 items-center gap-2.5">
                        {linkedDiscord.avatarUrl ? <img src={linkedDiscord.avatarUrl} alt="" className="h-9 w-9 rounded-full object-cover" /> : <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#5865F2] text-sm text-white">🐰</span>}
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-zinc-900 dark:text-white">Tiếp tục với {linkedDiscord.globalName}</p>
                          <p className="text-[11px] text-zinc-500">qua Discord</p>
                        </div>
                      </div>
                      <span className="text-sm font-bold text-zinc-500">→</span>
                    </button>
                    <button type="button" onClick={clearLinkedDiscord} className="block w-full text-center text-[11px] font-semibold text-zinc-500 hover:text-pink-600">Không phải bạn? Dung tài khoản khác</button>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <button type="button" onClick={async () => { try { const result = await linkDiscordAccount(); if (result.error) setError(result.error.message); } catch (error) { setError(error instanceof Error ? error.message : "Không thể liên kết Discord."); } }} className="flex items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-white py-2.5 text-xs font-extrabold text-zinc-800 shadow-sm hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[c5865F2] text-[10px] font-black text-white">D</span>
                    <span>Discord</span>
                  </button>
                  <button type="button" onClick={async () => { if (!supabaseConfigured) { setError("Chưa cấu hình Supabase"); return; } const supabase = createClient(); await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin } }); }} className="flex items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-white py-2.5 text-xs font-extrabold text-zinc-800 shadow-sm hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-black text-white">G</span>
                    <span>Google</span>
                  </button>
                </div>

                <div className="relative flex items-center py-1">
                  <div className="flex-1 border-t border-zinc-200 dark:border-zinc-800" />
                  <span className="px-3 text-[11px] font-semibold text-zinc-400">{mode === "register" ? "hoặc nhập thông tin" : "hoặc dùng email"}</span>
                  <div className="flex-1 border-t border-zinc-200 dark:border-zinc-800" />
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-3 space-y-3">
              {mode === "register" && (
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  Họ và tên *
                  <input required minLength={2} maxLength={60} value={displayName} onChange={(e)=>setDisplayName(e.target.value)} placeholder="Nguyễn Văn A" className="mt-1 w-full rounded-2xl border border-pink-200 bg-zinc-50 px-3.5 py-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900" />
                </label>
              )}

              {mode !== "admin-pin" && (
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  Email *
                  <input required type="email" value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="name@example.com" className="mt-1 w-full rounded-2xl border border-pink-200 bg-zinc-50 px-3.5 py-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900" />
                </label>
              )}

              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                {mode === "admin-pin" ? "Mã PIN Quản trị *" : "Mật khẩu *"}
                <input required minLength={4} type="password" value={password} onChange={(e)=>setPassword(e.target.value)} placeholder="• • • • • • • •" className="mt-1 w-full rounded-2xl border border-pink-200 bg-zinc-50 px-3.5 py-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900" />
              </label>

              {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600">{error}</p>}
              {notice && <p role="status" className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">{notice}</p>}

              <button type="submit" disabled={pending} className="kawaii-button wide-cta w-full py-3 text-xs font-extrabold tracking-wider">
              {pending ? "Đang xử lý..." : mode === "register" ? "TẠO TÀI KHOẢN" : "ĐĂNG NHẬP"}
              </button>
            </form>

            <div className="mt-4 flex items-center justify-between gap-2 text-xs">
              <span className="text-zinc-400">Sachi Service Account</span>
              {mode !== "admin-pin" ? (
                <button type="button" onClick={() => changeMode("admin-pin")} className="font-bold text-pink-600 hover:underline">Đăng nhập Admin (Mã PIN)</button>
              ) : (
                <button type="button" onClick={() => changeMode("login")} className="font-bold text-pink-600 hover:underline">Quay lại đăng nhập</button>
              )}
            </div>
          </>
        )}
      </section>
    </div>), document.body) : null;
}






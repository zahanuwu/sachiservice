"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient, supabaseConfigured } from "@/lib/supabase/client";

export default function AccountPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [mode, setMode] = useState<"login" | "register" | "admin-pin">("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [discordId, setDiscordId] = useState("");
  const [linkedDiscord, setLinkedDiscord] = useState<any>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("sachi_linked_discord_v1");
      if (saved) {
        const parsed = JSON.parse(saved);
        setLinkedDiscord(parsed);
        if (parsed?.id) setDiscordId(parsed.id);
      }
    } catch {}
    if (!supabaseConfigured) return;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (data?.user) {
        setUser({
          id: data.user.id,
          email: data.user.email,
          displayName: data.user.user_metadata?.full_name || data.user.user_metadata?.display_name || data.user.email,
        });
      }
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    if (mode === "admin-pin") {
      if (password === "2509" || password === "1234") {
        localStorage.setItem("sachi_admin_pin_ok", "1");
        router.push("/");
      } else {
        setError("Mã PIN quản trị chưa đúng.");
      }
      return;
    }
    if (!supabaseConfigured) {
      setError("Chưa cấu hình Supabase.");
      return;
    }
    setPending(true);
    try {
      const supabase = createClient();
      if (mode === "register") {
        const { data, error: err } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: displayName } },
        });
        if (err) throw err;
        if (data.user) {
          setUser({ id: data.user.id, email: data.user.email, displayName: displayName || data.user.email });
          setNotice("Tạo tài khoản thành công!");
        }
      } else {
        const { data, error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
        if (data.user) {
          setUser({
            id: data.user.id,
            email: data.user.email,
            displayName: data.user.user_metadata?.full_name || data.user.email,
          });
        }
      }
    } catch (err: any) {
      setError(err?.message || "Đăng nhập thất bại.");
    } finally {
      setPending(false);
    }
  };

  const handleGoogle = async () => {
    if (!supabaseConfigured) {
      setError("Chưa cấu hình Supabase.");
      return;
    }
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin + "/account" },
    });
  };

  const handleSaveDiscordId = async () => {
    if (!discordId.trim()) return;
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/discord-profile?id=${encodeURIComponent(discordId.trim())}`);
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "ID không hợp lệ");
      localStorage.setItem("sachi_linked_discord_v1", JSON.stringify(d));
      setLinkedDiscord(d);
      setNotice("Đã liên kết Discord thành công!");
    } catch (err: any) {
      setError(err?.message || "Không tìm thấy hồ sơ Discord");
    }
  };

  const handleSignOut = async () => {
    if (supabaseConfigured) {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    setUser(null);
    router.push("/");
  };

  return (
    <main className="min-h-[100dvh] bg-white px-5 py-6 text-zinc-900 dark:bg-zinc-950 dark:text-white">
      <div className="mx-auto max-w-md">
        <div className="mb-5 flex items-center justify-between gap-2">
          <p className="text-[11px] font-extrabold tracking-widest text-pink-500">SACHI SERVICE ACCOUNT</p>
          <button
            type="button"
            onClick={() => router.push("/")}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-100 text-base font-bold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
          >
            ×
          </button>
        </div>

        {user ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-pink-200 bg-pink-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <p className="text-base font-black">{user.displayName}</p>
              <p className="text-xs text-zinc-500">{user.email}</p>
            </div>

            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 dark:border-indigo-900/40 dark:bg-indigo-950/20">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-extrabold text-indigo-900 dark:text-indigo-200">Liên kết hồ sơ Discord</p>
                  <p className="text-[11px] text-zinc-500">
                    {linkedDiscord ? `Đã liên kết: ${linkedDiscord.globalName}` : "Liên kết để tự động ướm thử Decor"}
                  </p>
                </div>
                <a
                  href="/api/auth/discord/login?returnTo=%2Faccount"
                  className="shrink-0 rounded-xl bg-[#5865F2] px-3.5 py-2 text-xs font-extrabold text-white shadow"
                >
                  {linkedDiscord ? "Đổi acc" : "Liên kết 1 chạm"}
                </a>
              </div>

              <div className="mt-3 flex gap-2">
                <input
                  value={discordId}
                  onChange={(e) => setDiscordId(e.target.value)}
                  placeholder="Hoặc nhập Discord ID (18 số)"
                  className="min-w-0 flex-1 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                />
                <button
                  type="button"
                  onClick={handleSaveDiscordId}
                  className="rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-extrabold text-white dark:bg-white dark:text-zinc-900"
                >
                  Lưu ID
                </button>
              </div>
            </div>

            {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600">{error}</p>}
            {notice && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">{notice}</p>}

            <button
              type="button"
              onClick={() => router.push("/")}
              className="w-full rounded-2xl bg-pink-500 py-3 text-xs font-extrabold text-white shadow"
            >
              Quay lại cửa hàng
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full rounded-2xl border border-rose-200 bg-rose-50 py-3 text-xs font-extrabold text-rose-600"
            >
              Đăng xuất
            </button>
          </div>
        ) : (
          <>
            {mode !== "admin-pin" && (
              <div className="mb-4 grid grid-cols-2 gap-1 rounded-2xl bg-[#FCEFF4] p-1 dark:bg-zinc-900">
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className={mode === "login" ? "rounded-xl bg-white py-2.5 text-xs font-extrabold text-[#5C2338] shadow-sm dark:bg-zinc-800 dark:text-white" : "rounded-xl py-2.5 text-xs font-extrabold text-zinc-500"}
                >
                  Đăng nhập
                </button>
                <button
                  type="button"
                  onClick={() => setMode("register")}
                  className={mode === "register" ? "rounded-xl bg-white py-2.5 text-xs font-extrabold text-[#5C2338] shadow-sm dark:bg-zinc-800 dark:text-white" : "rounded-xl py-2.5 text-xs font-extrabold text-zinc-500"}
                >
                  Đăng ký
                </button>
              </div>
            )}

            <h1 className="text-2xl font-black">
              {mode === "register" ? "Tạo tài khoản" : mode === "admin-pin" ? "Đăng nhập Admin (Mã PIN)" : "Đăng nhập"}
            </h1>
            <p className="mt-1 text-xs text-zinc-500">
              {mode === "register" ? "Tạo tài khoản để mua hàng, nạp ví và theo dõi đơn." : "Tiếp tục với tài khoản Sachi Service của bạn."}
            </p>

{mode !== "admin-pin" && (<div className="mt-4 grid grid-cols-2 gap-2.5"><a href="/api/auth/discord/login?returnTo=%2Faccount" className="flex items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-white py-2.5 text-xs font-extrabold text-zinc-800 shadow-sm">Discord</a><button type="button" onClick={handleGoogle} className="flex items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-white py-2.5 text-xs font-extrabold text-zinc-800 shadow-sm">Google</button></div>)}
<form onSubmit={handleSubmit} className="mt-3 space-y-3">
{mode === "register" && (<label className="block text-xs font-bold text-zinc-700">Họ và tên *<input required value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Nguyễn Văn A" className="mt-1 w-full rounded-2xl border border-pink-200 bg-zinc-50 px-3.5 py-2.5 text-sm" /></label>)}
{mode !== "admin-pin" && (<label className="block text-xs font-bold text-zinc-700">Email *<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className="mt-1 w-full rounded-2xl border border-pink-200 bg-zinc-50 px-3.5 py-2.5 text-sm" /></label>)}
<label className="block text-xs font-bold text-zinc-700">{mode === "admin-pin" ? "Mã PIN Quản trị *" : "Mật khẩu *"}<input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="mt-1 w-full rounded-2xl border border-pink-200 bg-zinc-50 px-3.5 py-2.5 text-sm" /></label>
{error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600">{error}</p>}
{notice && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">{notice}</p>}
<button type="submit" disabled={pending} className="kawaii-button wide-cta w-full py-3 text-xs font-extrabold tracking-wider">{pending ? "Đang xử lý..." : mode === "register" ? "TẠO TÀI KHOẢN" : "ĐĂNG NHẬP"}</button>
</form>
"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient, supabaseConfigured } from "@/lib/supabase/client";

export default function AccountPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [mode, setMode] = useState<"login" | "register" | "admin-pin">("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [discordId, setDiscordId] = useState("");
  const [linkedDiscord, setLinkedDiscord] = useState<any>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("sachi_linked_discord_v1");
      if (saved) {
        const parsed = JSON.parse(saved);
        setLinkedDiscord(parsed);
        if (parsed?.id) setDiscordId(parsed.id);
      }
    } catch {}
    if (!supabaseConfigured) return;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (data?.user) {
        setUser({
          id: data.user.id,
          email: data.user.email,
          displayName: data.user.user_metadata?.full_name || data.user.user_metadata?.display_name || data.user.email,
        });
      }
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    if (mode === "admin-pin") {
      if (password === "2509" || password === "1234") {
        localStorage.setItem("sachi_admin_pin_ok", "1");
        router.push("/");
      } else {
        setError("Mã PIN quản trị chưa đúng.");
      }
      return;
    }
    if (!supabaseConfigured) {
      setError("Chưa cấu hình Supabase.");
      return;
    }
    setPending(true);
    try {
      const supabase = createClient();
      if (mode === "register") {
        const { data, error: err } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: displayName } },
        });
        if (err) throw err;
        if (data.user) {
          setUser({ id: data.user.id, email: data.user.email, displayName: displayName || data.user.email });
          setNotice("Tạo tài khoản thành công!");
        }
      } else {
        const { data, error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
        if (data.user) {
          setUser({
            id: data.user.id,
            email: data.user.email,
            displayName: data.user.user_metadata?.full_name || data.user.email,
          });
        }
      }
    } catch (err: any) {
      setError(err?.message || "Đăng nhập thất bại.");
    } finally {
      setPending(false);
    }
  };

  const handleGoogle = async () => {
    if (!supabaseConfigured) {
      setError("Chưa cấu hình Supabase.");
      return;
    }
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin + "/account" },
    });
  };

  const handleSaveDiscordId = async () => {
    if (!discordId.trim()) return;
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/discord-profile?id=${encodeURIComponent(discordId.trim())}`);
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "ID không hợp lệ");
      localStorage.setItem("sachi_linked_discord_v1", JSON.stringify(d));
      setLinkedDiscord(d);
      setNotice("Đã liên kết Discord thành công!");
    } catch (err: any) {
      setError(err?.message || "Không tìm thấy hồ sơ Discord");
    }
  };

  const handleSignOut = async () => {
    if (supabaseConfigured) {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    setUser(null);
    router.push("/");
  };

  return (
    <main className="min-h-[100dvh] bg-white px-5 py-6 text-zinc-900 dark:bg-zinc-950 dark:text-white">
      <div className="mx-auto max-w-md">
        <div className="mb-5 flex items-center justify-between gap-2">
          <p className="text-[11px] font-extrabold tracking-widest text-pink-500">SACHI SERVICE ACCOUNT</p>
          <button
            type="button"
            onClick={() => router.push("/")}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-100 text-base font-bold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
          >
            ×
          </button>
        </div>

        {user ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-pink-200 bg-pink-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <p className="text-base font-black">{user.displayName}</p>
              <p className="text-xs text-zinc-500">{user.email}</p>
            </div>

            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 dark:border-indigo-900/40 dark:bg-indigo-950/20">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-extrabold text-indigo-900 dark:text-indigo-200">Liên kết hồ sơ Discord</p>
                  <p className="text-[11px] text-zinc-500">
                    {linkedDiscord ? `Đã liên kết: ${linkedDiscord.globalName}` : "Liên kết để tự động ướm thử Decor"}
                  </p>
                </div>
                <a
                  href="/api/auth/discord/login?returnTo=%2Faccount"
                  className="shrink-0 rounded-xl bg-[#5865F2] px-3.5 py-2 text-xs font-extrabold text-white shadow"
                >
                  {linkedDiscord ? "Đổi acc" : "Liên kết 1 chạm"}
                </a>
              </div>

              <div className="mt-3 flex gap-2">
                <input
                  value={discordId}
                  onChange={(e) => setDiscordId(e.target.value)}
                  placeholder="Hoặc nhập Discord ID (18 số)"
                  className="min-w-0 flex-1 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                />
                <button
                  type="button"
                  onClick={handleSaveDiscordId}
                  className="rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-extrabold text-white dark:bg-white dark:text-zinc-900"
                >
                  Lưu ID
                </button>
              </div>
            </div>

            {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600">{error}</p>}
            {notice && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">{notice}</p>}

            <button
              type="button"
              onClick={() => router.push("/")}
              className="w-full rounded-2xl bg-pink-500 py-3 text-xs font-extrabold text-white shadow"
            >
              Quay lại cửa hàng
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full rounded-2xl border border-rose-200 bg-rose-50 py-3 text-xs font-extrabold text-rose-600"
            >
              Đăng xuất
            </button>
          </div>
        ) : (
          <>
            {mode !== "admin-pin" && (
              <div className="mb-4 grid grid-cols-2 gap-1 rounded-2xl bg-[#FCEFF4] p-1 dark:bg-zinc-900">
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className={mode === "login" ? "rounded-xl bg-white py-2.5 text-xs font-extrabold text-[#5C2338] shadow-sm dark:bg-zinc-800 dark:text-white" : "rounded-xl py-2.5 text-xs font-extrabold text-zinc-500"}
                >
                  Đăng nhập
                </button>
                <button
                  type="button"
                  onClick={() => setMode("register")}
                  className={mode === "register" ? "rounded-xl bg-white py-2.5 text-xs font-extrabold text-[#5C2338] shadow-sm dark:bg-zinc-800 dark:text-white" : "rounded-xl py-2.5 text-xs font-extrabold text-zinc-500"}
                >
                  Đăng ký
                </button>
              </div>
            )}

            <h1 className="text-2xl font-black">
              {mode === "register" ? "Tạo tài khoản" : mode === "admin-pin" ? "Đăng nhập Admin (Mã PIN)" : "Đăng nhập"}
            </h1>
            <p className="mt-1 text-xs text-zinc-500">
              {mode === "register" ? "Tạo tài khoản để mua hàng, nạp ví và theo dõi đơn." : "Tiếp tục với tài khoản Sachi Service của bạn."}
            </p>

{mode !== "admin-pin" && (<div className="mt-4 grid grid-cols-2 gap-2.5"><a href="/api/auth/discord/login?returnTo=%2Faccount" className="flex items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-white py-2.5 text-xs font-extrabold text-zinc-800 shadow-sm">Discord</a><button type="button" onClick={handleGoogle} className="flex items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-white py-2.5 text-xs font-extrabold text-zinc-800 shadow-sm">Google</button></div>)}
<form onSubmit={handleSubmit} className="mt-3 space-y-3">
{mode === "register" && (
Họ và tên *
)}
{mode !== "admin-pin" && (
Email *
)}
{mode === "admin-pin" ? "Mã PIN Quản trị *" : "Mật khẩu *"}
{error && {error}}
{notice && {notice}}
{pending ? "Đang xử lý..." : mode === "register" ? "TẠO TÀI KHOẢN" : "ĐĂNG NHẬP"}

Sachi Service Account
{mode !== "admin-pin" ? (
<button type="button" onClick={() => setMode("admin-pin")} className="font-bold text-pink-600">
Đăng nhập Admin (Mã PIN)

) : (
<button type="button" onClick={() => setMode("login")} className="font-bold text-pink-600">
Quay lại đăng nhập

)}

</>
)}


);
}

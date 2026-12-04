"use client";

import type { ReactNode } from "react";
import {
  BriefcaseBusiness,
  Crown,
  CreditCard,
  Gamepad2,
  Gift,
  LayoutGrid,
  LogIn,
  Mail,
  MessageSquareHeart,
  Moon,
  ReceiptText,
  ShoppingCart,
  Sparkles,
  Sun,
  TrendingUp,
  Trophy,
  Wallet,
  UserRound,
} from "lucide-react";
import { SITE_CONFIG } from "@/config/siteConfig";
import type { AuthenticatedUser } from "@/lib/auth/types";

export type TabKey =
  | "overview"
  | "nitro"
  | "discord"
  | "premium"
  | "accounts"
  | "buff"
  | "grind"
  | "events"
  | "booking"
  | "feedback"
  | "marketplace"
  | "ranking"
  | "rewards"
  | "orders"
  | "hiring"
  | "topup"
  | "game-topup";

interface NavbarProps {
  activeTab: TabKey;
  setActiveTab: (tab: TabKey) => void;
  darkMode: boolean;
  setDarkMode: (value: boolean) => void;
  balance: number;
  cartCount: number;
  onOpenCart: () => void;
  onOpenChat: () => void;
  ambientEnabled: boolean;
  setAmbientEnabled: (value: boolean) => void;
  logoImageUrl?: string;
  shopTitle?: string;
  user: AuthenticatedUser | null;
  onOpenAccount: () => void;
}

const navItems: { key: TabKey; label: string; icon: ReactNode }[] = [
  { key: "overview", label: "Tổng quan", icon: <LayoutGrid className="h-6 w-6" /> },
  { key: "nitro", label: "Discord Nitro", icon: <Crown className="h-6 w-6" /> },
  { key: "discord", label: "Discord decor", icon: <Sparkles className="h-6 w-6" /> },
  { key: "premium", label: "Premium", icon: <Crown className="h-6 w-6" /> },
  { key: "accounts", label: "Clone & Gmail", icon: <Mail className="h-6 w-6" /> },
  { key: "buff", label: "Buff MXH", icon: <TrendingUp className="h-6 w-6" /> },
  { key: "grind", label: "Cày thuê", icon: <Gamepad2 className="h-6 w-6" /> },
  { key: "events", label: "SSM & Sự kiện", icon: <Sparkles className="h-6 w-6" /> },
  { key: "booking", label: "Game, Tarot & Des", icon: <Gamepad2 className="h-6 w-6" /> },
  { key: "feedback", label: "Page Admin Sachi", icon: <MessageSquareHeart className="h-6 w-6" /> },
  { key: "marketplace", label: "Chợ CTV", icon: <ShoppingCart className="h-6 w-6" /> },
  { key: "ranking", label: "Xếp hạng", icon: <Trophy className="h-6 w-6" /> },
  { key: "rewards", label: "Thẻ & Quà", icon: <Gift className="h-6 w-6" /> },
  { key: "orders", label: "Đơn hàng", icon: <ReceiptText className="h-6 w-6" /> },
  { key: "hiring", label: "Tuyển dụng", icon: <BriefcaseBusiness className="h-6 w-6" /> },
  { key: "game-topup", label: "Nạp Game & Thẻ Cào", icon: <Gamepad2 className="h-6 w-6" /> },
  { key: "topup", label: "Nạp tiền / Ví", icon: <CreditCard className="h-6 w-6" /> },
];

export default function Navbar({
  activeTab,
  setActiveTab,
  darkMode,
  setDarkMode,
  balance,
  cartCount,
  onOpenCart,
  onOpenChat,
  ambientEnabled,
  setAmbientEnabled,
  logoImageUrl,
  shopTitle,
  user,
  onOpenAccount,
}: NavbarProps) {
  const roleBadge = user?.role === "admin"
    ? "👑 Admin"
    : user?.role === "staff"
      ? "🛠️ Nhân viên"
      : "🌸 Thành viên";

  return (
    <>
      <header className="site-navbar sticky top-0 z-40">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3.5 sm:px-6">
          <button
            onClick={() => setActiveTab("overview")}
            className="group relative flex shrink-0 items-center gap-2.5 text-left"
          >
            <div className="nav-mascot relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-2xl">
              {logoImageUrl ? (
                <img src={logoImageUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <span aria-hidden="true" className="text-2xl">🐰</span>
              )}
            </div>
            <div>
              <div className="text-sm font-black leading-none tracking-tight text-zinc-900 dark:text-white sm:text-lg">
                {shopTitle ?? `${SITE_CONFIG.brandFirst} ${SITE_CONFIG.brandSecond}`}
              </div>
              <p className="mt-1 hidden text-xs font-extrabold tracking-tight font-semibold tracking-wide text-zinc-500 dark:text-violet-200/70 sm:block">
                {SITE_CONFIG.subTitle}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1.5.5 sm:gap-2">
            <button
              onClick={() => setActiveTab("topup")}
              aria-label={`Nạp tiền / Số dư ví ${balance.toLocaleString("vi-VN")} đồng`}
              title="Nạp tiền / Số dư ví"
              className="cloud-button inline-flex items-center gap-1.5.5 min-w-[78px] px-3 py-2.5 text-xs font-extrabold tracking-tight font-extrabold text-pink-700 transition dark:text-violet-200 sm:px-3.5 sm:text-xs"
            >
              <Wallet className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{balance.toLocaleString("vi-VN")}đ</span>
            </button>
            <button
              onClick={onOpenChat}
              aria-label="Mở Live Chat"
              className="nav-icon-button relative inline-flex items-center gap-1.5.5 rounded-full p-2.5 text-pink-700 transition hover:text-pink-600 dark:text-violet-100 dark:hover:text-white"
            >
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#17142b]" />
              <MessageSquareHeart className="h-6 w-6" />
              <span className="hidden text-xs font-extrabold tracking-tight font-black sm:inline">CHAT</span>
            </button>
            <button
              onClick={onOpenCart}
              aria-label="Giỏ hàng"
              className="nav-icon-button relative rounded-full p-2.5 text-zinc-700 transition hover:text-pink-600 dark:text-violet-100 dark:hover:text-white"
            >
              <ShoppingCart className="h-6 w-6" />
              {cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-pink-500 px-1 text-xs font-extrabold tracking-tight font-bold text-white dark:bg-violet-500">
                  {cartCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              aria-label={darkMode ? "Chuyển sang chế độ sáng" : "Chuyển sang chế độ tối"}
              aria-pressed={darkMode}
              title={darkMode ? "Chế độ sáng" : "Chế độ tối"}
              className="nav-icon-button rounded-full p-2.5 text-pink-600 transition hover:rotate-12 dark:text-amber-200"
            >
              {darkMode ? <Sun className="h-6 w-6" /> : <Moon className="h-6 w-6" />}
            </button>
            <button
              type="button"
              onClick={onOpenAccount}
              aria-label={user ? `Hồ sơ ${user.displayName}, ${roleBadge}` : "Đăng nhập hoặc đăng ký"}
              title={user ? `${user.displayName} · ${roleBadge}` : "Đăng nhập hoặc đăng ký"}
              className="nav-icon-button inline-flex max-w-[8.5rem] items-center gap-1.5.5 rounded-full min-w-[78px] px-3 py-2.5 text-pink-700 transition dark:text-violet-100 sm:px-2.5"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-pink-200 to-violet-200 text-xs font-extrabold tracking-tight font-black text-zinc-800 dark:from-violet-900 dark:to-pink-900 dark:text-white">
                {user ? user.displayName.trim().charAt(0).toLocaleUpperCase() || "S" : <UserRound className="h-3.5 w-3.5" />}
              </span>
              <span className="min-w-0 text-left">
                <span className="block max-w-[4.5rem] truncate text-xs font-extrabold tracking-tight font-extrabold leading-tight sm:max-w-24 sm:text-xs font-extrabold tracking-tight">
                  {user ? user.displayName : "Đăng nhập"}
                </span>
                {user ? (
                  <span className="mt-0.5 block whitespace-nowrap text-[7px] font-black leading-tight sm:text-[8px]">
                    {roleBadge}
                  </span>
                ) : (
                  <span className="mt-0.5 block text-[7px] font-bold leading-tight">Tài khoản</span>
                )}
              </span>
              {!user && <LogIn className="hidden h-3.5 w-3.5 sm:block" />}
            </button>
            <button
              onClick={() => setAmbientEnabled(!ambientEnabled)}
              aria-label={ambientEnabled ? "Tắt hiệu ứng nền động" : "Bật hiệu ứng nền động"}
              aria-pressed={ambientEnabled}
              className={`nav-icon-button rounded-full p-2.5 transition ${ambientEnabled ? "text-pink-600 dark:text-violet-200" : "text-zinc-400 dark:text-zinc-500"}`}
            >
              <Sparkles className="h-6 w-6" />
            </button>
          </div>
        </div>

        <nav
          aria-label="Danh mục cửa hàng"
          className="desktop-nav mx-auto hidden max-w-7xl gap-1.5 overflow-x-auto touch-pan-x py-1.5 px-3.5 pb-2.5 sm:px-6 md:flex"
        >
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => setActiveTab(item.key)}
              aria-current={activeTab === item.key ? "page" : undefined}
              className={`flex shrink-0 items-center gap-1.5.5 rounded-full px-3 py-2 text-xs font-extrabold tracking-tight font-bold transition ${
                activeTab === item.key
                  ? "bg-pink-500 text-white shadow-md shadow-pink-500/20 dark:bg-violet-500 dark:shadow-violet-500/20"
                  : "text-zinc-600 hover:bg-pink-50 dark:text-violet-100/75 dark:hover:bg-white/5"
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </header>

      <nav
        aria-label="Điều hướng di động"
        className="site-mobile-nav fixed inset-x-2 bottom-5 z-40 rounded-3xl border border-pink-200/90 bg-white/95 px-2 min-w-[78px] px-3 py-2.5 shadow-2xl backdrop-blur-xl dark:border-violet-800/80 dark:bg-[#1a1725]/95"
      >
        {navItems.map((item) => (
          <button
            key={item.key}
            onClick={() => setActiveTab(item.key)}
            aria-current={activeTab === item.key ? "page" : undefined}
            className={`flex min-w-[4.35rem] shrink-0 flex-col items-center gap-1.5 rounded-xl min-w-[78px] px-3 py-2.5 text-xs font-extrabold tracking-tight font-bold transition ${
              activeTab === item.key
                ? "bg-pink-100 text-pink-700 dark:bg-violet-400/15 dark:text-violet-200"
                : "text-zinc-500 dark:text-violet-100/60"
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </>
  );
}

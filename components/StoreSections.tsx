"use client";
import React from "react";
import { createPortal } from "react-dom";
import { DiscordBundlePreview, type DiscordBundlePreviewProfile } from "./DiscordBundlePreview";
import { DiscordProfileCard } from "./DiscordProfileCard";
import ImageCropper from "./ImageCropper";

import { useEffect, useState, type ChangeEvent, type FormEvent, type ReactNode , useRef } from "react";
import {
  ArrowRight,
  BadgeCheck,
  ChevronDown,
  ChevronRight,
  Clock3,
  Copy,
  Gift,
  Heart,
  Medal,
  MessageCircle,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  Upload,
  Wallet,
  X,
} from "lucide-react";
import OrderTrackingCard, { getOrderStage } from "@/components/OrderTrackingCard";
import type {
  BookingTalent,
  BuffService,
  CatalogCategory,
  CatalogProduct,
  CustomerFeedback,
  DecorPriceOption,
  LeaderboardEntry,
  ServicePackage,
  ShopSocialPost,
  StoreFaq,
} from "@/data/sachiData";
import {
  getPresenceLabel,
  getPresenceStatus,
  PresenceIndicator,
  type PresenceStatus,
} from "@/components/PresenceStatus";
import type {
  CardTelco,
  CardTopupTransaction,
  GameTopupGame,
  GameTopupSetting,
  GameCardProduct,
  ShopSettings,
  StoreOrder,
  WithdrawalRequest,
} from "@/components/storefrontTypes";
import { isDiscordId } from "@/lib/discord/identity";

export function SectionHeading({
  eyebrow,
  title,
  description,
  icon,
  action,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  icon: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="mb-1.5 text-[10px] font-extrabold tracking-[0.18em] text-pink-600 dark:text-violet-300">
          {eyebrow}
        </p>
        <div className="flex items-center gap-2">
          <span className="text-pink-500 dark:text-violet-300">{icon}</span>
          <h2 className="text-lg font-black tracking-tight sm:text-xl">{title}</h2>
        </div>
        {description && (
          <p className="mt-1.5 max-w-2xl text-xs leading-5 text-zinc-500 dark:text-zinc-400 sm:text-sm">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

export function AdminSachiCard({
  title = "Page Admin Sachi",
  bannerUrl = "",
  avatarUrl = "",
  bio = "",
  status = "online",
  note = "Đang online · Sẵn sàng tư vấn gói của bạn",
  isAdmin = false,
  onChange,
}: {
  title?: string;
  bannerUrl?: string;
  avatarUrl?: string;
  bio?: string;
  status?: PresenceStatus;
  note?: string;
  isAdmin?: boolean;
  onChange?: (patch: { title?: string; bio?: string; bannerUrl?: string; avatarUrl?: string; status?: PresenceStatus; note?: string }) => void;
}) {
  const [crop, setCrop] = useState<{ source: string; target: "bannerUrl" | "avatarUrl" } | null>(null);
  const readImage = (file: File, target: "bannerUrl" | "avatarUrl") => {
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => { const source = typeof reader.result === "string" ? reader.result : ""; if (source) setCrop({ source, target }); };
    reader.readAsDataURL(file);
  };
  return <><section className="overflow-hidden rounded-[2rem] border border-pink-200 bg-white shadow-xl dark:border-violet-900/50 dark:bg-[#1a1725]">
    <label className="group relative block h-40 cursor-pointer bg-gradient-to-r from-pink-300 via-violet-300 to-sky-300 sm:h-52">
      {bannerUrl && <img src={bannerUrl} alt="Banner Page Admin Sachi" className="h-full w-full object-cover" />}
      <span className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
      {isAdmin && <span className="absolute right-4 top-4 rounded-full bg-black/45 px-3 py-2 text-[10px] font-bold text-white opacity-0 transition group-hover:opacity-100">📷 Đổi banner</span>}
      {isAdmin && <input type="file" accept="image/*" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) readImage(file, "bannerUrl"); event.target.value = ""; }} />}
    </label>
    <div className="relative px-5 pb-5 sm:px-7">
      <div className="-mt-12 flex items-end gap-4">
        <label className="group relative flex h-24 w-24 shrink-0 cursor-pointer items-center justify-center overflow-visible rounded-full border-4 border-white bg-pink-100 text-4xl shadow-lg dark:border-[#1a1725]">
          <span className="h-full w-full overflow-hidden rounded-full">{avatarUrl ? <img src={avatarUrl} alt="Avatar Page Admin Sachi" className="h-full w-full object-cover" /> : "🐰"}</span>
          {isAdmin && <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-sm opacity-0 transition group-hover:opacity-100">📷</span>}
          {isAdmin && <input type="file" accept="image/*" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) readImage(file, "avatarUrl"); event.target.value = ""; }} />}
          <span className="absolute bottom-0.5 right-0.5 z-20"><PresenceIndicator status={status} className="h-4 w-4 rounded-full border-2 border-white" /></span>
        </label>
        <div className="min-w-0 flex-1 pb-1"><h2 className="break-words text-2xl font-black">{title}</h2><p className="mt-1 text-[10px] font-bold text-pink-600 dark:text-violet-300">Sachi Service · Chủ Shop Social Feed</p></div>
      </div>
      <div className="mt-3 grid grid-cols-[6rem_1fr] items-start gap-4"><div>{isAdmin ? <select aria-label={`Trạng thái ${title}`} value={status} onChange={(event) => onChange?.({ status: event.target.value as PresenceStatus })} className="w-full rounded-xl border border-pink-200 bg-white px-2 py-2 text-[10px] font-bold dark:border-violet-800 dark:bg-[#211b38]"><option value="online">🟢 Trực tuyến</option><option value="busy">🌙 Vắng mặt</option><option value="offline">⚪ Ngoại tuyến</option></select> : <span className="block text-center text-[9px] font-bold text-pink-700 dark:text-violet-200">{getPresenceLabel(status)}</span>}</div><div className="flex min-w-0 items-start gap-1"><span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-pink-300" /><div className="relative min-w-0 flex-1 whitespace-normal break-words rounded-2xl border border-pink-100 bg-pink-50 px-3 py-2 text-[10px] font-semibold text-pink-900 shadow-sm dark:border-violet-800/60 dark:bg-violet-950/30 dark:text-violet-100"><span className="absolute -left-1.5 top-3 h-2 w-2 rounded-full bg-pink-200" />{isAdmin ? <input value={note} onChange={(event) => onChange?.({ note: event.target.value })} maxLength={120} className="w-full min-w-0 bg-transparent outline-none" aria-label={`Note ${title}`} /> : note}</div></div></div>
      <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-600 dark:text-zinc-300">{bio || "Cộng đồng dịch vụ số, gaming và những góc nhỏ thật dễ thương."}</p>
    </div>
  </section>{crop && <ImageCropper source={crop.source} kind={crop.target === "avatarUrl" ? "avatar" : "banner"} onClose={() => setCrop(null)} onSave={(value) => { onChange?.({ [crop.target]: value }); setCrop(null); }} />}</>;
}

export function ProductCard({
  product,
  onAdd,
  onGift,
  onDetail,
  quantity = 1,
  onQuantityChange,
  accountMode = false,
  flashSale = false,
}: {
  product: CatalogProduct;
  onAdd: (product: CatalogProduct, quantity: number) => void;
  onGift?: (product: CatalogProduct) => void;
  onDetail?: (product: CatalogProduct) => void;
  quantity?: number;
  onQuantityChange?: (quantity: number) => void;
  accountMode?: boolean;
  flashSale?: boolean;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const inStock = product.stock > 0;
  const bulkPercent = quantity >= 10 ? 10 : quantity >= 5 ? 5 : 0;
  const salePrice = Math.round(
    product.price * (flashSale ? 0.9 : 1 - bulkPercent / 100),
  );

  return (
    <article
      data-stream-label={flashSale ? "FLASH DROP" : accountMode ? "DIGITAL STOCK" : "SACHI PICK"}
      className="stream-widget group flex flex-col rounded-3xl border border-pink-100 bg-white p-3 shadow-sm transition hover:-translate-y-1 hover:shadow-lg dark:border-violet-900/50 dark:bg-[#1a1725] sm:p-4"
    >
      <div
        role={onDetail ? "button" : undefined}
        tabIndex={onDetail ? 0 : undefined}
        aria-label={onDetail ? `Mở chi tiết ${product.name}` : undefined}
        onClick={onDetail ? () => onDetail(product) : undefined}
        onKeyDown={onDetail ? (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onDetail(product);
          }
        } : undefined}
        className={`relative flex h-32 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#322447] via-[#211b30] to-[#171521] sm:h-40 ${onDetail ? "cursor-pointer" : ""}`}
      >
        {product.imageUrl && !imageFailed ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span className="text-6xl transition duration-300 group-hover:scale-110" aria-hidden="true">
            {product.emoji}
          </span>
        )}
        <span className="absolute left-2.5 top-2.5 rounded-full border border-white/10 bg-black/35 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur">
          {product.tag}
        </span>
        <div className="absolute left-2.5 top-11 flex flex-wrap gap-1">
          {(product.soldCount ?? 0) >= 10 && (
            <span className="rounded-full bg-amber-300 px-2 py-1 text-[8px] font-black text-amber-950">Bán chạy</span>
          )}
          {(product.autoDeliveryData?.length ?? 0) > 0 && (
            <span className="rounded-full bg-emerald-500/95 px-2 py-1 text-[8px] font-black text-white">Giao tự động</span>
          )}
        </div>
        <span
          className={`absolute bottom-2.5 right-2 rounded-full px-2 py-1 text-[9px] font-extrabold ${
            inStock ? "bg-emerald-500/90 text-white" : "bg-zinc-700/90 text-zinc-100"
          }`}
        >
          {inStock ? `Còn hàng: ${product.stock} acc` : "Hết hàng"}
        </span>
        {flashSale && (
          <span className="absolute right-2 top-2 rounded-full bg-rose-500 px-2 py-1 text-[9px] font-black text-white">
            FLASH SALE
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col pt-3">
        <h3 className="min-h-10 text-xs font-bold leading-5 sm:text-sm">{onDetail ? <button onClick={() => onDetail(product)} className="text-left hover:text-pink-600 dark:hover:text-violet-300">{product.name}</button> : product.name}</h3>
        <p className="mt-1 line-clamp-2 min-h-8 text-[10px] leading-4 text-zinc-500 dark:text-zinc-400">
          {product.description}
        </p>
        {accountMode && (
          <p className="mt-2 inline-flex items-center gap-1 text-[9px] font-bold text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="h-3 w-3" /> {product.warranty}
          </p>
        )}
        <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          {onDetail ? <button onClick={() => onDetail(product)} className="text-base font-black text-pink-600 hover:underline dark:text-violet-300 sm:text-lg">{salePrice.toLocaleString("vi-VN")}đ</button> : <span className="text-base font-black text-pink-600 dark:text-violet-300 sm:text-lg">{salePrice.toLocaleString("vi-VN")}đ</span>}
          <span className="text-[11px] text-zinc-400 line-through">
            {product.originalPrice.toLocaleString("vi-VN")}đ
          </span>
        </div>
        {accountMode && onQuantityChange && (
          <div className="mt-3 flex items-center justify-between rounded-xl bg-pink-50 px-3 py-2 dark:bg-violet-950/25">
            <span className="text-[10px] font-bold text-zinc-500">Số lượng</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onQuantityChange(Math.max(1, quantity - 1))}
                aria-label="Giảm số lượng"
                className="rounded-lg border border-pink-200 p-1 dark:border-violet-800"
              >
                <Minus className="h-3 w-3" />
              </button>
              <span className="min-w-5 text-center text-xs font-extrabold">{quantity}</span>
              <button
                onClick={() => onQuantityChange(Math.min(product.stock, quantity + 1))}
                disabled={quantity >= product.stock}
                aria-label="Tăng số lượng"
                className="rounded-lg border border-pink-200 p-1 disabled:opacity-40 dark:border-violet-800"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
          </div>
        )}
        {accountMode && (
          <p className="mt-1.5 text-[9px] font-semibold text-pink-600 dark:text-violet-300">
            {quantity >= 10 ? "Giảm 10% · mua từ 10" : quantity >= 5 ? "Giảm 5% · mua từ 5" : "Mua 5 giảm 5% · mua 10 giảm 10%"}
          </p>
        )}
        <button
          onClick={() => onAdd(product, accountMode ? quantity : 1)}
          disabled={!inStock}
          className="kawaii-button-primary mt-3 inline-flex w-full items-center justify-center gap-1.5 px-2 py-2.5 text-xs disabled:cursor-not-allowed disabled:bg-zinc-400"
        >
          <Plus className="h-3.5 w-3.5" /> {inStock ? "Thêm vào giỏ" : "Tạm hết hàng"}
        </button>
        {onDetail && <button onClick={() => onDetail(product)} className="mt-1.5 w-full rounded-xl border border-pink-200 px-2 py-2 text-[10px] font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200">Xem chi tiết</button>}
        {onGift && (product.category === "discord" || product.category === "premium") && inStock && (
          <button
            onClick={() => onGift(product)}
            className="mt-1.5 inline-flex w-full items-center justify-center gap-1 text-[9px] font-bold text-pink-600 dark:text-violet-300"
          >
            🎁 Mua tặng bạn bè
          </button>
        )}
      </div>
    </article>
  );
}

export function CatalogView({
  eyebrow,
  title,
  description,
  category,
  products = [],
  onAdd,
  onGift,
  onDetail,
  quantities,
  onQuantityChange,
}: {
  eyebrow: string;
  title: string;
  description: string;
  category: CatalogCategory;
  products?: CatalogProduct[];
  onAdd: (product: CatalogProduct, quantity: number) => void;
  onGift?: (product: CatalogProduct) => void;
  onDetail?: (product: CatalogProduct) => void;
  quantities: Record<string, number>;
  onQuantityChange: (id: string, quantity: number) => void;
}) {
  const accountMode = category === "accounts";
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const [accountFilter, setAccountFilter] = useState<"all" | "gmail" | "facebook" | "other">("all");
  const visibleProducts = (products ?? []).filter((product) => {
    if (!accountMode || accountFilter === "all") return true;
    const text = `${product.name} ${product.tag}`.toLocaleLowerCase("vi");
    if (accountFilter === "gmail") return text.includes("gmail");
    if (accountFilter === "facebook") return text.includes("facebook") || text.includes("clone fb");
    return !text.includes("gmail") && !text.includes("facebook") && !text.includes("clone fb");
  });
  return (
    <div className="space-y-5">
      <SectionHeading
        eyebrow={eyebrow}
        title={title}
        description={description}
        icon={<Sparkles className="h-5 w-5" />}
        action={(category === "nitro" || category === "premium") ? (
          <button onClick={() => setComparisonOpen((value) => !value)} className="rounded-xl border border-pink-200 px-3 py-2 text-[10px] font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200">
            Phân biệt gói & Cách nhận
          </button>
        ) : undefined}
      />
      {comparisonOpen && <CatalogGuide category={category} />}
      {accountMode && (
        <div className="space-y-3">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {([
              ["all", "Tất cả"],
              ["gmail", "Gmail cổ / New"],
              ["facebook", "Clone FB (Có 2FA)"],
              ["other", "Tài khoản MXH khác"],
            ] as const).map(([key, label]) => <button key={key} onClick={() => setAccountFilter(key)} className={`shrink-0 rounded-full border px-3 py-2 text-[10px] font-bold ${accountFilter === key ? "border-pink-600 bg-pink-600 text-white dark:border-violet-500 dark:bg-violet-600" : "border-pink-100 bg-white dark:border-violet-900 dark:bg-[#1a1725]"}`}>{label}</button>)}
          </div>
          <div className="rounded-2xl border border-pink-200 bg-pink-50/80 p-4 text-xs leading-5 text-pink-900 dark:border-violet-900/50 dark:bg-violet-950/20 dark:text-violet-100">
            <span className="font-extrabold">Minh bạch tình trạng kho:</span> số lượng tồn, thời hạn bảo hành và hướng dẫn nhận hàng hiển thị trên từng thẻ. Auto-Delivery chỉ sử dụng dữ liệu giả trong bản demo.
          </div>
        </div>
      )}
      {visibleProducts.length === 0 ? (
        <EmptyState message="Chưa có sản phẩm phù hợp. Hãy thử từ khóa khác hoặc cập nhật kho trong Admin Studio." />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {visibleProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onAdd={onAdd}
              onGift={onGift}
              onDetail={onDetail}
              accountMode={accountMode}
              quantity={quantities[product.id] ?? 1}
              onQuantityChange={(quantity) => onQuantityChange(product.id, quantity)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function getDiscordSku(link: string) {
  const trimmed = link.trim();
  if (!trimmed) return null;

  try {
    const url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    if (
      url.protocol !== "https:" ||
      !["discord.com", "www.discord.com"].includes(url.hostname) ||
      url.pathname.replace(/\/$/, "") !== "/shop"
    ) {
      return null;
    }

    const sku =
      url.searchParams.get("itemSkuId") ??
      new URLSearchParams(url.hash.replace(/^#/, "")).get("itemSkuId");
    return sku && /^[a-zA-Z0-9_-]{1,128}$/.test(sku) ? sku : null;
  } catch {
    return null;
  }
}

function isCatalogProduct(value: unknown): value is CatalogProduct {
  if (typeof value !== "object" || value === null) return false;
  if (
    !("id" in value) ||
    !("name" in value) ||
    !("category" in value) ||
    !("sku" in value) ||
    !("decorOptions" in value)
  ) {
    return false;
  }
  return (
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    value.category === "discord" &&
    typeof value.sku === "string" &&
    Array.isArray(value.decorOptions)
  );
}

function getCatalogProducts(payload: unknown) {
  if (typeof payload !== "object" || payload === null || !("items" in payload)) return [];
  return Array.isArray(payload.items) ? payload.items.filter(isCatalogProduct) : [];
}

function findCatalogProductBySku(products: CatalogProduct[], sku: string | null) {
  return sku ? products.find((product) => product.sku === sku) : undefined;
}

export function DiscordDecorShop({
  products = [],
  query,
  onQueryChange,
  onAdd,
  onGift,
  onDetail,
}: {
  products?: CatalogProduct[];
  query: string;
  onQueryChange: (value: string) => void;
  onAdd: (product: CatalogProduct, quantity: number) => void;
  onGift: (product: CatalogProduct) => void;
  onDetail?: (product: CatalogProduct) => void;
}) {
  const [typeFilter, setTypeFilter] = useState<"all" | NonNullable<CatalogProduct["decorType"]>>("all");
  const [modeFilter, setModeFilter] = useState<"all" | DecorPriceOption["id"]>("all");
  const [priceFilter, setPriceFilter] = useState("");
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const [previewProduct, setPreviewProduct] = useState<CatalogProduct | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [bundleProfileOpen, setBundleProfileOpen] = useState(false);
  const [quickOrderOpen, setQuickOrderOpen] = useState(false);
  const [quickOrderLink, setQuickOrderLink] = useState("");
  const [quickOrderImage, setQuickOrderImage] = useState("");
  const [quickOrderOption, setQuickOrderOption] = useState<DecorPriceOption["id"]>("no-nitro");
  const [quickOrderError, setQuickOrderError] = useState("");
  const [quickOrderPending, setQuickOrderPending] = useState(false);
  const [profileName, setProfileName] = useState("Xawyin");
  const [profileBio, setProfileBio] = useState("☁️ collecting little moments");
  const [profileBadge, setProfileBadge] = useState("Sachi Cloud");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [linkedDiscord, setLinkedDiscord] = useState<DiscordBundlePreviewProfile | null>(null);
  useEffect(() => {
    const syncLinkedDiscord = (event?: Event) => {
      try {
        const profile = event instanceof CustomEvent
          ? event.detail
          : JSON.parse(window.localStorage.getItem("sachi_linked_discord_v1") ?? "null");
        if (profile && typeof profile === "object") setLinkedDiscord(profile);
      } catch (error) {
        console.error("Không thể đọc hồ sơ Discord đã lưu:", error);
      }
    };
    syncLinkedDiscord();
    window.addEventListener("sachi-discord-linked", syncLinkedDiscord);
    window.addEventListener("storage", syncLinkedDiscord);
    return () => {
      window.removeEventListener("sachi-discord-linked", syncLinkedDiscord);
      window.removeEventListener("storage", syncLinkedDiscord);
    };
  }, [profileOpen]);
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const file = Array.from(event.clipboardData?.files ?? []).find((item) => item.type.startsWith("image/"));
      if (file) { event.preventDefault(); readQuickOrderImage(file); }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  });
  const [visibleCount, setVisibleCount] = useState(24);
  const [selectedModes, setSelectedModes] = useState<Record<string, DecorPriceOption["id"]>>({});
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const safeProducts = (products ?? []).filter((p) => {
    const sku = String(p.sku ?? "").toUpperCase();
    return /^\d{15,22}$/.test(sku);
  });
  const pricePresets = [
    { key: "79000-66000", label: "79.000đ / 66.000đ", original: 79000, price: 66000 },
    { key: "92000-79000", label: "92.000đ / 79.000đ", original: 92000, price: 79000 },
    { key: "105000-79000", label: "105.000đ / 79.000đ", original: 105000, price: 79000 },
    { key: "118000-92000", label: "118.000đ / 92.000đ", original: 118000, price: 92000 },
    { key: "131000-105000", label: "131.000đ / 105.000đ", original: 131000, price: 105000 },
    { key: "136000-118000", label: "136.000đ / 118.000đ", original: 136000, price: 118000 },
    { key: "146000-131000", label: "146.000đ / 131.000đ", original: 146000, price: 131000 },
    { key: "170000-136000", label: "170.000đ / 136.000đ", original: 170000, price: 136000 },
    { key: "189000-146000", label: "189.000đ / 146.000đ", original: 189000, price: 146000 },
    { key: "205000-146000", label: "205.000đ / 146.000đ", original: 205000, price: 146000 },
    { key: "220000-155000", label: "220.000đ / 155.000đ", original: 220000, price: 155000 },
    { key: "250000-189000", label: "250.000đ / 189.000đ", original: 250000, price: 189000 },
    { key: "269000-205000", label: "269.000đ / 205.000đ", original: 269000, price: 205000 },
    { key: "319000-220000", label: "319.000đ / 220.000đ", original: 319000, price: 220000 },
    { key: "365000-285000", label: "365.000đ / 285.000đ", original: 365000, price: 285000 },
    { key: "399000-300000", label: "399.000đ / 300.000đ", original: 399000, price: 300000 },
    { key: "430000-300000", label: "430.000đ / 300.000đ", original: 430000, price: 300000 },
    { key: "495000-349000", label: "495.000đ / 349.000đ", original: 495000, price: 349000 },
    { key: "560000-415000", label: "560.000đ / 415.000đ", original: 560000, price: 415000 },
  ];
  const normalizedQuery = query.trim().toLocaleLowerCase("vi");
  const filtered = safeProducts.filter((product) => {
    const matchesText = !normalizedQuery || [
      product.name,
      product.sku ?? "",
      product.discordShopUrl ?? "",
    ].some((value) => value.toLocaleLowerCase("vi").includes(normalizedQuery));
    const options = product.decorOptions ?? [];
    const matchesType = typeFilter === "all" || product.decorType === typeFilter;
    const matchesMode = modeFilter === "all" || options.some((option) => option.id === modeFilter);
    const selectedPreset = pricePresets.find((preset) => preset.key === priceFilter);
    const matchesPrice = !selectedPreset || options.some(
      (option) => option.price === selectedPreset.price && option.originalPrice === selectedPreset.original,
    );
    return matchesText && matchesType && matchesMode && matchesPrice;
  });
  const typeNames: Partial<Record<NonNullable<CatalogProduct["decorType"]>, string>> = {
    bundle: "Bundle",
    "bundle-combo": "Bundle",
    "profile-frame": "Profile Frame",
    limited: "Limited",
    "avatar-frame": "Avatar Frame",
    "profile-effect": "Profile Effect",
    nameplate: "Nameplate",
  };
  const optionProduct = (product: CatalogProduct, option: DecorPriceOption) => ({
    ...product,
    price: option.price,
    originalPrice: option.originalPrice,
    tag: `${typeNames[product.decorType ?? "avatar-frame"]} · ${option.label}`,
  });
  const matchedQuickOrderProduct = findCatalogProductBySku(products, getDiscordSku(quickOrderLink));
  const suggestedQuickOrderProducts = quickOrderImage ? safeProducts.filter((product) => product.category === "discord").slice(0, 3) : [];
  const readQuickOrderImage = (file: File) => {
    if (!file.type.startsWith("image/")) return;
    if (file.size > 4_000_000) { setQuickOrderError("Ảnh tối đa 4 MB để Safari iPhone xử lý mượt."); return; }
    const reader = new FileReader();
    reader.onload = () => { setQuickOrderImage(typeof reader.result === "string" ? reader.result : ""); setQuickOrderError(""); };
    reader.readAsDataURL(file);
  };
  const submitQuickOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setQuickOrderError("");
    setQuickOrderPending(true);

    try {
      const product = suggestedQuickOrderProducts[0];
      if (!product || !quickOrderImage) throw new Error("Hãy tải ảnh chụp món Discord Decor trước.");

      const option = (product.decorOptions ?? []).find((item) => item.id === quickOrderOption);
      if (!option) {
        throw new Error("Sản phẩm chưa có mức giá phù hợp để đặt nhanh.");
      }

      onAdd({ ...optionProduct(product, option), imageUrl: quickOrderImage }, 1);
      setQuickOrderImage("");
    } catch (error) {
      setQuickOrderError(error instanceof Error ? error.message : "Không thể đặt sản phẩm từ link này.");
    } finally {
      setQuickOrderPending(false);
    }
  };
  const profileCard = (product: CatalogProduct | null) => (
    <div className="relative overflow-hidden rounded-3xl border border-pink-200 bg-white p-5 text-left text-zinc-900 shadow-2xl dark:border-[#3b3d43] dark:bg-[#313338] dark:text-white">
      {product?.decorType === "profile-effect" && <div className="absolute inset-0 bg-gradient-to-br from-pink-400/30 via-violet-400/25 to-sky-300/20" />}
      <div className="relative z-10 flex items-start gap-4">
        <div className={`flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-[5px] ${product?.decorType === "avatar-frame" ? "border-pink-300 shadow-[0_0_18px_rgba(244,114,182,.8)]" : "border-[#45474f]"}`}>
          {avatarUrl ? <img src={avatarUrl} alt="Avatar hồ sơ" className="h-full w-full object-cover" /> : <span className="text-3xl">🐰</span>}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-black">{profileName || "Sachi Member"}</h3>
          <p className="mt-1 text-[10px] text-pink-600 dark:text-zinc-300">{profileBadge}</p>
          <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-200">{profileBio || "No bio yet"}</p>
        </div>
      </div>
      {product?.decorType === "nameplate" && <div className="relative z-10 mt-4 rounded-lg bg-gradient-to-r from-pink-300 to-violet-300 px-3 py-2 text-center text-xs font-black text-[#292531]">{product.name}</div>}
      {product && <p className="relative z-10 mt-4 rounded-xl bg-black/20 p-2 text-center text-[9px] text-white/80">{typeNames[product.decorType ?? "avatar-frame"]} · {product.name}</p>}
    </div>
  );
  return (
    <div className="space-y-5">
      <SectionHeading
        eyebrow="DISCORD DECOR · DEMO CATALOG"
        title="Discord Decor"
        description="Avatar Frame, Profile Effect và Nameplate với các lựa chọn điều kiện mua. Giá và liên kết shop bên dưới là dữ liệu tham khảo."
        icon={<Sparkles className="h-5 w-5" />}
        action={<div className="flex flex-wrap gap-2"><button onClick={() => setQuickOrderOpen((value) => !value)} className="rounded-xl bg-pink-600 px-3 py-2 text-[10px] font-bold text-white dark:bg-violet-600">🖼️ Đặt nhanh bằng Ảnh chụp</button><button onClick={() => setProfileOpen(true)} className="rounded-xl border border-pink-200 px-3 py-2 text-[10px] font-bold dark:border-violet-800">Hồ sơ của tôi</button><button onClick={() => setComparisonOpen((value) => !value)} className="rounded-xl border border-pink-200 px-3 py-2 text-[10px] font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200">Phân biệt gói & Cách nhận</button></div>}
      />
      {quickOrderOpen && (
        <form onSubmit={submitQuickOrder} className="grid gap-3 rounded-2xl border border-pink-200 bg-pink-50/70 p-4 dark:border-violet-900/50 dark:bg-violet-950/20 md:grid-cols-[1fr_auto_auto] md:items-end">
          <label className="text-[10px] font-bold">
            Ảnh chụp món Discord Decor
            <label className="mt-1 flex min-h-28 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-pink-300 bg-white/70 text-center text-[10px] font-bold text-pink-700 dark:border-violet-700 dark:bg-black/10 dark:text-violet-200">
              {quickOrderImage ? <img src={quickOrderImage} alt="Ảnh món đã chọn" className="h-28 w-full object-contain" /> : "Chọn ảnh hoặc dán ảnh từ Clipboard"}
              <input type="file" accept="image/*" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) readQuickOrderImage(file); event.target.value = ""; }} />
            </label>
            {suggestedQuickOrderProducts.length > 0 && <span className="mt-1 block font-normal text-zinc-500">Đã tìm thấy {suggestedQuickOrderProducts.length} gợi ý gần nhất trong danh mục.</span>}
          </label>
          <label className="text-[10px] font-bold">
            Hình thức & giá
            <select
              value={quickOrderOption}
              onChange={(event) => setQuickOrderOption(event.target.value as DecorPriceOption["id"])}
              className={`${inputClass} mt-1 min-w-48`}
            >
              {(suggestedQuickOrderProducts[0]?.decorOptions ?? [
                { id: "no-nitro", label: "Giữ acc · Không Nitro", price: 0 },
                { id: "with-nitro", label: "Giữ acc · Có Nitro", price: 0 },
                { id: "gift", label: "Gift", price: 0 },
              ]).map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}{option.price ? ` · ${option.price.toLocaleString("vi-VN")}đ` : ""}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            disabled={quickOrderPending}
            className="kawaii-button-primary px-4 py-3 text-[10px] disabled:opacity-50"
          >
            {quickOrderPending ? "Đang tìm món..." : "Tìm & thêm vào giỏ"}
          </button>
          {quickOrderError && <p role="alert" className="text-[10px] font-semibold text-rose-600 md:col-span-3">{quickOrderError}</p>}
        </form>
      )}
      {comparisonOpen && <CatalogGuide category="discord" />}
      <div className="grid gap-3 rounded-2xl border border-pink-100 bg-white p-4 dark:border-violet-900/50 dark:bg-[#1a1725] md:grid-cols-3">
        <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value as typeof typeFilter)} className={inputClass}><option value="all">Tất cả loại</option><option value="avatar-frame">Avatar Frame</option><option value="profile-effect">Profile Effect</option><option value="nameplate">Nameplate</option><option value="bundle">Bundle</option><option value="profile-frame">Profile Frame</option><option value="limited">Limited</option></select>
        <select value={modeFilter} onChange={(event) => setModeFilter(event.target.value as typeof modeFilter)} className={inputClass}><option value="all">Tất cả chế độ giá</option><option value="no-nitro">Không Nitro</option><option value="with-nitro">Có Nitro</option><option value="gift">Gift</option></select>
        <input value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder="Tìm tên, SKU ID hoặc link Discord Shop" className={inputClass} />
        <div className="flex flex-wrap gap-2 md:col-span-3">
          <button onClick={() => setPriceFilter("")} className={`rounded-full px-3 py-1.5 text-[9px] font-bold ${!priceFilter ? "bg-pink-600 text-white" : "bg-pink-50 text-pink-800 dark:bg-white/5 dark:text-violet-200"}`}>Mọi mức giá</button>
          {pricePresets.map((preset) => <button key={preset.key} onClick={() => setPriceFilter(priceFilter === preset.key ? "" : preset.key)} className={`rounded-full px-3 py-1.5 text-[9px] font-bold ${priceFilter === preset.key ? "bg-pink-600 text-white" : "bg-pink-50 text-pink-800 dark:bg-white/5 dark:text-violet-200"}`}>{preset.label}</button>)}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.slice(0, visibleCount).map((product) => {
          const opts = product.decorOptions ?? [];
          const activeMode = selectedModes[product.id] ?? (modeFilter !== "all" ? modeFilter : (opts[0]?.id ?? "no-nitro"));
          const currentOpt = opts.find((o) => o.id === activeMode) ?? opts[0];
          const adjustedProduct = currentOpt ? optionProduct(product, currentOpt) : product;
          const previewVisual = [product.animationUrl, product.imageUrl]
            .find((source): source is string => typeof source === "string" && source.length > 0) || "";
          return (
            <article
              key={product.id}
              style={{ contentVisibility: "auto", containIntrinsicSize: "0 230px" }}
              className="stream-widget flex flex-col justify-between rounded-3xl border border-pink-100 bg-white p-3.5 shadow-sm dark:border-violet-900/50 dark:bg-[#1a1725]"
            >
              <div>
                <div className="flex items-center gap-3">
                  <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-pink-100 to-violet-100 text-2xl dark:from-pink-950/30 dark:to-violet-950/40">
                    {previewVisual ? (
                      previewVisual.endsWith(".webm") ? (
                        <video src={previewVisual} poster={product.imageUrl} autoPlay loop muted playsInline className="h-full w-full object-cover" />
                      ) : (
                        <img src={previewVisual} alt="" className="h-full w-full object-contain p-1" loading="lazy" decoding="async" />
                      )
                    ) : (
                      product.emoji
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-[13px] font-extrabold text-zinc-900 dark:text-white">{product.name}</h3>
                    <p className="mt-0.5 truncate text-[10px] font-semibold text-zinc-500 dark:text-zinc-400">
                      {typeNames[product.decorType ?? "avatar-frame"]}
                      {opts[0] ? ` · Giá gốc: ${opts[0].originalPrice.toLocaleString("vi-VN")}đ ($${opts[0].originalUsd.toFixed(2)})` : ""}
                    </p>
                  </div>
                </div>

                <div className="mt-2 flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setBundleProfileOpen(false);
                      setPreviewProduct(product);
                    }}
                    className="flex-1 rounded-xl border border-violet-200 bg-violet-50/70 px-2.5 py-1.5 text-[10px] font-bold text-violet-700 transition hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950/30 dark:text-violet-200"
                  >
                    👁️ Xem thử hồ sơ
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const u = product.discordShopUrl ?? "https://discord.com";
                      if (navigator.clipboard) navigator.clipboard.writeText(u);
                      alert("Đã copy link: " + u);
                    }}
                    className="rounded-xl border border-zinc-200 px-2.5 py-1.5 text-[10px] font-bold text-zinc-600 transition hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300"
                  >
                    📋 Copy link
                  </button>
                </div>
              </div>

              {opts.length > 0 && currentOpt && (
                <div className="mt-2.5 border-t border-pink-100/80 pt-2.5 dark:border-violet-900/40">
                  <div className="grid grid-cols-3 gap-1.5">
                    {opts.map((opt) => {
                      const isSelected = opt.id === currentOpt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSelectedModes((prev) => ({ ...prev, [product.id]: opt.id }))}
                          className={`rounded-xl border px-1.5 py-2 text-center transition ${isSelected ? "border-pink-500 bg-pink-50 shadow-xs dark:border-violet-500 dark:bg-violet-950/50" : "border-zinc-200/80 bg-zinc-50/50 opacity-85 hover:opacity-100 dark:border-zinc-800 dark:bg-white/[0.02]"}`}
                        >
                          <p className="truncate text-[9px] font-bold text-zinc-600 dark:text-zinc-300">{opt.label}</p>
                          <p className="mt-0.5 text-[11px] font-black text-pink-600 dark:text-violet-300">{opt.price.toLocaleString("vi-VN")}đ</p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-2 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => onAdd(adjustedProduct, 1)}
                      className="rounded-xl border border-pink-300 bg-pink-50/80 px-2.5 py-2 text-[10px] font-extrabold text-pink-700 transition hover:bg-pink-100 dark:border-violet-700 dark:bg-violet-950/40 dark:text-violet-200"
                      title="Thêm vào giỏ hàng"
                    >
                      🛒 Thêm giỏ
                    </button>
                    <button
                      type="button"
                      onClick={() => onAdd(adjustedProduct, 1)}
                      className="kawaii-button-primary flex-1 py-2 text-[10px] font-black tracking-wide"
                    >
                      MUA NGAY · {currentOpt.price.toLocaleString("vi-VN")}đ
                    </button>
                    {currentOpt.id === "gift" && (
                      <button
                        type="button"
                        onClick={() => onGift(adjustedProduct)}
                        className="rounded-xl border border-pink-200 px-2.5 py-2 text-[10px] font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200"
                      >
                        🎁 Tặng
                      </button>
                    )}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
      {visibleCount < filtered.length && (
        <div ref={loadMoreRef} className="py-3 text-center">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + 24)}
            className="rounded-full border border-pink-200 bg-white px-4 py-2 text-[10px] font-bold text-pink-700 dark:border-violet-800 dark:bg-[#1a1725] dark:text-violet-200"
          >
            Đang hiện {Math.min(visibleCount, filtered.length)} / {filtered.length} món · Tải thêm
          </button>
        </div>
      )}
      {filtered.length === 0 && <EmptyState message="Không tìm thấy gói Decor phù hợp." />}
      {previewProduct && typeof document !== "undefined" && createPortal(
        React.createElement(
          "div",
          {
            id: "decor-preview-box",
            role: "dialog",
            "aria-modal": true,
            className: "fixed inset-0 z-[300] flex items-start justify-center overflow-y-auto bg-black/65 p-3 backdrop-blur-md sm:items-center sm:p-6",
            onMouseDown: (e) => {
              if (e.target === e.currentTarget) {
                setBundleProfileOpen(false);
                setPreviewProduct(null);
              }
            },
          },
          React.createElement(
            "div",
            {
              className: "w-full max-w-[368px] rounded-[28px] border border-pink-200 bg-white/95 p-3.5 shadow-2xl dark:border-violet-800/70 dark:bg-[#1a1725]/95",
            },
            React.createElement(
              "div",
              { className: "mb-2 flex items-center justify-between px-1" },
              React.createElement(
                "span",
                { className: "text-[11px] font-extrabold text-pink-700 dark:text-violet-200" },
                previewProduct.decorType === "bundle" || previewProduct.decorType === "bundle-combo"
                  ? previewProduct.name
                  : "Xem thử trên hồ sơ Discord",
              ),
              React.createElement(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    setBundleProfileOpen(false);
                    setPreviewProduct(null);
                  },
                  className: "flex h-8 w-8 items-center justify-center rounded-full bg-pink-100 text-xs font-bold text-pink-700 hover:bg-pink-200 dark:bg-violet-950 dark:text-violet-200",
                },
                "✕"
              )
            ),
            previewProduct.decorType === "bundle" || previewProduct.decorType === "bundle-combo"
              ? React.createElement(DiscordBundlePreview, {
                  product: previewProduct,
                  avatarUrl: linkedDiscord?.avatarUrl ?? avatarUrl,
                  profile: {
                    ...linkedDiscord,
                    displayName: linkedDiscord?.global_name || linkedDiscord?.globalName || linkedDiscord?.displayName || profileName,
                    username: linkedDiscord?.username || "sarangbadaneun",
                    avatarUrl: linkedDiscord?.avatarUrl || avatarUrl,
                    bannerUrl: linkedDiscord?.bannerUrl || bannerUrl,
                    bio: linkedDiscord?.bio || profileBio,
                    customStatus: linkedDiscord?.customStatus || "☁️ Chilling in Sachi Cloud",
                  },
                  onOpenProfile: () => setBundleProfileOpen(true),
                })
              : React.createElement(DiscordProfileCard, {
                  product: previewProduct,
                  profileName: linkedDiscord?.global_name || linkedDiscord?.globalName || linkedDiscord?.displayName || profileName,
                  profileBio,
                  avatarUrl: linkedDiscord?.avatarUrl ?? avatarUrl,
                  bannerUrl: linkedDiscord?.bannerUrl ?? bannerUrl,
                }),
            React.createElement(
              "p",
              { className: "mt-2.5 text-center text-[11px] font-medium text-zinc-600 dark:text-zinc-300" },
              previewProduct.decorType === "bundle" || previewProduct.decorType === "bundle-combo"
                ? "Chọn một vật phẩm để xem riêng hoặc mở hồ sơ để xem cả gói."
                : "Đây là hồ sơ Discord của bạn — decor sẽ hiển thị đúng như vậy."
            )
          )
        ),
        document.body
      )}
      {previewProduct &&
        (previewProduct.decorType === "bundle" || previewProduct.decorType === "bundle-combo") &&
        bundleProfileOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[310] flex items-start justify-center overflow-y-auto bg-black/75 px-3 py-4 backdrop-blur-md sm:py-8"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setBundleProfileOpen(false);
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-label={`Xem thử ${previewProduct.name} trên hồ sơ Discord`}
              className="w-full max-w-[390px] overflow-visible rounded-3xl border border-pink-200 bg-white/95 p-3 shadow-2xl dark:border-violet-800/70 dark:bg-[#1a1725]/95"
            >
              <div className="mb-2 flex items-center justify-between px-1">
                <h2 className="text-[11px] font-extrabold text-pink-700 dark:text-violet-200">
                  Xem thử trên hồ sơ Discord
                </h2>
                <button
                  type="button"
                  onClick={() => setBundleProfileOpen(false)}
                  aria-label="Đóng xem thử hồ sơ"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-pink-100 text-xs font-bold text-pink-700 hover:bg-pink-200 dark:bg-violet-950 dark:text-violet-200"
                >
                  ✕
                </button>
              </div>
              <DiscordProfileCard
                key={previewProduct.sku}
                product={previewProduct}
                profileName={linkedDiscord?.global_name || linkedDiscord?.globalName || linkedDiscord?.displayName || profileName}
                profileBio={profileBio}
                avatarUrl={linkedDiscord?.avatarUrl ?? avatarUrl}
                bannerUrl={linkedDiscord?.bannerUrl ?? bannerUrl}
              />
            </section>
          </div>,
          document.body,
        )}
      {profileOpen && typeof document !== "undefined" && createPortal((
        <div className="fixed inset-0 z-[300] flex items-start justify-center overflow-y-auto bg-black/60 p-3 backdrop-blur-md sm:items-center sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) setProfileOpen(false); }}>
          <section role="dialog" aria-modal="true" className="stream-panel w-full max-w-md space-y-3 rounded-3xl bg-white p-5 dark:bg-[#1a1725]">
            <h2 className="font-black">Hồ sơ của tôi · bản xem trước</h2>
            <DiscordProfileCard profileName={linkedDiscord?.global_name || linkedDiscord?.globalName || linkedDiscord?.displayName || profileName} avatarUrl={linkedDiscord?.avatarUrl ?? avatarUrl} bannerUrl={linkedDiscord?.bannerUrl ?? bannerUrl} profileBio={profileBio} />
            <button onClick={() => setProfileOpen(false)} className="w-full rounded-xl bg-pink-600 py-2.5 text-xs font-bold text-white dark:bg-violet-600">Đóng</button>
          </section>
        </div>
      ), document.body)}
    </div>
  );
}

function CatalogGuide({ category }: { category: CatalogCategory }) {
  return (
    <section className="grid gap-3 rounded-2xl border border-pink-100 bg-white p-4 text-xs dark:border-violet-900/50 dark:bg-[#1a1725] sm:grid-cols-2">
      {category === "discord" ? (
        <>
          <div className="rounded-xl bg-pink-50 p-3 dark:bg-white/5"><strong>Không Nitro / Có Nitro</strong><p className="mt-1 text-[10px] leading-4 text-zinc-500">Chọn điều kiện tương thích theo mô tả gói và tài khoản Discord của bạn.</p></div>
          <div className="rounded-xl bg-violet-50 p-3 dark:bg-white/5"><strong>Gift (Link tặng)</strong><p className="mt-1 text-[10px] leading-4 text-zinc-500">Link gift là lựa chọn gửi quà. Hãy xem thông tin shop tham chiếu trước khi đặt.</p></div>
        </>
      ) : (
        <>
          <div className="rounded-xl bg-pink-50 p-3 dark:bg-white/5"><strong>Nitro Boost</strong><p className="mt-1 text-[10px] leading-4 text-zinc-500">Gói Nitro có Boost; thời hạn và phương thức login/gift được ghi trên từng sản phẩm.</p></div>
          <div className="rounded-xl bg-violet-50 p-3 dark:bg-white/5"><strong>Nitro Basic</strong><p className="mt-1 text-[10px] leading-4 text-zinc-500">Gói cơ bản 1 tháng hoặc 1 năm. Xác nhận tương thích trước khi sử dụng.</p></div>
        </>
      )}
      <p className="text-[9px] leading-4 text-amber-700 dark:text-amber-300 sm:col-span-2">Thông tin, điều kiện và giá hiện là dữ liệu demo do shop cung cấp; vui lòng kiểm tra kênh bán chính thức. Không có xác minh Discord trong prototype.</p>
    </section>
  );
}

export function OverviewView({
  products = [],
  reviews = [],
  faqs = [],
  query,
  onQueryChange,
  saleTime,
  onAdd,
  onNavigate,
  onGift,
  onDetail,
}: {
  products?: CatalogProduct[];
  reviews?: CustomerFeedback[];
  faqs?: StoreFaq[];
  query: string;
  onQueryChange: (value: string) => void;
  saleTime: string;
  onAdd: (product: CatalogProduct, quantity: number) => void;
  onNavigate: (tab: "nitro" | "discord" | "premium" | "accounts" | "booking" | "feedback") => void;
  onGift?: (product: CatalogProduct) => void;
  onDetail?: (product: CatalogProduct) => void;
}) {
  const normalized = query.trim().toLocaleLowerCase("vi");
  const results = products.filter((product) =>
    product.name.toLocaleLowerCase("vi").includes(normalized),
  );
  const saleIds = ["dieu-van-buom", "spotify-premium", "canva-pro"];
  const flashProducts = products.filter((product) => saleIds.includes(product.id));

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <SectionHeading
          eyebrow="SACHI QUICK FINDER"
          title="Tìm món bạn đang cần"
          description="Tìm nhanh theo tên trong toàn bộ danh mục của cửa hàng."
          icon={<Search className="h-5 w-5" />}
        />
        <label className="flex items-center gap-3 rounded-2xl border border-pink-200 bg-white/85 px-4 py-3 shadow-sm dark:border-violet-900/50 dark:bg-[#1a1725]">
          <Search className="h-4 w-4 shrink-0 text-pink-500 dark:text-violet-300" />
          <input
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Ví dụ: Nitro, Gmail, Spotify..."
            aria-label="Tìm sản phẩm"
            className="w-full bg-transparent text-sm outline-none placeholder:text-zinc-400"
          />
          {query && (
            <button onClick={() => onQueryChange("")} className="text-xs font-bold text-pink-600 dark:text-violet-300">
              Xóa
            </button>
          )}
        </label>
        {query && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {results.map((product) => (
              <ProductCard key={product.id} product={product} onAdd={onAdd} onGift={onGift} onDetail={onDetail} />
            ))}
            {results.length === 0 && <EmptyState message="Không tìm thấy sản phẩm trùng khớp." />}
          </div>
        )}
      </section>

      <section className="stream-panel rounded-3xl border border-rose-200 bg-gradient-to-r from-rose-100 via-pink-50 to-amber-50 p-5 dark:border-violet-900/50 dark:from-[#2b1d3c] dark:via-[#211a35] dark:to-[#30203c] sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-black tracking-[0.18em] text-rose-600 dark:text-violet-300">FLASH SALE · DEMO OFFER</p>
            <h2 className="mt-1 text-xl font-black">{saleTime}</h2>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">
              Ưu đãi tham khảo trên các gói được chọn · thời gian đếm ngược demo.
            </p>
          </div>
          <span className="rounded-2xl bg-white/70 px-4 py-2 text-xs font-extrabold text-pink-700 dark:bg-black/15 dark:text-violet-200">
            <Clock3 className="mr-1 inline h-4 w-4" /> Deal trong ngày
          </span>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
          {flashProducts.map((product) => (
            <ProductCard key={product.id} product={product} onAdd={onAdd} onGift={onGift} onDetail={onDetail} flashSale />
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <SectionHeading
          eyebrow="KIND WORDS"
          title="Góc lời thương 5 sao"
          description="Đánh giá chỉ hiển thị sau khi khách hoàn thành đơn và Admin duyệt công khai."
          icon={<Heart className="h-5 w-5" />}
        />
        <div className="grid gap-3 md:grid-cols-3">
          {reviews.length === 0 ? <EmptyState message="Chưa có đánh giá thật được Admin duyệt." /> : reviews.map((review, index) => (
            <article key={`${review.name}-${index}`} data-stream-label="HAPPY NOTES" className="stream-widget rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]">
              <div className="flex items-center gap-1 text-amber-400" aria-label="5 trên 5 sao">
                {Array.from({ length: 5 }, (_, star) => <Star key={star} className="h-3.5 w-3.5 fill-current" />)}
              </div>
              <p className="mt-2 text-[9px] font-bold text-pink-600 dark:text-violet-300">{review.service}</p>
              <p className="mt-3 text-xs leading-5 text-zinc-600 dark:text-zinc-300">“{review.quote}”</p>
              <div className="mt-4 flex items-center justify-between">
                <p className="text-xs font-extrabold">{review.name}</p>
                <span className="rounded-full bg-pink-50 px-2.5 py-1 text-[9px] font-bold text-pink-700 dark:bg-violet-950/40 dark:text-violet-200">{review.rank}</span>
              </div>
            </article>
          ))}
        </div>
        <button onClick={() => onNavigate("feedback")} className="rounded-xl border border-pink-200 px-4 py-2.5 text-xs font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200">
          Xem tất cả Feedback khách hàng →
        </button>
      </section>

      <section className="space-y-4">
        <SectionHeading
          eyebrow="NEED A HAND?"
          title="Hỏi Sachi nhanh"
          description="Chạm vào câu hỏi để xem câu trả lời."
          icon={<CircleHelpIcon />}
        />
        <div className="grid gap-2 md:grid-cols-2">
          {faqs.map((faq, index) => (
            <details key={`${faq.question}-${index}`} className="stream-widget group rounded-2xl border border-pink-100 bg-white p-4 dark:border-violet-900/50 dark:bg-[#1a1725]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-xs font-bold">
                {faq.question}
                <ChevronDown className="h-4 w-4 shrink-0 transition group-open:rotate-180" />
              </summary>
              <p className="mt-3 border-t border-dashed border-pink-200 pt-3 text-xs leading-5 text-zinc-600 dark:border-violet-900 dark:text-zinc-300">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: "Discord Nitro", key: "nitro" as const, emoji: "💎", detail: "Boost & Basic" },
          { label: "Discord Decor", key: "discord" as const, emoji: "🎀", detail: "Trang trí profile" },
          { label: "Tài khoản Premium", key: "premium" as const, emoji: "💎", detail: "Gói tiện ích số" },
          { label: "Clone & Gmail", key: "accounts" as const, emoji: "📩", detail: "Kho có bảo hành" },
          { label: "Game, Tarot & Des", key: "booking" as const, emoji: "🔮", detail: "Bạn đồng hành & sáng tạo" },
        ].map((item) => (
          <button key={item.key} onClick={() => onNavigate(item.key)} className="cloud-button flex items-center gap-3 p-4 text-left transition hover:-translate-y-1">
            <span className="text-2xl">{item.emoji}</span>
            <span><span className="block text-xs font-extrabold">{item.label}</span><span className="mt-1 block text-[10px] text-zinc-500">{item.detail}</span></span>
            <ArrowRight className="ml-auto h-4 w-4 shrink-0" />
          </button>
        ))}
      </section>
    </div>
  );
}

export function BuffView({
  services,
  onDetail,
}: {
  services?: BuffService[];
  onDetail: (service: BuffService) => void;
}) {
  const safeServices = services ?? [];

  return (
    <div className="space-y-5">
      <SectionHeading eyebrow="GROW TOGETHER" title="Dịch vụ Buff MXH" description="Chọn dịch vụ để xem server, số lượng, hướng dẫn và tạo đơn trong trang chi tiết." icon={<TrendingUp className="h-5 w-5" />} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {safeServices.map((service) => <button key={service.id} type="button" onClick={() => onDetail(service)} className="stream-widget group flex min-h-44 flex-col rounded-3xl border border-pink-100 bg-white p-5 text-left transition hover:-translate-y-1 hover:border-pink-300 hover:shadow-lg dark:border-violet-900/50 dark:bg-[#1a1725] dark:hover:border-violet-600" aria-label={`Xem chi tiết ${service.name}`}>
          <div className="flex items-start gap-3"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-pink-50 text-2xl dark:bg-white/5">{service.icon}</span><div className="min-w-0 flex-1"><span className="inline-flex rounded-full bg-pink-50 px-2 py-1 text-[9px] font-bold text-pink-700 dark:bg-violet-950/40 dark:text-violet-200">Buff MXH</span><h3 className="mt-2 text-sm font-extrabold">{service.name}</h3></div></div>
          <p className="mt-3 text-[10px] leading-5 text-zinc-500">Nhiều server/gói lựa chọn · link và số lượng nhập trong trang chi tiết.</p>
          <div className="mt-auto flex items-end justify-between gap-2 pt-4"><span><span className="block text-[9px] text-zinc-500">Giá từ / 1.000</span><strong className="text-base font-black text-pink-600 dark:text-violet-300">{service.pricePer1k.toLocaleString("vi-VN")}đ</strong></span><span className="inline-flex items-center gap-1 rounded-xl bg-pink-600 px-3 py-2 text-[10px] font-bold text-white dark:bg-violet-600">Xem chi tiết <ArrowRight className="h-3.5 w-3.5" /></span></div>
        </button>)}
      </div>
    </div>
  );
}

export function BookingView({
  talents,
  onMessage,
  onBook,
  onTip,
  onOfflineNotice,
}: {
  talents?: BookingTalent[];
  onMessage: (staffId: string) => void;
  onBook: (talent: BookingTalent) => void;
  onTip: (staffId: string) => void;
  onOfflineNotice?: (talent: BookingTalent) => void;
}) {
  const [filter, setFilter] = useState<"all" | "tarot" | "game" | "design" | "chill">("all");
  const safeTalents = talents ?? [];
  const filtered = safeTalents.filter((talent) => filter === "all" || talent.type === filter);
  const filters = [
    { key: "all", label: "Tất cả" },
    { key: "tarot", label: "Tarot & Bài Tây" },
    { key: "game", label: "Chơi Game (Duo)" },
    { key: "design", label: "Design / Des đồ" },
    { key: "chill", label: "Tâm sự & Chill" },
  ] as const;
  return (
    <div className="space-y-5">
      <SectionHeading
        eyebrow="SACHI CREATOR & FRIENDS"
        title="Game, Tarot & Des"
        description="Tìm reader, bạn duo, designer hoặc người bạn trò chuyện; xem chuyên môn, giá và trạng thái nhận lịch."
        icon={<Heart className="h-5 w-5" />}
      />
      <div role="group" aria-label="Lọc dịch vụ" className="flex gap-2 overflow-x-auto pb-1">
        {filters.map((item) => (
          <button key={item.key} onClick={() => setFilter(item.key)} className={`shrink-0 rounded-full border px-3 py-2 text-[10px] font-bold ${filter === item.key ? "border-pink-600 bg-pink-600 text-white dark:border-violet-500 dark:bg-violet-600" : "border-pink-100 bg-white text-zinc-600 dark:border-violet-900 dark:bg-[#1a1725] dark:text-zinc-300"}`}>
            {item.label}
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((talent) => (
          <article key={talent.id} data-stream-label={talent.type.toUpperCase()} className="stream-widget flex flex-col rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]">
            <div className="flex items-start gap-3">
              <button type="button" onClick={() => onBook(talent)} aria-label={`Mở hồ sơ ${talent.name}`} className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-visible rounded-full border-2 border-pink-200 bg-pink-50 text-3xl dark:border-violet-800 dark:bg-violet-950/40">
                <span className="h-full w-full overflow-hidden rounded-full">{talent.avatarUrl ? <img src={talent.avatarUrl} alt={`Ảnh đại diện ${talent.name}`} className="h-full w-full object-cover" /> : talent.avatarEmoji}</span>
                <PresenceIndicator status={getPresenceStatus(talent)} className="absolute bottom-0.5 right-0.5 z-20 h-4 w-4 rounded-full border-2 border-white" />
              </button>
              <div className="min-w-0 flex-1"><h3 className="text-sm font-extrabold"><button type="button" onClick={() => onBook(talent)} className="text-left hover:text-pink-600 dark:hover:text-violet-300">{talent.name}</button></h3><span className="mt-1 inline-flex rounded-full bg-zinc-100 px-2 py-1 text-[9px] font-bold text-zinc-700 dark:bg-white/5 dark:text-zinc-200">{getPresenceLabel(getPresenceStatus(talent))}</span>{talent.customStatus?.trim() && <p className="mt-1 text-[9px] font-semibold text-pink-700 dark:text-violet-200">{talent.customStatus}</p>}</div>
            </div>
            <p className="mt-4 min-h-10 text-xs leading-5 text-zinc-600 dark:text-zinc-300">{talent.bio}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">{(talent.badges ?? []).map((badge) => <span key={badge} className="rounded-full bg-pink-50 px-2.5 py-1 text-[9px] font-semibold text-pink-700 dark:bg-violet-950/40 dark:text-violet-200">{badge}</span>)}</div>
            <p className="mt-3 rounded-xl bg-zinc-50 p-2.5 text-[10px] font-medium text-zinc-600 dark:bg-white/5 dark:text-zinc-300">{talent.voiceTag}</p>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
              <div><p className="font-black text-pink-600 dark:text-violet-300">Từ {talent.price.toLocaleString("vi-VN")}đ</p><p className="text-[9px] text-zinc-500">/ {talent.unit}</p></div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => { if (getPresenceStatus(talent) === "offline") onOfflineNotice?.(talent); onMessage(talent.staffId ?? "support"); }} className="inline-flex items-center gap-1 rounded-xl border border-pink-200 px-3 py-2 text-[10px] font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200"><MessageCircle className="h-3.5 w-3.5" /> Nhắn riêng</button>
                <button onClick={() => onTip(talent.staffId ?? "support")} className="rounded-xl border border-rose-200 px-3 py-2 text-[10px] font-bold text-rose-600 dark:border-rose-900 dark:text-rose-300">Tip 💖</button>
                <button onClick={() => onBook(talent)} className="rounded-xl bg-pink-600 px-3 py-2 text-[10px] font-bold text-white dark:bg-violet-600">Bảng giá & mẫu</button>
              </div>
            </div>
          </article>
        ))}
      </div>
      {filtered.length === 0 && <EmptyState message="Chưa có hồ sơ phù hợp trong mục này." />}
    </div>
  );
}

export function RankingView({
  entries,
  period,
  onPeriodChange,
}: {
  entries?: LeaderboardEntry[];
  period: "this-month" | "last-month" | "all-time";
  onPeriodChange: (period: "this-month" | "last-month" | "all-time") => void;
}) {
  const multiplier = period === "last-month" ? 0.72 : period === "all-time" ? 1.45 : 1;
  const ranked = (entries ?? []).map((entry) => ({ ...entry, spend: Math.round(entry.spend * multiplier) })).sort((a, b) => b.spend - a.spend);
  const podiumOrder = [3, 1, 0, 2, 4];
  const medals = ["🥇", "🥈", "🥉", "🏅", "🎖️"];
  return (
    <div className="space-y-5">
      <SectionHeading eyebrow="SACHI COMMUNITY" title="Bục vinh danh" description="Bảng xếp hạng mẫu theo tổng chi tiêu trong từng khoảng thời gian." icon={<Medal className="h-5 w-5" />} action={<select value={period} onChange={(event) => onPeriodChange(event.target.value as typeof period)} className="rounded-xl border border-pink-200 bg-white px-3 py-2 text-xs font-bold dark:border-violet-900 dark:bg-[#1a1725]"><option value="this-month">Tháng này</option><option value="last-month">Tháng trước</option><option value="all-time">Từ trước tới nay</option></select>} />
      <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {podiumOrder.map((rankIndex) => {
          const entry = ranked[rankIndex];
          if (!entry) return null;
          const rank = rankIndex + 1;
          return (
            <article key={`${entry.name}-${rank}`} className={`stream-widget flex min-h-52 flex-col items-center rounded-3xl border border-pink-100 bg-white p-4 text-center dark:border-violet-900/50 dark:bg-[#1a1725] ${rank === 1 ? "col-span-2 py-6 sm:col-span-3 sm:py-7 lg:col-span-1 lg:-translate-y-5 lg:py-8" : ""}`}>
              <span className="text-2xl">{medals[rank - 1]} <span className="text-xs">TOP {rank}</span></span>
              <span className={`my-3 flex items-center justify-center rounded-full border-4 ${rank === 1 ? "h-16 w-16 border-amber-300 text-3xl" : "h-14 w-14 border-zinc-200 text-2xl dark:border-violet-900"}`}>{entry.avatar}</span>
              <h3 className="text-sm font-black">{entry.anonymous ? "Khách ẩn danh" : entry.name}</h3>
              <span className="mt-1 rounded-full bg-pink-50 px-3 py-1 text-[10px] font-bold text-pink-700 dark:bg-violet-950/40 dark:text-violet-200">{entry.title}</span>
              <p className="mt-2 text-xs font-extrabold">{entry.spend.toLocaleString("vi-VN")}đ</p>
            </article>
          );
        })}
      </div>
      <div className="stream-panel rounded-3xl border border-pink-100 bg-white p-4 dark:border-violet-900/50 dark:bg-[#1a1725]">
        <h3 className="mb-3 text-sm font-extrabold">Bảng xếp hạng · Top 6 trở đi</h3>
        <ol className="space-y-2">{ranked.slice(5).map((entry, index) => <li key={`${entry.name}-${index}`} className="flex items-center gap-3 rounded-xl bg-zinc-50 px-3 py-2.5 text-xs dark:bg-white/5"><span className="w-7 font-black text-pink-500">#{index + 6}</span><span className="text-lg">{entry.avatar}</span><span className="flex-1 font-bold">{entry.anonymous ? "Khách ẩn danh" : entry.name}<small className="ml-2 text-[9px] font-medium text-zinc-500">{entry.title}</small></span><strong>{entry.spend.toLocaleString("vi-VN")}đ</strong></li>)}</ol>
        {ranked.length <= 5 && <p className="py-2 text-center text-xs text-zinc-500">Chưa có thành viên xếp từ hạng #6 trở đi.</p>}
      </div>
    </div>
  );
}

export function FeedbackView({
  feedback = [],
  orders = [],
  memberName,
  onSubmit,
}: {
  feedback?: CustomerFeedback[];
  orders?: StoreOrder[];
  memberName: string;
  onSubmit: (entry: Omit<CustomerFeedback, "id" | "approvalStatus"> & { orderId: string }) => void;
}) {
  const [filter, setFilter] = useState<"all" | CustomerFeedback["category"]>("all");
  const [orderId, setOrderId] = useState("");
  const [quote, setQuote] = useState("");
  const [category, setCategory] = useState<CustomerFeedback["category"]>("digital");
  const [imageUrl, setImageUrl] = useState("");
  const [formError, setFormError] = useState("");
  const [lightbox, setLightbox] = useState("");
  const safeFeedback = feedback ?? [];
  const safeOrders = orders ?? [];
  const visibleFeedback = safeFeedback.filter((item) => item.approvalStatus === "approved");
  const filtered = visibleFeedback.filter((item) => filter === "all" || item.category === filter);
  const uploadFeedbackImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 1_500_000) {
      setFormError("Chọn ảnh hợp lệ có dung lượng tối đa 1.5 MB.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setFormError("Không đọc được ảnh Feedback.");
        return;
      }
      setImageUrl(reader.result);
      setFormError("");
    };
    reader.onerror = () => setFormError("Không thể đọc ảnh đã chọn.");
    reader.readAsDataURL(file);
    event.target.value = "";
  };
  const submitFeedback = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const order = safeOrders.find((item) => item.id.toLowerCase() === orderId.trim().toLowerCase() && getOrderStage(item.status) === 2);
    if (!order) {
      setFormError("Mã đơn không tồn tại hoặc đơn chưa hoàn thành.");
      return;
    }
    onSubmit({
      orderId: order.id,
      name: memberName.trim() || order.discordName || "Khách Sachi",
      rank: "Khách hàng",
      service: order.items.join(", "),
      category,
      quote: quote.trim(),
      stars: 5,
      ...(imageUrl ? { imageUrl } : {}),
    });
    setOrderId("");
    setQuote("");
    setImageUrl("");
    setFormError("");
  };
  const filters = [
    { key: "all", label: "Tất cả" },
    { key: "tarot", label: "Tarot & Bài Tây" },
    { key: "design", label: "Des đồ" },
    { key: "rank", label: "Cày thuê & SSM" },
    { key: "digital", label: "Discord & Clone" },
  ] as const;
  const categoryLabel: Record<CustomerFeedback["category"], string> = {
    tarot: "Tarot & Bài Tây",
    design: "Des đồ",
    rank: "Cày thuê & SSM",
    digital: "Discord & Clone",
  };
  return (
    <div className="space-y-5">
      <SectionHeading eyebrow="REAL STORIES · DEMO DATA" title="Feedback Khách Hàng" description="Chỉ đơn đã hoàn thành mới gửi được đánh giá. Feedback mới sẽ chờ Admin duyệt trước khi công khai." icon={<Star className="h-5 w-5" />} />
      <form onSubmit={submitFeedback} className="stream-panel grid gap-3 rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725] sm:grid-cols-2">
        <h3 className="text-sm font-extrabold sm:col-span-2">Viết Feedback nhận 2.000đ Xu (sau khi duyệt)</h3>
        <input required value={orderId} onChange={(event) => setOrderId(event.target.value)} placeholder="Mã đơn đã hoàn thành" className={inputClass} />
        <select value={category} onChange={(event) => setCategory(event.target.value as CustomerFeedback["category"])} className={inputClass}><option value="tarot">Tarot & Bài Tây</option><option value="design">Des đồ</option><option value="rank">Cày thuê & SSM</option><option value="digital">Discord & Clone</option></select>
        <textarea required minLength={8} rows={3} value={quote} onChange={(event) => setQuote(event.target.value)} placeholder="Chia sẻ trải nghiệm của bạn" className={`${inputClass} sm:col-span-2`} />
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-pink-300 px-3 py-2 text-xs font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200"><Upload className="h-4 w-4" />{imageUrl ? "Đã đính kèm ảnh" : "Tải ảnh bill / kết quả tùy chọn"}<input type="file" accept="image/*" className="sr-only" onChange={uploadFeedbackImage} /></label>
        {imageUrl && <img src={imageUrl} alt="Xem trước Feedback" className="h-20 rounded-xl object-cover" />}
        {formError && <p role="alert" className="text-xs font-bold text-rose-600 sm:col-span-2">{formError}</p>}
        <button className="rounded-xl bg-pink-600 px-4 py-3 text-xs font-bold text-white dark:bg-violet-600 sm:col-span-2">Gửi Admin duyệt</button>
      </form>
      <div role="group" aria-label="Lọc feedback" className="flex gap-2 overflow-x-auto pb-1">
        {filters.map((item) => <button key={item.key} onClick={() => setFilter(item.key)} className={`shrink-0 rounded-full border px-3 py-2 text-[10px] font-bold ${filter === item.key ? "border-pink-600 bg-pink-600 text-white dark:border-violet-500 dark:bg-violet-600" : "border-pink-100 bg-white text-zinc-600 dark:border-violet-900 dark:bg-[#1a1725] dark:text-zinc-300"}`}>{item.label}</button>)}
      </div>
      {filtered.length === 0 ? <EmptyState message="Chưa có feedback trong danh mục này." /> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item, index) => {
            const category = item.category ?? "digital";
            return (
            <article key={`${item.name}-${item.service}-${index}`} data-stream-label="CUSTOMER FEEDBACK" className="stream-widget flex flex-col rounded-3xl border border-pink-100 bg-white p-4 dark:border-violet-900/50 dark:bg-[#1a1725]">
              <div className="flex items-start justify-between gap-3">
                <div><h3 className="text-sm font-extrabold">{item.name}</h3><p className="mt-1 text-[10px] text-pink-600 dark:text-violet-300">{item.service || "Dịch vụ Sachi"}</p></div>
                <span className="rounded-full bg-pink-50 px-2.5 py-1 text-[9px] font-bold text-pink-700 dark:bg-violet-950/40 dark:text-violet-200">{categoryLabel[category]}</span>
              </div>
              <div className="mt-3 flex items-center gap-1 text-amber-400" aria-label={`${item.stars ?? 5} trên 5 sao`}>
                {Array.from({ length: Math.min(5, Math.max(0, item.stars ?? 5)) }, (_, star) => <Star key={star} className="h-3.5 w-3.5 fill-current" />)}
                <span className="ml-1 text-[10px] font-bold text-zinc-500">{item.stars ?? 5}.0</span>
              </div>
              <p className="mt-3 min-h-16 text-xs leading-5 text-zinc-600 dark:text-zinc-300">“{item.quote}”</p>
              <div className="mt-auto overflow-hidden rounded-2xl border border-dashed border-pink-200 bg-pink-50/50 dark:border-violet-900 dark:bg-white/5">
                {item.imageUrl ? (
                  <button type="button" onClick={() => setLightbox(item.imageUrl ?? "")} aria-label={`Phóng to ảnh Feedback của ${item.name}`} className="block w-full"><img src={item.imageUrl} alt={`Ảnh bill hoặc kết quả của ${item.name}`} className="h-44 w-full object-cover" loading="lazy" /></button>
                ) : (
                  <div className="flex h-44 flex-col items-center justify-center text-center text-zinc-400"><span className="text-3xl">🧾</span><p className="mt-2 text-[10px] font-bold">Chưa có ảnh bill / kết quả</p><p className="mt-1 text-[9px]">Ảnh được thêm qua Admin Studio</p></div>
                )}
              </div>
            </article>
            );
          })}
        </div>
      )}
      {lightbox && <div role="dialog" aria-modal="true" aria-label="Ảnh Feedback phóng to" className="fixed inset-0 z-[130] flex items-center justify-center bg-black/85 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setLightbox(""); }}><button onClick={() => setLightbox("")} className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white" aria-label="Đóng ảnh"><X className="h-5 w-5" /></button><img src={lightbox} alt="Feedback phóng to" className="max-h-[90vh] max-w-full rounded-xl object-contain" /></div>}
    </div>
  );
}

type FeedbackGroup = "discord" | "accounts" | "premium" | "buff" | "ssm";

const feedbackGroupLabels: Record<FeedbackGroup, string> = {
  discord: "Discord Nitro & Decor",
  accounts: "Clone & Gmail",
  premium: "Tài khoản Premium",
  buff: "Buff MXH",
  ssm: "Cày SSM",
};

function productGroupForOrder(
  order: StoreOrder,
  products: CatalogProduct[],
  buffServices: BuffService[],
): FeedbackGroup | null {
  for (const id of order.productIds ?? []) {
    const product = products.find((item) => item.id === id);
    if (product?.category === "discord" || product?.category === "nitro") return "discord";
    if (product?.category === "accounts") return "accounts";
    if (product?.category === "premium") return "premium";
    if (product?.category === "buff" || buffServices.some((item) => item.id === id)) return "buff";
    if (product?.category === "events" || id.startsWith("event-")) return "ssm";
  }
  const summary = order.items.join(" ").toLocaleLowerCase("vi");
  if (/sổ sứ mệnh|\bssm\b|sự kiện/.test(summary)) return "ssm";
  if (/buff|tiktok|instagram|fanpage/.test(summary)) return "buff";
  if (/clone|gmail/.test(summary)) return "accounts";
  if (/spotify|netflix|canva|youtube premium/.test(summary)) return "premium";
  if (/discord|nitro|decor/.test(summary)) return "discord";
  return null;
}

function feedbackGroupForEntry(
  entry: CustomerFeedback,
  products: CatalogProduct[],
): FeedbackGroup | null {
  if (entry.productGroup && entry.productGroup !== "other") return entry.productGroup;
  const product = products.find((item) => item.id === entry.productId);
  if (product?.category === "discord" || product?.category === "nitro") return "discord";
  if (product?.category === "accounts") return "accounts";
  if (product?.category === "premium") return "premium";
  if (product?.category === "buff") return "buff";
  if (product?.category === "events") return "ssm";
  const value = `${entry.service} ${entry.quote}`.toLocaleLowerCase("vi");
  if (/sổ sứ mệnh|\bssm\b|sự kiện/.test(value) || entry.category === "rank") return "ssm";
  if (/buff|tiktok|instagram|fanpage/.test(value)) return "buff";
  if (/clone|gmail/.test(value)) return "accounts";
  if (/spotify|netflix|canva|youtube premium/.test(value)) return "premium";
  return entry.category === "digital" ? "discord" : null;
}

export function ShopProfileFeed({
  feedback = [],
  orders = [],
  products = [],
  buffServices = [],
  memberName,
  ownerBio = "",
  ownerBannerUrl = "",
  ownerAvatarUrl = "",
  ownerPresenceStatus = "online",
  ownerNote = "Đang online · Sẵn sàng tư vấn gói của bạn",
  posts = [],
  isAdmin = false,
  onPostsChange,
  onSubmit,
  onOwnerChange,
}: {
  feedback?: CustomerFeedback[];
  orders?: StoreOrder[];
  products?: CatalogProduct[];
  buffServices?: BuffService[];
  memberName: string;
  ownerBio?: string;
  ownerBannerUrl?: string;
  ownerAvatarUrl?: string;
  ownerPresenceStatus?: PresenceStatus;
  ownerNote?: string;
  posts?: ShopSocialPost[];
  isAdmin?: boolean;
  onPostsChange: (posts: ShopSocialPost[]) => void;
  onSubmit: (entry: Omit<CustomerFeedback, "id" | "approvalStatus"> & { orderId: string }) => void;
  onOwnerChange?: (patch: { bannerUrl?: string; avatarUrl?: string; status?: PresenceStatus; note?: string }) => void;
}) {
  const [filter, setFilter] = useState<"all" | FeedbackGroup>("all");
  const [orderId, setOrderId] = useState("");
  const [quote, setQuote] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [formError, setFormError] = useState("");
  const [lightbox, setLightbox] = useState("");
  const [postText, setPostText] = useState("");
  const [postImages, setPostImages] = useState<string[]>([]);
  const [postError, setPostError] = useState("");
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const safeFeedback = feedback ?? [];
  const safeOrders = orders ?? [];
  const safeProducts = products ?? [];
  const safeBuffServices = buffServices ?? [];
  const safePosts = posts ?? [];
  const visibleFeedback = safeFeedback.filter((item) => item.approvalStatus === "approved");
  const filteredFeedback = visibleFeedback.filter((item) => {
    if (filter === "all") return true;
    return feedbackGroupForEntry(item, safeProducts) === filter;
  });
  const eligibleOrders = safeOrders.filter(
    (order) => getOrderStage(order.status) === 2 && productGroupForOrder(order, safeProducts, safeBuffServices) !== null,
  );
  const selectedOrder = eligibleOrders.find((order) => order.id === orderId);
  const selectedGroup = selectedOrder
    ? productGroupForOrder(selectedOrder, safeProducts, safeBuffServices)
    : null;

  const readImages = async (files: FileList | null, maxCount: number) => {
    if (!files?.length) return [];
    const selected = Array.from(files);
    if (selected.length > maxCount || selected.some((file) => !file.type.startsWith("image/") || file.size > 700_000)) {
      throw new Error(`Chọn tối đa ${maxCount} ảnh, mỗi ảnh nhỏ hơn 700 KB.`);
    }
    return Promise.all(selected.map((file) => new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Không đọc được ảnh."));
      reader.onerror = () => reject(new Error("Không thể đọc một trong các ảnh đã chọn."));
      reader.readAsDataURL(file);
    })));
  };

  const uploadFeedbackImage = async (event: ChangeEvent<HTMLInputElement>) => {
    try {
      const images = await readImages(event.target.files, 1);
      setImageUrl(images[0] ?? "");
      setFormError("");
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : "Không thể tải ảnh Feedback.");
    } finally {
      event.target.value = "";
    }
  };

  const uploadPostImages = async (event: ChangeEvent<HTMLInputElement>) => {
    try {
      const images = await readImages(event.target.files, 5);
      setPostImages((current) => [...current, ...images].slice(0, 5));
      setPostError("");
    } catch (caught) {
      setPostError(caught instanceof Error ? caught.message : "Không thể tải ảnh bài viết.");
    } finally {
      event.target.value = "";
    }
  };

  const submitFeedback = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const order = eligibleOrders.find((item) => item.id === orderId.trim());
    const group = order ? productGroupForOrder(order, safeProducts, safeBuffServices) : null;
    if (!order || !group) {
      setFormError("Chọn mã đơn trong lịch sử có trạng thái Đã hoàn thành thuộc một trong các mảng.");
      return;
    }
    const productId = (order.productIds ?? []).find((id) =>
      productGroupForOrder({ ...order, productIds: [id] }, safeProducts, safeBuffServices) === group,
    );
    onSubmit({
      orderId: order.id,
      productId,
      productGroup: group,
      name: memberName.trim() || order.discordName || "Khách Sachi",
      rank: "Khách hàng",
      service: order.items.join(", "),
      category: group === "ssm" || group === "buff" ? "rank" : "digital",
      quote: quote.trim(),
      stars: 5,
      ...(imageUrl ? { imageUrl } : {}),
    });
    setOrderId("");
    setQuote("");
    setImageUrl("");
    setFormError("");
  };

  const publishPost = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isAdmin) return;
    if (!postText.trim() && postImages.length === 0) {
      setPostError("Thêm nội dung hoặc ít nhất một ảnh.");
      return;
    }
    const post: ShopSocialPost = {
      id: `shop-post-${Date.now().toString(36)}`,
      text: postText.trim(),
      imageUrls: postImages,
      createdAt: new Date().toISOString(),
      likes: 0,
      likedBy: [],
      comments: [],
    };
    onPostsChange([post, ...safePosts].slice(0, 30));
    setPostText("");
    setPostImages([]);
    setPostError("");
  };

  const updatePost = (postId: string, update: (post: ShopSocialPost) => ShopSocialPost) => {
    onPostsChange(safePosts.map((post) => post.id === postId ? update(post) : post));
  };

  const addComment = (post: ShopSocialPost) => {
    const text = commentDrafts[post.id]?.trim();
    if (!text) return;
    updatePost(post.id, (current) => ({
      ...current,
      comments: [...(current.comments ?? []), {
        id: `comment-${Date.now().toString(36)}`,
        name: memberName.trim() || "Khách Sachi",
        text,
        createdAt: new Date().toISOString(),
      }],
    }));
    setCommentDrafts((current) => ({ ...current, [post.id]: "" }));
  };

  const toggleLike = (post: ShopSocialPost) => {
    const viewer = "local-visitor";
    const liked = (post.likedBy ?? []).includes(viewer);
    updatePost(post.id, (current) => ({
      ...current,
      likes: Math.max(0, current.likes + (liked ? -1 : 1)),
      likedBy: liked
        ? (current.likedBy ?? []).filter((id) => id !== viewer)
        : [...(current.likedBy ?? []), viewer],
    }));
  };

  const filterOptions: { key: "all" | FeedbackGroup; label: string }[] = [
    { key: "all", label: "Tất cả" },
    ...Object.entries(feedbackGroupLabels).map(([key, label]) => ({ key: key as FeedbackGroup, label })),
  ];
  const latestPosts = safePosts.slice(0, 10);

  return (
    <div className="space-y-6">
      <AdminSachiCard bannerUrl={ownerBannerUrl} avatarUrl={ownerAvatarUrl} bio={ownerBio} status={ownerPresenceStatus} note={ownerNote} isAdmin={isAdmin} onChange={onOwnerChange} />

      <section className="space-y-4">
        <SectionHeading eyebrow="SACHI SOCIAL" title="Bảng tin Chủ Shop" description="Thông báo mới, ưu đãi và cập nhật từ Sachi Service." icon={<MessageCircle className="h-5 w-5" />} />
        {isAdmin && <form onSubmit={publishPost} className="stream-panel rounded-3xl border border-pink-200 bg-white p-4 dark:border-violet-900/50 dark:bg-[#1a1725]">
          <p className="mb-2 text-xs font-extrabold">Đăng bài với quyền Admin</p>
          <textarea value={postText} onChange={(event) => setPostText(event.target.value)} rows={3} maxLength={2000} placeholder="Thông báo, khuyến mãi hoặc cập nhật từ shop..." className={inputClass} />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-pink-300 px-3 py-2 text-[10px] font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200"><Upload className="h-4 w-4" /> Thêm tối đa 5 ảnh <input type="file" accept="image/*" multiple className="sr-only" onChange={uploadPostImages} /></label>
            <span className="text-[9px] text-zinc-500">{postImages.length}/5 ảnh · tối đa 700 KB mỗi ảnh</span>
            <button className="kawaii-button-primary ml-auto px-4 py-2.5 text-xs">Đăng bài</button>
          </div>
          {postImages.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{postImages.map((url, index) => <button key={`${url.slice(0, 20)}-${index}`} type="button" onClick={() => setPostImages((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="relative h-16 w-16 overflow-hidden rounded-lg"><img src={url} alt={`Ảnh bài viết ${index + 1}`} className="h-full w-full object-cover" /><span className="absolute right-1 top-1 rounded-full bg-black/60 px-1 text-white">×</span></button>)}</div>}
          {postError && <p role="alert" className="mt-2 text-xs text-rose-600">{postError}</p>}
        </form>}
        {safePosts.length ? <div className="space-y-4">{safePosts.map((post) => {
          const liked = (post.likedBy ?? []).includes("local-visitor");
          return <article key={post.id} className="stream-widget rounded-3xl border border-pink-100 bg-white p-4 dark:border-violet-900/50 dark:bg-[#1a1725] sm:p-5">
            <header className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-pink-100">{ownerAvatarUrl ? <img src={ownerAvatarUrl} alt="" className="h-full w-full object-cover" /> : "🐰"}</span><div><h3 className="text-xs font-extrabold">Sachi Service</h3><time dateTime={post.createdAt} className="text-[9px] text-zinc-500">{new Date(post.createdAt).toLocaleString("vi-VN")}</time></div></header>
            {post.text && <p className="mt-4 whitespace-pre-wrap text-xs leading-5">{post.text}</p>}
            {(post.imageUrls ?? []).length > 0 && <div className={`mt-3 grid gap-2 ${(post.imageUrls ?? []).length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>{(post.imageUrls ?? []).map((url, index) => <button key={`${post.id}-${index}`} onClick={() => setLightbox(url)} className="max-h-80 overflow-hidden rounded-xl"><img src={url} alt={`Ảnh bài viết Sachi ${index + 1}`} className="max-h-80 w-full object-cover" loading="lazy" /></button>)}</div>}
            <div className="mt-3 flex items-center justify-between border-b border-zinc-100 pb-3 text-[10px] dark:border-zinc-800"><span>{post.likes} lượt thích</span><span>{(post.comments ?? []).length} bình luận</span></div>
            <button onClick={() => toggleLike(post)} className={`mt-3 inline-flex items-center gap-2 rounded-full px-3 py-2 text-[10px] font-bold ${liked ? "bg-rose-100 text-rose-600" : "bg-pink-50 text-pink-700 dark:bg-white/5 dark:text-violet-200"}`}><Heart className={`h-3.5 w-3.5 ${liked ? "fill-current" : ""}`} />{liked ? "Bỏ thích" : "Thả tim"}</button>
            <div className="mt-3 space-y-2">{(post.comments ?? []).map((comment) => <p key={comment.id} className="rounded-xl bg-zinc-50 px-3 py-2 text-[10px] dark:bg-white/5"><strong>{comment.name}</strong><span className="ml-2 text-zinc-600 dark:text-zinc-300">{comment.text}</span><time className="ml-2 text-[8px] text-zinc-400">{new Date(comment.createdAt).toLocaleString("vi-VN")}</time></p>)}</div>
            <div className="mt-3 flex gap-2"><input value={commentDrafts[post.id] ?? ""} onChange={(event) => setCommentDrafts((current) => ({ ...current, [post.id]: event.target.value }))} maxLength={500} placeholder="Viết bình luận..." className={`${inputClass} min-w-0 flex-1`} /><button onClick={() => addComment(post)} className="rounded-xl bg-pink-100 px-3 text-pink-700 dark:bg-violet-950/50 dark:text-violet-200" aria-label="Gửi bình luận"><MessageCircle className="h-4 w-4" /></button></div>
          </article>;
        })}</div> : <EmptyState message="Chưa có bài đăng. Admin có thể đăng thông báo đầu tiên." />}
      </section>

      <section className="space-y-4">
        <SectionHeading eyebrow="CUSTOMER REVIEWS" title="Đánh giá khách hàng" description="Chỉ đánh giá đã duyệt mới hiển thị. Mã đơn phải thuộc sản phẩm tương ứng và có trạng thái Đã hoàn thành." icon={<Star className="h-5 w-5" />} />
        <form onSubmit={submitFeedback} className="stream-panel grid gap-3 rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725] sm:grid-cols-2">
          <h3 className="text-sm font-extrabold sm:col-span-2">Gửi đánh giá sau khi hoàn thành đơn</h3>
          <select required value={orderId} onChange={(event) => { setOrderId(event.target.value); setFormError(""); }} className={inputClass}><option value="">Chọn đơn hoàn thành</option>{eligibleOrders.map((order) => <option key={order.id} value={order.id}>{order.id} · {order.items.join(", ")}</option>)}</select>
          <p className="self-center text-[10px] font-bold text-pink-700 dark:text-violet-200">{selectedGroup ? feedbackGroupLabels[selectedGroup] : "Nhóm dịch vụ sẽ lấy theo đơn"}</p>
          <textarea required minLength={8} rows={3} value={quote} onChange={(event) => setQuote(event.target.value)} placeholder="Chia sẻ trải nghiệm" className={`${inputClass} sm:col-span-2`} />
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-pink-300 px-3 py-2 text-xs font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200"><Upload className="h-4 w-4" />{imageUrl ? "Đã đính kèm ảnh" : "Tải ảnh bill (tùy chọn)"}<input type="file" accept="image/*" className="sr-only" onChange={(event) => void uploadFeedbackImage(event)} /></label>
          {imageUrl && <img src={imageUrl} alt="Xem trước ảnh Feedback" className="h-20 rounded-xl object-cover" />}
          {formError && <p role="alert" className="text-xs font-bold text-rose-600 sm:col-span-2">{formError}</p>}
          <button disabled={eligibleOrders.length === 0} className="rounded-xl bg-pink-600 px-4 py-3 text-xs font-bold text-white disabled:opacity-50 dark:bg-violet-600 sm:col-span-2">Gửi Admin duyệt</button>
          {eligibleOrders.length === 0 && <p className="text-[9px] text-zinc-500 sm:col-span-2">Chưa có đơn hoàn thành thuộc các danh mục này.</p>}
        </form>
        <div role="group" aria-label="Lọc đánh giá" className="flex gap-2 overflow-x-auto pb-1">{filterOptions.map((option) => <button key={option.key} onClick={() => setFilter(option.key)} className={`shrink-0 rounded-full border px-3 py-2 text-[10px] font-bold ${filter === option.key ? "border-pink-600 bg-pink-600 text-white dark:border-violet-500 dark:bg-violet-600" : "border-pink-100 bg-white text-zinc-600 dark:border-violet-900 dark:bg-[#1a1725] dark:text-zinc-300"}`}>{option.label}</button>)}</div>
        {filteredFeedback.length === 0 ? <EmptyState message="Chưa có Feedback trong danh mục này." /> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{filteredFeedback.map((item, index) => {
          const group = feedbackGroupForEntry(item, safeProducts);
          return <article key={item.id ?? item.orderId ?? `${item.name}-${index}`} className="stream-widget rounded-3xl border border-pink-100 bg-white p-4 dark:border-violet-900/50 dark:bg-[#1a1725]">
            <div className="flex items-start justify-between gap-3"><div><h3 className="text-sm font-extrabold">{item.name}</h3><p className="mt-1 text-[10px] text-pink-600 dark:text-violet-300">{item.service}</p></div><span className="rounded-full bg-pink-50 px-2.5 py-1 text-[9px] font-bold text-pink-700 dark:bg-violet-950/40 dark:text-violet-200">{group ? feedbackGroupLabels[group] : "Dịch vụ khác"}</span></div>
            <div className="mt-3 flex items-center gap-1 text-amber-400">{Array.from({ length: Math.min(5, Math.max(0, item.stars ?? 5)) }, (_, star) => <Star key={star} className="h-3.5 w-3.5 fill-current" />)}<span className="ml-1 text-[10px] font-bold text-zinc-500">{item.stars ?? 5}.0</span></div>
            <p className="mt-3 min-h-16 text-xs leading-5 text-zinc-600 dark:text-zinc-300">“{item.quote}”</p>
            {item.imageUrl ? <button onClick={() => setLightbox(item.imageUrl ?? "")} className="mt-3 block w-full overflow-hidden rounded-xl"><img src={item.imageUrl} alt={`Ảnh bill/kết quả của ${item.name}`} className="h-44 w-full object-cover" loading="lazy" /></button> : <div className="mt-3 flex h-36 items-center justify-center rounded-xl border border-dashed border-pink-200 text-3xl dark:border-violet-900">🧾</div>}
          </article>;
        })}</div>}
      </section>
      {lightbox && <div role="dialog" aria-modal="true" aria-label="Ảnh phóng to" className="fixed inset-0 z-[130] flex items-center justify-center bg-black/85 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setLightbox(""); }}><button onClick={() => setLightbox("")} className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white" aria-label="Đóng ảnh"><X className="h-5 w-5" /></button><img src={lightbox} alt="Ảnh phóng to" className="max-h-[90vh] max-w-full rounded-xl object-contain" /></div>}
    </div>
  );
}

export function RewardsView({
  memberName,
  onMemberNameChange,
  totalSpend,
  unlockSpend,
  points,
  reward,
  onSpin,
  onBlindBox,
  gachaClaimed,
  vouchers,
  usedVouchers,
  onUseVoucher,
  onCopyVoucher,
}: {
  memberName: string;
  onMemberNameChange: (value: string) => void;
  totalSpend: number;
  unlockSpend: number;
  points: number;
  reward: string;
  onSpin: () => void;
  onBlindBox: () => void;
  gachaClaimed: boolean;
  vouchers: { id: string; code: string; title: string; discountPercent?: number; discountFlat?: number; used: boolean }[];
  usedVouchers: { id: string; code: string; title: string; discountPercent?: number; discountFlat?: number; used: boolean }[];
  onUseVoucher: (voucher: { code: string; discountPercent?: number; discountFlat?: number }) => void;
  onCopyVoucher: (code: string) => void;
}) {
  const ranks = [
    { name: "Tân binh", target: 0 },
    { name: "Khoai tây", target: 500000 },
    { name: "Cơm trắng", target: 1200000 },
    { name: "Đại gia Sachi", target: 3000000 },
  ];
  const currentIndex = ranks.reduce((best, rank, index) => totalSpend >= rank.target ? index : best, 0);
  const currentRank = ranks[currentIndex];
  const nextRank = ranks[currentIndex + 1];
  const progress = nextRank
    ? Math.min(100, Math.round(((totalSpend - currentRank.target) / (nextRank.target - currentRank.target)) * 100))
    : 100;
  return (
    <div className="space-y-5">
      <SectionHeading eyebrow="SACHI CLUB" title="Thẻ thành viên & quà tặng" description="Đổi tên hiển thị, xem tiến trình VIP và thử quà demo." icon={<Gift className="h-5 w-5" />} />
      <div className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
        <section data-stream-label="MEMBER CARD" className="stream-panel rounded-3xl border border-pink-200 bg-gradient-to-br from-pink-100 via-white to-amber-50 p-5 dark:border-violet-800 dark:from-[#30203f] dark:via-[#211a35] dark:to-[#29203f] sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-black tracking-[0.18em] text-pink-600 dark:text-violet-300">SACHI CLOUD MEMBER</p><h2 className="mt-2 text-2xl font-black">{memberName || "Khách Sachi"}</h2><p className="mt-1 text-xs text-zinc-500">Hạng hiện tại · {currentRank.name}</p></div><span className="text-4xl">🌸</span></div>
          <label className="mt-5 block text-[10px] font-bold">Tên hiển thị trên thẻ<input value={memberName} onChange={(event) => onMemberNameChange(event.target.value)} maxLength={24} className={`${inputClass} mt-1.5`} /></label>
          <div className="mt-5 flex items-center justify-between text-xs"><span className="font-bold">Tiến trình lên hạng</span><span>{totalSpend.toLocaleString("vi-VN")}đ đã chi</span></div>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/80 dark:bg-black/20"><div className="h-full rounded-full bg-gradient-to-r from-pink-400 to-amber-300 transition-[width]" style={{ width: `${progress}%` }} /></div>
          <div className="mt-2 flex justify-between text-[9px] text-zinc-500"><span>{currentRank.name}</span><span>{nextRank ? `${nextRank.name} · còn ${(nextRank.target - totalSpend).toLocaleString("vi-VN")}đ` : "Đã đạt hạng cao nhất"}</span></div>
          <div className="mt-5 flex items-center justify-between rounded-2xl bg-white/70 p-3 dark:bg-black/15"><span className="text-xs font-bold">Sachi Coin</span><strong className="text-lg text-amber-600 dark:text-amber-300">🪙 {points}</strong></div>
        </section>

        <section data-stream-label="LUCKY DROP" className="stream-panel rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725] sm:p-7">
          <div className="flex items-start justify-between"><div><p className="text-[10px] font-black tracking-[0.18em] text-pink-600 dark:text-violet-300">GACHA · BLIND BOX</p><h2 className="mt-2 text-xl font-black">Một món quà bất ngờ?</h2></div><span className="text-4xl">🎁</span></div>
          <p className="mt-3 text-xs leading-5 text-zinc-500">Mốc Khoai tây mở từ {unlockSpend.toLocaleString("vi-VN")}đ đã chi. Bạn chỉ được nhận một phần quà duy nhất ở mốc này.</p>
          <div className="mt-5 grid grid-cols-2 gap-3"><button disabled={gachaClaimed || totalSpend < unlockSpend} onClick={onSpin} className="rounded-2xl bg-pink-600 px-3 py-3 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-45 dark:bg-violet-600">🎡 Quay may mắn</button><button disabled={gachaClaimed || totalSpend < unlockSpend} onClick={onBlindBox} className="rounded-2xl border border-pink-200 px-3 py-3 text-xs font-bold text-pink-700 disabled:cursor-not-allowed disabled:opacity-45 hover:bg-pink-50 dark:border-violet-800 dark:text-violet-200">🎁 Mở hộp mù</button></div>
          {!gachaClaimed && totalSpend < unlockSpend && <p className="mt-3 text-xs font-bold text-amber-700 dark:text-amber-300">Còn thiếu {(unlockSpend - totalSpend).toLocaleString("vi-VN")}đ để mở khóa.</p>}
          {gachaClaimed && <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-300">Đã nhận quà của mốc này.</p>}
          {reward && <div role="status" className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-bold text-amber-900 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-200">✨ Bạn nhận được: {reward}</div>}
          <div className="mt-5 flex flex-wrap gap-2 text-[9px] font-semibold text-zinc-500"><span className="rounded-full bg-zinc-100 px-2.5 py-1 dark:bg-white/5">Voucher 10k–50k</span><span className="rounded-full bg-zinc-100 px-2.5 py-1 dark:bg-white/5">Lượt Tarot demo</span><span className="rounded-full bg-zinc-100 px-2.5 py-1 dark:bg-white/5">Quà ngẫu nhiên</span></div>
        </section>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="stream-panel rounded-3xl bg-white p-5 dark:bg-[#1a1725]"><h2 className="text-sm font-black">Voucher & Quà của bạn</h2>{vouchers.length === 0 ? <p className="mt-3 text-xs text-zinc-500">Chưa có voucher hoặc quà còn hiệu lực.</p> : <div className="mt-3 space-y-2">{vouchers.map((item) => <article key={item.id} className="rounded-2xl border border-pink-100 bg-pink-50 p-3 dark:border-violet-900 dark:bg-violet-950/20"><p className="text-xs font-black">{item.title}</p><p className="mt-1 text-[10px] text-zinc-500">Mã: <strong>{item.code}</strong> · {item.discountPercent ? `Giảm ${item.discountPercent}%` : `Giảm ${(item.discountFlat ?? 0).toLocaleString("vi-VN")}đ`}</p><div className="mt-2 flex gap-2"><button onClick={() => onCopyVoucher(item.code)} className="rounded-lg border border-pink-200 px-2 py-1 text-[10px] font-bold">Sao chép mã</button><button onClick={() => onUseVoucher(item)} className="rounded-lg bg-pink-600 px-2 py-1 text-[10px] font-bold text-white">Dùng ngay</button></div></article>)}</div>}</section>
        <section className="stream-panel rounded-3xl bg-white p-5 dark:bg-[#1a1725]"><h2 className="text-sm font-black">Voucher & Quà đã dùng</h2>{usedVouchers.length === 0 ? <p className="mt-3 text-xs text-zinc-500">Chưa có voucher đã sử dụng.</p> : <div className="mt-3 space-y-2">{usedVouchers.map((item) => <div key={item.id} className="rounded-2xl bg-zinc-50 p-3 dark:bg-white/5"><p className="text-xs font-bold">{item.title}</p><p className="mt-1 text-[10px] text-zinc-500">{item.code} · <span className="font-bold text-zinc-600">Đã sử dụng</span></p></div>)}</div>}</section>
      </div>
    </div>
  );
}

export function OrdersView({
  orders = [],
  canManageStatuses = false,
  onOrderStatus,
  voucher,
  onVoucherChange,
  onApplyVoucher,
  onCopy,
  onOpenPolicy,
}: {
  orders?: StoreOrder[];
  canManageStatuses?: boolean;
  onOrderStatus?: (id: string, status: StoreOrder["status"]) => void;
  voucher: string;
  onVoucherChange: (value: string) => void;
  onApplyVoucher: () => void;
  onCopy: (value: string, label: string) => void;
  onOpenPolicy: () => void;
}) {
  const [orderLookupDraft, setOrderLookupDraft] = useState("");
  const [searchedOrderId, setSearchedOrderId] = useState("");
  const matchingOrder = orders.find(
    (order) => order.id.toLowerCase() === searchedOrderId.trim().toLowerCase(),
  );
  const visibleOrders = searchedOrderId
    ? matchingOrder
      ? [matchingOrder]
      : []
    : orders;

  return (
    <div className="space-y-5">
      <SectionHeading eyebrow="ORDER CENTER" title="Đơn hàng & Sachi Coin" description="Lịch sử demo, mã giảm giá và hướng dẫn nhận hàng." icon={<BadgeCheck className="h-5 w-5" />} action={<button onClick={onOpenPolicy} className="rounded-xl border border-pink-200 px-3 py-2 text-[10px] font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200">Chính sách & nhận hàng</button>} />
      <form onSubmit={(event) => { event.preventDefault(); setSearchedOrderId(orderLookupDraft.trim()); }} className="stream-panel flex flex-wrap gap-2 rounded-2xl border border-pink-100 bg-white p-4 dark:border-violet-900/50 dark:bg-[#1a1725]">
        <input value={orderLookupDraft} onChange={(event) => setOrderLookupDraft(event.target.value)} placeholder="Tra cứu nhanh bằng mã đơn hàng" aria-label="Mã đơn hàng cần tra cứu" className={`${inputClass} min-w-0 flex-1`} />
        <button type="submit" className="kawaii-button-primary px-4 py-2 text-[10px]">Tra cứu đơn</button>
        {searchedOrderId && <button type="button" onClick={() => { setSearchedOrderId(""); setOrderLookupDraft(""); }} className="rounded-xl border border-zinc-200 px-3 py-2 text-[10px] font-bold dark:border-zinc-700">Xem tất cả</button>}
        {searchedOrderId && !matchingOrder && <p role="status" className="w-full text-[10px] text-rose-600">Không tìm thấy mã đơn này trong dữ liệu trên thiết bị hiện tại.</p>}
      </form>
      <section className="stream-panel grid gap-3 rounded-3xl border border-pink-100 bg-white p-4 dark:border-violet-900/50 dark:bg-[#1a1725] sm:grid-cols-[1fr_auto] sm:p-5">
        <div><h3 className="text-sm font-extrabold">Voucher ưu đãi</h3><p className="mt-1 text-[10px] text-zinc-500">Thử mã SACHI10 hoặc NEWBIE · áp dụng cho giỏ hàng demo.</p></div>
        <div className="flex gap-2"><input value={voucher} onChange={(event) => onVoucherChange(event.target.value)} placeholder="Nhập mã giảm giá" className={`${inputClass} min-w-0 sm:w-48`} /><button onClick={onApplyVoucher} className="shrink-0 rounded-xl bg-pink-600 px-4 text-xs font-bold text-white dark:bg-violet-600">Áp dụng</button></div>
      </section>
      <section className="stream-panel rounded-3xl border border-pink-100 bg-white p-4 dark:border-violet-900/50 dark:bg-[#1a1725] sm:p-5">
        {visibleOrders.length === 0 ? <EmptyState message="Bạn chưa có đơn hàng nào. Đơn sẽ xuất hiện khi được tạo trên thiết bị này." /> : (
          <div className="space-y-3">{visibleOrders.map((order) => (
            <div key={order.id} className="space-y-2">
              <OrderTrackingCard order={order} onCopy={onCopy} canManageStatus={canManageStatuses} onStatusChange={(status) => onOrderStatus?.(order.id, status)} />
              <button onClick={() => onCopy(`Mã đơn: ${order.id}\nSản phẩm: ${order.items.join(", ")}\nTổng: ${order.total.toLocaleString("vi-VN")}đ`, "nội dung đơn")} className="inline-flex items-center gap-1.5 rounded-xl border border-pink-200 px-3 py-2 text-[10px] font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200"><Copy className="h-3.5 w-3.5" /> Copy nội dung đơn</button>
            </div>
          ))}</div>
        )}
      </section>
      <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-[10px] leading-5 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" /><p>Đơn và thông tin bàn giao hiện lưu trong localStorage trên thiết bị này; không nhập mật khẩu thật cho tới khi dữ liệu được chuyển sang backend có phân quyền.</p></div>
    </div>
  );
}

export function TopupView({
  bank,
  amount,
  onAmountChange,
  onCopy,
  onDemoTopup,
  discordInvite,
  reference,
  onNewReference,
  initialDiscordId,
  onDiscordIdChange,
}: {
  bank: ShopSettings["bank"];
  amount: number;
  onAmountChange: (value: number) => void;
  onCopy: (value: string, label: string) => void;
  onDemoTopup: (identity: { discordName: string; discordId: string }) => void;
  discordInvite: string;
  reference: string;
  onNewReference: () => void;
  initialDiscordId: string;
  onDiscordIdChange: (value: string) => void;
}) {
  const [discordName, setDiscordName] = useState("");
  const discordId = initialDiscordId;
  const [joinedServer, setJoinedServer] = useState(false);
  const MIN_AMOUNT = 2000;
  const options = [2000, 10000, 20000, 50000, 100000, 200000]
  const amountValid = Number.isFinite(amount) && amount >= MIN_AMOUNT;
  const transferContent = `${bank.transferPrefix} ${reference}`;
  const identityValid = discordName.trim().length > 1 && isDiscordId(discordId);
  const unlocked = identityValid && joinedServer && amountValid;
  const qrUrl = `https://img.vietqr.io/image/${encodeURIComponent(bank.bankId)}-${encodeURIComponent(bank.accountNumber)}-compact2.png?amount=${amountValid ? amount : MIN_AMOUNT}&addInfo=${encodeURIComponent(transferContent)}&accountName=${encodeURIComponent(bank.accountName)}`;

  const handleAmountInput = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, "").slice(0, 10);
    onAmountChange(digitsOnly ? Number(digitsOnly) : 0);
  };

  return (
    <div className="space-y-5">
      <SectionHeading eyebrow="SIMPLE & SECURE" title="Nạp tiền VietQR" description="Quét QR để điền sẵn thông tin chuyển khoản." icon={<Wallet className="h-5 w-5" />} />
      <div data-stream-label="WALLET TOP-UP" className="stream-panel grid rounded-3xl border border-pink-100 bg-white dark:border-violet-900/50 dark:bg-[#1a1725] md:grid-cols-[1.05fr_0.95fr]">
        <div className="p-5 pt-7 sm:p-7">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="topup-custom-amount" className="text-xs font-bold uppercase tracking-wider text-zinc-500">
              Nhập số tiền muốn nạp
            </label>
            <span className="text-[10px] font-bold text-pink-600 dark:text-violet-300">Tối thiểu 2.000đ</span>
          </div>
          <div className="relative mt-2.5">
            <input
              id="topup-custom-amount"
              type="text"
              inputMode="numeric"
              value={amount > 0 ? amount.toLocaleString("vi-VN") : ""}
              onChange={(event) => handleAmountInput(event.target.value)}
              placeholder="Ví dụ: 2.345 hoặc 50.000"
              aria-invalid={!amountValid}
              className={`${inputClass} pr-12 text-base font-black text-pink-600 dark:text-violet-300`}
            />
            <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-black text-zinc-400">
              VNĐ
            </span>
          </div>
          {!amountValid && (
            <p role="alert" className="mt-1.5 text-[10px] font-bold text-rose-600">
              Vui lòng nhập số tiền tối thiểu từ 2.000đ trở lên (có thể nhập số lẻ tùy ý).
            </p>
          )}
          <div className="mt-3 grid grid-cols-3 gap-2">
            {options.map((value) => (
              <button
                type="button"
                key={value}
                onClick={() => onAmountChange(value)}
                className={`rounded-xl border px-2 py-2 text-xs font-bold ${amount === value ? "border-pink-500 bg-pink-600 text-white dark:border-violet-500 dark:bg-violet-600" : "border-zinc-200 dark:border-zinc-800"}`}
              >
                {value.toLocaleString("vi-VN")}đ
              </button>
            ))}
          </div>
          <div className="mt-5 space-y-3 rounded-2xl bg-zinc-50 p-4 dark:bg-[#12101a]">
            <BankRow label="Ngân hàng" value={bank.bankName} />
            <BankRow label="Số tài khoản" value={bank.accountNumber} onCopy={() => onCopy(bank.accountNumber, "số tài khoản")} />
            <BankRow label="Chủ tài khoản" value={bank.accountName} />
            <BankRow label="Nội dung chuyển khoản" value={transferContent} onCopy={() => onCopy(transferContent, "nội dung chuyển khoản")} />
          </div>
          <div className="mt-4 rounded-2xl border border-pink-100 p-4 dark:border-violet-900/50">
            <p className="text-xs font-extrabold">Liên kết Discord trước khi tạo QR</p>
            <a href={discordInvite}  className="mt-1 inline-block text-[10px] font-bold text-indigo-600 underline dark:text-indigo-300">Tham gia server Sachi</a>
            <input value={discordName} onChange={(event) => setDiscordName(event.target.value)} placeholder="Tên Discord" className={`${inputClass} mt-3`} />
            <label className="mt-2 block text-[10px] font-bold">Discord ID · 17–20 chữ số<input inputMode="numeric" maxLength={20} value={discordId} onChange={(event) => onDiscordIdChange(event.target.value.replace(/\D/g, "").slice(0, 20))} placeholder="000000000000000000" className={`${inputClass} mt-1.5`} /></label>
            <p className="mt-1 text-[9px] leading-4 text-zinc-500">Bật Chế độ nhà phát triển trong Discord → bấm chuột phải/nhấn giữ Avatar → Sao chép ID người dùng.</p>
            <label className="mt-3 flex items-start gap-2 text-[10px] leading-4 text-zinc-600 dark:text-zinc-300">
              <input type="checkbox" checked={joinedServer} onChange={(event) => setJoinedServer(event.target.checked)} className="mt-0.5 accent-pink-600" />
              Tôi xác nhận đã tham gia server Discord Sachi.
            </label>
            <p className="mt-2 text-[9px] text-amber-700 dark:text-amber-300">Đây là xác nhận tự khai báo; prototype không xác minh thành viên qua Discord OAuth.</p>
          </div>
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[10px] leading-5 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200">
            QR chỉ điền thông tin chuyển khoản. Bản demo không xác minh giao dịch ngân hàng thật; cần backend/webhook để nạp tiền thực tế.
          </div>
        </div>
        <div className="flex flex-col items-center justify-center border-t border-pink-100 bg-gradient-to-br from-pink-50/80 to-amber-50/60 p-5 dark:border-violet-900/50 dark:from-violet-950/20 dark:to-[#211a2d] sm:p-7 md:border-l md:border-t-0">
          {unlocked ? <div data-stream-label="SCAN TO TRANSFER" className="stream-widget w-full max-w-xs rounded-3xl border border-white bg-white p-4 pt-7 text-center shadow-lg shadow-pink-900/5 dark:border-violet-900/60 dark:bg-[#171420] dark:shadow-none">
            <div className="mb-3 flex items-center justify-between text-left"><div><p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Số tiền chuyển</p><p className="mt-0.5 text-xl font-black text-pink-600 dark:text-violet-300">{amount.toLocaleString("vi-VN")}đ</p></div><span className="rounded-lg bg-blue-50 px-2 py-1 text-[10px] font-black text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">VietQR</span></div>
            <img src={qrUrl} alt={`Mã VietQR chuyển ${amount.toLocaleString("vi-VN")} đồng tới ${bank.bankName}`} className="mx-auto aspect-square w-full rounded-2xl bg-white object-contain" />
            <p className="mt-3 text-xs font-bold">Quét mã bằng ứng dụng ngân hàng</p>
            <p className="mt-1 text-[10px] text-zinc-500">{discordName} · {discordId}</p>
            <button onClick={onNewReference} className="mt-2 text-[9px] font-bold text-pink-600 underline dark:text-violet-300">Tạo mã chuyển khoản mới</button>
          </div> : <div className="stream-widget w-full max-w-xs rounded-3xl border border-white bg-white p-8 text-center dark:border-violet-900/60 dark:bg-[#171420]"><span className="text-4xl">🔒</span><p className="mt-3 text-sm font-bold">Hoàn tất thông tin để mở QR</p><p className="mt-1 text-[10px] text-zinc-500">Số tiền từ 2.000đ, tên Discord, ID 17–20 số và xác nhận tham gia server.</p></div>}
          {unlocked && <button onClick={() => onDemoTopup({ discordName: discordName.trim(), discordId })} className="mt-4 w-full max-w-xs rounded-xl border border-zinc-300 bg-white px-4 py-3 text-xs font-bold dark:border-zinc-700 dark:bg-white/5">Mô phỏng nạp tiền (chỉ giao diện)</button>}
          <p className="mt-2 max-w-xs text-center text-[10px] leading-4 text-zinc-500">Không xác nhận khoản chuyển khoản thật.</p>
        </div>
      </div>
    </div>
  );
}

export function GameTopupView({
  games,
  cardProducts,
  settings,
  bank,
  cardDiscounts,
  cardTransactions,
  initialDiscordId,
  onDiscordIdChange,
  customerName,
  onCardRequest,
  onCardExchange,
  onCardPurchase,
}: {
  games: GameTopupGame[];
  cardProducts: GameCardProduct[];
  settings: Record<string, GameTopupSetting>;
  bank: ShopSettings["bank"];
  cardDiscounts: ShopSettings["cardTopupDiscounts"];
  cardTransactions: CardTopupTransaction[];
  initialDiscordId: string;
  onDiscordIdChange: (value: string) => void;
  customerName: string;
  onCardRequest: (details: {
    gameInfo: string;
    telco: CardTelco;
    faceValue: number;
    chargedAmount: number;
    discordId: string;
  }) => void;
  onCardExchange: (details: {
    telco: CardTelco;
    amount: number;
    realAmount: number;
    discordId: string;
  }) => void;
  onCardPurchase: (product: CatalogProduct, quantity: number) => void;
}) {
  const [hubTab, setHubTab] = useState<"game" | "codes" | "exchange">("game");
  const [gameId, setGameId] = useState(games[0]?.id ?? "");
  const [packageId, setPackageId] = useState("");
  const [uid, setUid] = useState("");
  const [server, setServer] = useState("");
  const discordId = initialDiscordId;
  const [orderId, setOrderId] = useState("");
  const [requestSent, setRequestSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"uid" | "affiliate">("uid");
  const [paymentMethod, setPaymentMethod] = useState<"vietqr" | "card">("vietqr");
  const [telco, setTelco] = useState<CardTelco>("Viettel");
  const [selectedCardProductId, setSelectedCardProductId] = useState("");
  const [selectedCardPackageId, setSelectedCardPackageId] = useState("");
  const [cardQuantity, setCardQuantity] = useState(1);
  const game = games.find((item) => item.id === gameId) ?? games[0];
  const selectedCardProduct = cardProducts.find((item) => item.id === selectedCardProductId) ?? cardProducts[0];
  const selectedCardPackage = selectedCardProduct?.packages.find((item) => item.id === selectedCardPackageId)
    ?? selectedCardProduct?.packages.find((item) => item.enabled);
  const selectedPackage = game?.packages.find((item) => item.id === packageId) ?? game?.packages[0];
  const config = game
    ? settings[game.id] ?? { enabled: true, discountPercent: 5, affiliateUrl: "" }
    : { enabled: false, discountPercent: 0, affiliateUrl: "" };
  const telcoSetting = cardDiscounts[telco] ?? { enabled: false, discountPercent: 0 };
  const discountPercent = paymentMethod === "card" ? telcoSetting.discountPercent : config.discountPercent;
  const faceValue = selectedPackage?.originalPrice ?? 0;
  const bankPrice = selectedPackage?.bankPrice ?? 0;
  const cardFaceValue = telcoSetting.discountPercent < 100
    ? Math.ceil(bankPrice / (1 - telcoSetting.discountPercent / 100) / 1000) * 1000
    : 0;
  const paymentAmount = paymentMethod === "card" ? cardFaceValue : bankPrice;
  const availableTelcos = (Object.keys(cardDiscounts) as CardTelco[]).filter(
    (carrier) => cardDiscounts[carrier]?.enabled,
  );
  const transferNote = `${bank.transferPrefix} ${orderId || "GAME"}`;
  const qrUrl = `https://img.vietqr.io/image/${encodeURIComponent(bank.bankId)}-${encodeURIComponent(bank.accountNumber)}-compact2.png?amount=${paymentAmount}&addInfo=${encodeURIComponent(transferNote)}&accountName=${encodeURIComponent(bank.accountName)}`;
  const affiliateUrl = (() => {
    try {
      const parsed = new URL(config.affiliateUrl);
      return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : "";
    } catch {
      return "";
    }
  })();
  const createCardCartProduct = () => {
    if (!selectedCardProduct || !selectedCardPackage?.enabled) return;
    const price = Math.round(selectedCardPackage.faceValue * (1 - selectedCardPackage.discountPercent / 100));
    const product: CatalogProduct = {
      id: `giftcard-${selectedCardProduct.id}-${selectedCardPackage.id}`,
      name: `${selectedCardProduct.name} ${selectedCardPackage.faceValue.toLocaleString("vi-VN")}đ`,
      category: "premium",
      tag: "Mã thẻ · demo",
      emoji: selectedCardProduct.emoji,
      price,
      originalPrice: selectedCardPackage.faceValue,
      stock: 1000,
      warranty: "Mã thẻ chưa được kết nối kho giao tự động.",
      description: "Sản phẩm tham khảo trong prototype; không xác nhận giao mã thẻ thật.",
    };
    onCardPurchase(product, cardQuantity);
  };

  const createPaymentRequest = () => {
    if (!game || !selectedPackage || !config.enabled) {
      setError("Dịch vụ nạp game này hiện đang tạm ngưng.");
      return;
    }
    if (selectedPackage.originalPrice <= 0 || selectedPackage.bankPrice <= 0 || selectedPackage.coinAmount <= 0) {
      setError("Gói nạp chưa được cấu hình coin và giá hợp lệ.");
      return;
    }
    if (paymentMethod === "card" && !telcoSetting.enabled) {
      setError("Nhà mạng đã chọn hiện tạm ngưng nhận yêu cầu.");
      return;
    }
    if (uid.trim().length < 2 || uid.trim().length > 80 || server.trim().length < 1 || server.trim().length > 80) {
      setError("Nhập UID (2–80 ký tự) và Server/khu vực (1–80 ký tự).");
      return;
    }
    if (!isDiscordId(discordId)) {
      setError("Nhập Discord ID hợp lệ gồm 17–20 chữ số để nhận điểm.");
      return;
    }
    setOrderId(`GAME-${Math.random().toString(36).slice(2, 8).toUpperCase()}`);
    setRequestSent(false);
    setError("");
  };

  const reportPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!orderId || !game || !selectedPackage || !config.enabled || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/game-topup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          discordId,
          customerName,
          gameId: game.id,
          gameName: game.name,
          packageId: selectedPackage.id,
          coinAmount: selectedPackage.coinAmount,
          uid: uid.trim(),
          server: server.trim(),
          faceValue,
          amount: paymentAmount,
          discountPercent,
          paymentMethod,
          ...(paymentMethod === "card" ? { telco } : {}),
        }),
      });
      if (!response.ok) {
        setError(`Không gửi được đơn tới Discord Webhook (HTTP ${response.status}). Hãy liên hệ shop để đối soát.`);
        return;
      }
      if (paymentMethod === "card") {
        onCardRequest({
          gameInfo: `${game.name} · ${selectedPackage.name} · UID ${uid.trim()} · Server ${server.trim()} · Đơn ${orderId}`,
          telco,
          faceValue: cardFaceValue,
          chargedAmount: bankPrice,
          discordId,
        });
      }
      setRequestSent(true);
    } catch (caught) {
      setError(caught instanceof Error ? `Không thể gửi đơn: ${caught.message}` : "Không thể gửi đơn tới Discord Webhook.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <SectionHeading eyebrow="TOP-UP · PREPAID · WALLET" title="Nạp Game & Thẻ Cào" description="Trung tâm 4-trong-1 · giá và giao dịch demo cần shop xác nhận thủ công." icon={<span>🎮</span>} />
      <nav aria-label="Nạp Game và Thẻ Cào" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {([
          ["game", "🎮 Nạp Game"],
          ["codes", "🎫 Mua Mã Thẻ"],
          ["exchange", "🔄 Đổi Thẻ Cào"],
        ] as const).map(([id, label]) => <button key={id} type="button" aria-pressed={hubTab === id} onClick={() => setHubTab(id)} className={`${hubTab === id ? "kawaii-button-primary" : "kawaii-button-secondary"} px-3 py-2.5 text-[10px]`}>{label}</button>)}
      </nav>
      {hubTab === "game" && <div className="grid gap-5 lg:grid-cols-[1fr_0.9fr]">
        <section className="stream-panel space-y-4 rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {games.map((item) => {
              const itemSettings = settings[item.id] ?? { enabled: true, discountPercent: 5, affiliateUrl: "" };
              return <button key={item.id} type="button" disabled={!itemSettings.enabled} onClick={() => { setGameId(item.id); setPackageId(""); setOrderId(""); setRequestSent(false); setError(""); }} className={`rounded-2xl border p-3 text-left disabled:cursor-not-allowed disabled:opacity-50 ${game?.id === item.id ? "border-pink-500 bg-pink-50 dark:border-violet-500 dark:bg-violet-950/25" : "border-zinc-200 dark:border-zinc-700"}`}><span className="text-xl">{item.emoji}</span><span className="mt-1 block text-[10px] font-extrabold">{item.name}</span><span className="mt-1 block text-[9px] text-emerald-700 dark:text-emerald-300">{item.packages.length} gói coin</span></button>;
            })}
          </div>
          {!game ? <EmptyState message="Chưa có danh mục game. Chủ Shop có thể thêm trong Admin Studio." /> : <>
          {affiliateUrl && <div className="flex gap-2 rounded-full bg-zinc-100 p-1 dark:bg-white/5"><button type="button" onClick={() => setMode("uid")} className={`flex-1 rounded-full px-3 py-2 text-[10px] font-bold ${mode === "uid" ? "bg-pink-600 text-white dark:bg-violet-600" : "text-zinc-500"}`}>Nạp bằng UID</button><button type="button" onClick={() => setMode("affiliate")} className={`flex-1 rounded-full px-3 py-2 text-[10px] font-bold ${mode === "affiliate" ? "bg-pink-600 text-white dark:bg-violet-600" : "text-zinc-500"}`}>Link CTV</button></div>}
          {mode === "affiliate" && affiliateUrl ? <div className="rounded-2xl border border-pink-100 p-4 dark:border-violet-900/50"><h3 className="text-sm font-extrabold">Nạp {game.name} qua CTV</h3><p className="mt-2 text-xs leading-5 text-zinc-500">Mở trang đối tác qua liên kết giới thiệu của shop. Giao dịch được xử lý theo chính sách của CTV.</p><a href={affiliateUrl} target="_blank" rel="noopener noreferrer" className="kawaii-button-primary mt-4 inline-flex w-full items-center justify-center gap-2 px-4 py-3 text-xs">Mở trang nạp CTV <ArrowRight className="h-4 w-4" /></a></div> : <form onSubmit={reportPayment} className="space-y-3">
            <div><p className="mb-2 text-[10px] font-bold">Chọn gói nhận {game.currencyName}</p><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{game.packages.map((item) => <button key={item.id} type="button" onClick={() => { setPackageId(item.id); setOrderId(""); setRequestSent(false); }} className={`rounded-xl border p-2.5 text-left ${selectedPackage?.id === item.id ? "border-pink-400 bg-pink-50 dark:border-violet-500 dark:bg-violet-950/20" : "border-zinc-200 dark:border-zinc-700"}`}><strong className="block text-xs">{item.coinAmount.toLocaleString("vi-VN")} {game.currencyName}</strong><span className="mt-1 block text-[9px] text-zinc-500">Giá gốc <s>{item.originalPrice.toLocaleString("vi-VN")}đ</s></span><span className="block text-[10px] font-bold text-pink-600 dark:text-violet-300">CK {item.bankPrice.toLocaleString("vi-VN")}đ</span><span className="block text-[9px] text-violet-600 dark:text-violet-300">Thẻ cần khoảng {(Math.ceil(item.bankPrice / Math.max(0.1, 1 - telcoSetting.discountPercent / 100) / 1000) * 1000).toLocaleString("vi-VN")}đ</span></button>)}</div></div>
            <label className="block text-[10px] font-bold">UID nhân vật<input required minLength={2} maxLength={80} value={uid} onChange={(event) => { setUid(event.target.value); setOrderId(""); setRequestSent(false); }} placeholder="Nhập UID / ID người chơi" className={`${inputClass} mt-1.5`} /></label>
            <label className="block text-[10px] font-bold">Server / khu vực<input required maxLength={80} value={server} onChange={(event) => { setServer(event.target.value); setOrderId(""); setRequestSent(false); }} placeholder="Ví dụ: Asia, Global, server 1..." className={`${inputClass} mt-1.5`} /></label>
            <label className="block text-[10px] font-bold">Discord ID · 17–20 chữ số<input required inputMode="numeric" maxLength={20} value={discordId} onChange={(event) => { onDiscordIdChange(event.target.value.replace(/\D/g, "").slice(0, 20)); setOrderId(""); setRequestSent(false); }} placeholder="000000000000000000" className={`${inputClass} mt-1.5`} /></label>
            <p className="text-[9px] leading-4 text-zinc-500">Bật Chế độ nhà phát triển trong Discord → bấm chuột phải/nhấn giữ Avatar → Sao chép ID người dùng.</p>
            <fieldset className="space-y-2"><legend className="text-[10px] font-bold">Phương thức thanh toán</legend><div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => { setPaymentMethod("vietqr"); setOrderId(""); setRequestSent(false); }} className={`rounded-xl border p-2.5 text-[10px] font-bold ${paymentMethod === "vietqr" ? "border-pink-400 bg-pink-50 text-pink-700 dark:border-violet-500 dark:bg-violet-950/20 dark:text-violet-200" : "border-zinc-200 dark:border-zinc-700"}`}>VietQR Timo · {config.discountPercent}%</button><button type="button" onClick={() => { setPaymentMethod("card"); setOrderId(""); setRequestSent(false); }} className={`rounded-xl border p-2.5 text-[10px] font-bold ${paymentMethod === "card" ? "border-pink-400 bg-pink-50 text-pink-700 dark:border-violet-500 dark:bg-violet-950/20 dark:text-violet-200" : "border-zinc-200 dark:border-zinc-700"}`}>Thẻ cào</button></div></fieldset>
            {paymentMethod === "card" && <div className="space-y-2 rounded-xl border border-pink-100 p-3 dark:border-violet-900/50"><p className="text-[10px] font-bold">Nhà mạng · mức quy đổi tham khảo</p><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{(availableTelcos.length ? availableTelcos : (Object.keys(cardDiscounts) as CardTelco[])).map((carrier) => { const setting = cardDiscounts[carrier]; return <button key={carrier} type="button" disabled={!setting?.enabled} onClick={() => { setTelco(carrier); setOrderId(""); setRequestSent(false); }} className={`rounded-lg border p-2 text-left text-[9px] disabled:opacity-40 ${telco === carrier ? "border-pink-400 bg-pink-50 dark:border-violet-500 dark:bg-violet-950/20" : "border-zinc-200 dark:border-zinc-700"}`}><strong className="block">{carrier}</strong><span className="text-zinc-500">CK {setting?.discountPercent ?? 0}% · nhận {Math.round(faceValue * (1 - (setting?.discountPercent ?? 0) / 100)).toLocaleString("vi-VN")}đ</span></button>; })}</div><p className="text-[9px] leading-4 text-amber-700 dark:text-amber-300">Chỉ tạo yêu cầu chờ shop đối soát. Không nhập hoặc gửi serial/PIN thẻ tại website.</p></div>}
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[10px] leading-5 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200">Gói nhận <strong>{selectedPackage?.name ?? "chưa chọn"}</strong> · giá gốc <s>{faceValue.toLocaleString("vi-VN")}đ</s> · giá CK <strong>{bankPrice.toLocaleString("vi-VN")}đ</strong> · {paymentMethod === "card" ? "mệnh giá thẻ dự kiến" : "thanh toán"} <strong>{paymentAmount.toLocaleString("vi-VN")}đ</strong>. Đơn chỉ được xử lý sau khi shop đối soát.</div>
            {!orderId ? <button type="button" disabled={!config.enabled || (paymentMethod === "card" && !telcoSetting.enabled)} onClick={createPaymentRequest} className="kawaii-button-primary w-full px-4 py-3 text-xs">{paymentMethod === "vietqr" ? "Tạo QR thanh toán" : "Tạo yêu cầu nạp thẻ"}</button> : <><div className="rounded-2xl border border-pink-100 p-4 text-center dark:border-violet-900/50"><p className="text-[10px] font-bold">Đơn {orderId} · {game.name}</p>{paymentMethod === "vietqr" ? <><p className="mt-1 text-[10px] text-zinc-500">{bank.bankName} · {bank.accountNumber} · {transferNote}</p><img src={qrUrl} alt={`VietQR thanh toán ${paymentAmount.toLocaleString("vi-VN")} đồng cho đơn ${orderId}`} className="mx-auto mt-3 aspect-square w-full max-w-64 rounded-xl bg-white object-contain" /><p className="mt-2 text-xs font-black text-pink-600 dark:text-violet-300">{paymentAmount.toLocaleString("vi-VN")}đ</p></> : <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-300">{telco} · mệnh giá {faceValue.toLocaleString("vi-VN")}đ · nhận dự kiến {paymentAmount.toLocaleString("vi-VN")}đ</p>}</div><button disabled={submitting || requestSent} className="kawaii-button-primary w-full px-4 py-3 text-xs">{requestSent ? "Đã gửi shop đối soát" : submitting ? "Đang gửi..." : paymentMethod === "vietqr" ? "Tôi đã chuyển khoản · Gửi đơn cho shop" : "Gửi yêu cầu nạp cho shop"}</button></>}
            {orderId && paymentMethod === "card" && <p className="rounded-xl border border-zinc-200 p-3 text-[10px] leading-5 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300">Đối với thẻ cào, gửi yêu cầu trước; shop sẽ hướng dẫn kênh nạp an toàn và đối soát riêng. Không gửi thông tin thẻ qua biểu mẫu này.</p>}
            {requestSent && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-[10px] leading-5 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">Đã gửi đơn tới shop để đối soát. Đây chưa phải xác nhận thanh toán tự động; shop sẽ kiểm tra giao dịch trước khi xử lý.</p>}
            {error && <p role="alert" className="text-[10px] font-bold text-rose-600">{error}</p>}
          </form>}
          </>}
        </section>
        <aside className="stream-panel rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]"><p className="text-[10px] font-black tracking-widest text-pink-600 dark:text-violet-300">BẢNG GIÁ CHIẾT KHẤU</p><h3 className="mt-1 text-lg font-black">{game?.emoji} {game?.name}</h3><p className="mt-1 text-[10px] text-zinc-500">Giá gốc · giá CK · thẻ cào quy đổi theo nhà mạng</p><div className="mt-4 space-y-2">{(game?.packages ?? []).map((item) => <button key={item.id} type="button" onClick={() => { setPackageId(item.id); setOrderId(""); setRequestSent(false); }} className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-3 text-left text-xs ${selectedPackage?.id === item.id ? "border-pink-400 bg-pink-50 dark:border-violet-500 dark:bg-violet-950/20" : "border-zinc-100 dark:border-zinc-800"}`}><span><strong className="block">{item.name}</strong><small className="mt-1 block text-[9px] text-zinc-500">Gốc <s>{item.originalPrice.toLocaleString("vi-VN")}đ</s> · Thẻ khoảng {(Math.ceil(item.bankPrice / Math.max(0.1, 1 - telcoSetting.discountPercent / 100) / 1000) * 1000).toLocaleString("vi-VN")}đ</small></span><strong className="text-right text-pink-600 dark:text-violet-300">CK {item.bankPrice.toLocaleString("vi-VN")}đ</strong></button>)}</div><div className="mt-4 rounded-xl bg-zinc-50 p-3 dark:bg-white/5"><p className="text-[10px] font-bold">Chiết khấu thẻ cào theo nhà mạng</p>{(Object.keys(cardDiscounts) as CardTelco[]).map((carrier) => { const setting = cardDiscounts[carrier]; return <button key={carrier} type="button" disabled={!setting?.enabled} onClick={() => { setTelco(carrier); setPaymentMethod("card"); setOrderId(""); setRequestSent(false); }} className={`mt-2 mr-2 rounded-full border px-2.5 py-1 text-[9px] disabled:opacity-50 ${telco === carrier ? "border-pink-400 bg-pink-100 text-pink-700" : "border-zinc-200 dark:border-zinc-700"}`}>{carrier} · {setting?.enabled ? `${setting.discountPercent}%` : "Tạm ngưng"}</button>; })}</div><p className="mt-4 text-[9px] leading-4 text-zinc-500">Giá tham khảo theo cấu hình Admin. Không nhập serial/PIN thẻ trên website; giao dịch chờ shop đối soát.</p></aside>
      </div>}
      {hubTab === "codes" && <section className="stream-panel space-y-4 rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]">
        <div><h2 className="text-sm font-extrabold">Mua mã thẻ game & điện thoại</h2><p className="mt-1 text-[10px] leading-5 text-zinc-500">Chọn mệnh giá 10k–1.000k; giá ưu đãi tính theo cấu hình. Kho mã và tự động giao chưa được kết nối.</p></div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {cardProducts.map((item) => <button key={item.id} type="button" onClick={() => { setSelectedCardProductId(item.id); setSelectedCardPackageId(""); }} className={`rounded-2xl border p-3 text-left ${selectedCardProduct?.id === item.id ? "border-pink-400 bg-pink-50 dark:border-violet-500 dark:bg-violet-950/20" : "border-zinc-200 dark:border-zinc-700"}`}><span className="text-xl">{item.emoji}</span><strong className="mt-1 block text-[10px]">{item.name}</strong><span className="text-[9px] text-zinc-500">{item.category === "phone" ? "Điện thoại" : item.category === "app" ? "Ứng dụng" : "Game"}</span></button>)}
        </div>
        {!selectedCardProduct ? <EmptyState message="Chưa có gói mã thẻ; Chủ Shop có thể thêm trong Admin Studio." /> : <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {selectedCardProduct.packages.filter((item) => item.enabled).map((item) => {
              const salePrice = Math.round(item.faceValue * (1 - item.discountPercent / 100));
              return <button key={item.id} type="button" onClick={() => setSelectedCardPackageId(item.id)} className={`rounded-xl border p-3 text-left ${selectedCardPackage?.id === item.id ? "border-pink-400 bg-pink-50 dark:border-violet-500 dark:bg-violet-950/20" : "border-zinc-200 dark:border-zinc-700"}`}><strong className="block text-xs">{item.faceValue.toLocaleString("vi-VN")}đ</strong><s className="mt-1 block text-[9px] text-zinc-500">{item.faceValue.toLocaleString("vi-VN")}đ</s><span className="text-[10px] font-black text-pink-600 dark:text-violet-300">{salePrice.toLocaleString("vi-VN")}đ · giảm {item.discountPercent}%</span></button>;
            })}
          </div>
          <div className="flex flex-wrap items-center gap-3"><label className="text-[10px] font-bold">Số lượng<select value={cardQuantity} onChange={(event) => setCardQuantity(Math.min(10, Math.max(1, Number(event.target.value) || 1)))} className={`${inputClass} mt-1`}><option value={1}>1</option><option value={2}>2</option><option value={3}>3</option><option value={5}>5</option><option value={10}>10</option></select></label><button type="button" disabled={!selectedCardPackage} onClick={createCardCartProduct} className="kawaii-button-primary mt-4 px-5 py-3 text-xs">Thêm vào giỏ · {selectedCardPackage ? Math.round(selectedCardPackage.faceValue * (1 - selectedCardPackage.discountPercent / 100) * cardQuantity).toLocaleString("vi-VN") : 0}đ</button></div>
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[10px] leading-5 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200">Đây là giao diện prototype: không có kho mã thật, xác thực thanh toán hay tự giao mã. Không gửi code bí mật cho đến khi shop xác nhận kênh an toàn.</p>
        </>}
      </section>}
      {hubTab === "exchange" && <CardTopupView discounts={cardDiscounts} transactions={cardTransactions} initialDiscordId={initialDiscordId} onDiscordIdChange={onDiscordIdChange} title="Đổi thẻ cào thành số dư" description="Chọn nhà mạng và mệnh giá; không nhập serial/PIN. Shop cần xác minh riêng trước khi cộng số dư." onSubmit={onCardExchange} />}
    </div>
  );
}

export function WalletWithdrawalView({
  balance,
  memberName,
  discordId,
  withdrawalRequests,
  onWithdrawalRequest,
}: {
  balance: number;
  memberName: string;
  discordId: string;
  withdrawalRequests: WithdrawalRequest[];
  onWithdrawalRequest: (details: { amount: number; payoutMethod: string; discordId: string }) => void;
}) {
  const [amount, setAmount] = useState(10000);
  const [payoutMethod, setPayoutMethod] = useState("Vietcombank");
  const [error, setError] = useState("");
  const payoutMethods = [
    "Vietcombank", "Techcombank", "MB Bank", "ACB", "BIDV", "VietinBank",
    "VPBank", "TPBank", "Timo", "Sacombank", "Agribank", "Cake", "MoMo", "ZaloPay",
  ];

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!Number.isInteger(amount) || amount < 10000) {
      setError("Số tiền rút tối thiểu là 10.000đ.");
      return;
    }
    if (amount > balance) {
      setError("Số tiền yêu cầu vượt quá số dư ví.");
      return;
    }
    onWithdrawalRequest({ amount, payoutMethod, discordId });
    setError("");
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
      <section className="stream-panel rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]">
        <p className="text-[10px] font-black tracking-widest text-pink-600 dark:text-violet-300">SACHI WALLET · LOCAL DEMO</p>
        <p className="mt-2 text-3xl font-black">{balance.toLocaleString("vi-VN")}đ</p>
        <p className="mt-1 text-[10px] text-zinc-500">Số dư chỉ tồn tại cục bộ trên trình duyệt này; chưa phải ví điện tử.</p>
        <form onSubmit={submit} className="mt-5 space-y-3">
          <label className="block text-[10px] font-bold">Ngân hàng / ví<select value={payoutMethod} onChange={(event) => setPayoutMethod(event.target.value)} className={`${inputClass} mt-1.5`}>{payoutMethods.map((method) => <option key={method}>{method}</option>)}</select></label>
          <label className="block text-[10px] font-bold">Số tiền rút<input type="number" min={10000} step={1000} max={balance} value={amount} onChange={(event) => setAmount(Number(event.target.value) || 0)} className={`${inputClass} mt-1.5`} /></label>
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[10px] leading-5 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200">Không nhập số tài khoản hoặc tên chủ tài khoản tại đây. Admin Studio lưu mã, số tiền và kênh; Discord chỉ nhận mã yêu cầu + số tiền. Shop cần xác minh thông tin nhận tiền riêng qua kênh bảo mật.</p>
          {error && <p role="alert" className="text-[10px] font-bold text-rose-600">{error}</p>}
          <button className="kawaii-button-primary w-full px-4 py-3 text-xs">Tạo yêu cầu rút</button>
        </form>
      </section>
      <section className="stream-panel rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]">
        <h3 className="text-sm font-extrabold">Lịch sử yêu cầu rút · {memberName}</h3>
        {withdrawalRequests.length ? <div className="mt-3 space-y-2">{withdrawalRequests.map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-zinc-50 p-3 text-[10px] dark:bg-white/5"><span><strong>{item.id} · {item.amount.toLocaleString("vi-VN")}đ</strong><span className="block text-zinc-500">{item.payoutMethod} · {new Date(item.createdAt).toLocaleDateString("vi-VN")}</span></span><strong>{item.status}</strong></div>)}</div> : <p className="mt-3 text-xs text-zinc-500">Chưa có yêu cầu rút trong phiên này.</p>}
      </section>
    </div>
  );
}

export function CardTopupView({
  discounts,
  transactions = [],
  onSubmit,
  title = "Nạp Thẻ Cào",
  description = "Bảng chiết khấu tham khảo; giao dịch không được gửi đến nhà mạng hoặc webhook.",
  initialDiscordId = "",
  onDiscordIdChange,
}: {
  discounts: ShopSettings["cardTopupDiscounts"];
  transactions?: CardTopupTransaction[];
  onSubmit: (details: { telco: CardTelco; amount: number; realAmount: number; discordId: string }) => void;
  title?: string;
  description?: string;
  initialDiscordId?: string;
  onDiscordIdChange?: (value: string) => void;
}) {
  const telcos: CardTelco[] = ["Viettel", "Mobifone", "Vinaphone", "Vietnamobile", "Zing", "Garena"];
  const amounts = [10000, 20000, 50000, 100000, 200000, 300000, 500000];
  const [telco, setTelco] = useState<CardTelco>("Viettel");
  const [amount, setAmount] = useState(50000);
  const discordId = initialDiscordId;
  const [error, setError] = useState("");
  const selectedDiscount = discounts?.[telco]?.discountPercent ?? 0;
  const enabled = discounts?.[telco]?.enabled ?? false;
  const realAmount = Math.round(amount * (1 - selectedDiscount / 100));
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!enabled) {
      setError("Nhà mạng này hiện tạm ngưng nhận thẻ.");
      return;
    }
    if (!isDiscordId(discordId)) {
      setError("Discord ID cần gồm 17–20 chữ số.");
      return;
    }
    onSubmit({ telco, amount, realAmount, discordId });
    setError("");
  };
  return (
    <div className="space-y-5">
      <SectionHeading eyebrow="PREPAID CARD · LOCAL DEMO" title={title} description={description} icon={<Wallet className="h-5 w-5" />} />
      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <form onSubmit={submit} className="stream-panel space-y-3 rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]">
          <label className="block text-xs font-bold">Nhà mạng<select value={telco} onChange={(event) => setTelco(event.target.value as CardTelco)} className={`${inputClass} mt-1.5`}>{telcos.map((item) => <option key={item} value={item} disabled={!discounts?.[item]?.enabled}>{item}{discounts?.[item]?.enabled ? "" : " · tạm ngưng"}</option>)}</select></label>
          <div className="grid grid-cols-3 gap-2">{amounts.map((value) => <button key={value} type="button" onClick={() => setAmount(value)} className={`rounded-xl border px-2 py-2 text-[10px] font-bold ${amount === value ? "border-pink-600 bg-pink-600 text-white dark:border-violet-500 dark:bg-violet-600" : "border-zinc-200 dark:border-zinc-700"}`}>{value.toLocaleString("vi-VN")}đ</button>)}</div>
          <label className="block text-xs font-bold">Discord ID · 17–20 chữ số<input required inputMode="numeric" maxLength={20} value={discordId} onChange={(event) => onDiscordIdChange?.(event.target.value.replace(/\D/g, "").slice(0, 20))} placeholder="000000000000000000" className={`${inputClass} mt-1.5`} /></label>
          <p className="text-[9px] leading-4 text-zinc-500">Bật Chế độ nhà phát triển trong Discord → bấm chuột phải/nhấn giữ Avatar → Sao chép ID người dùng.</p>
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[10px] leading-5 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200">
            Không nhập hoặc gửi số seri/mã thẻ trên website. Tạo yêu cầu để shop hướng dẫn đối soát qua kênh an toàn; trang này không xác thực giao dịch với nhà mạng.
          </div>
          {error && <p role="alert" className="text-xs font-bold text-rose-600">{error}</p>}
          <button disabled={!enabled} className="kawaii-button-primary w-full py-3 text-xs">Tạo yêu cầu · nhận {realAmount.toLocaleString("vi-VN")}đ</button>
        </form>
        <div className="space-y-4">
          <section className="stream-panel rounded-3xl border border-pink-100 bg-white p-4 dark:border-violet-900/50 dark:bg-[#1a1725]">
            <h3 className="text-sm font-extrabold">Bảng chiết khấu tham khảo</h3>
            <div className="mt-3 space-y-2">{telcos.map((item) => <div key={item} className="flex justify-between rounded-xl bg-zinc-50 px-3 py-2 text-xs dark:bg-white/5"><span>{item} {!discounts?.[item]?.enabled && <small className="text-rose-500">· tạm ngưng</small>}</span><strong>{discounts?.[item]?.discountPercent ?? 0}%</strong></div>)}</div>
            <div className="mt-3 rounded-xl bg-pink-50 p-3 text-xs dark:bg-white/5"><p>Mệnh giá <strong>{amount.toLocaleString("vi-VN")}đ</strong></p><p className="mt-1">Chiết khấu <strong>{selectedDiscount}%</strong></p><p className="mt-1 text-sm font-black text-pink-600 dark:text-violet-300">Dự kiến nhận: {realAmount.toLocaleString("vi-VN")}đ</p></div>
          </section>
          <section className="stream-panel rounded-3xl border border-pink-100 bg-white p-4 dark:border-violet-900/50 dark:bg-[#1a1725]">
            <h3 className="text-sm font-extrabold">Yêu cầu nạp demo gần đây</h3>
            {(transactions ?? []).length === 0 ? <p className="mt-3 text-xs text-zinc-500">Chưa có yêu cầu nào.</p> : (transactions ?? []).slice(0, 5).map((item) => <div key={item.id} className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-zinc-50 p-2.5 text-[10px] dark:bg-white/5"><span>{item.telco} · {item.amount.toLocaleString("vi-VN")}đ</span><strong>{item.status}</strong></div>)}
          </section>
        </div>
      </div>
    </div>
  );
}

export function HiringView({
  onApply,
  isOpen = true,
}: {
  onApply: (role: string, contact: string, message: string) => void;
  isOpen?: boolean;
}) {
  const [role, setRole] = useState("CTV bán hàng");
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onApply(role, contact, message);
    setMessage("");
  };
  return (
    <div className="space-y-5">
      <SectionHeading eyebrow="JOIN THE CLOUD" title="Tuyển cộng tác viên" description="Đồng hành cùng shop trong các mảng bán hàng, game và Tarot." icon={<Heart className="h-5 w-5" />} />
      <div className="grid gap-4 md:grid-cols-3">{["CTV bán hàng", "Người kéo game", "Reader Tarot"].map((item) => <article key={item} className="stream-widget rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]"><span className="text-3xl">{item.includes("game") ? "🎮" : item.includes("Tarot") ? "🔮" : "🛍️"}</span><h3 className="mt-3 font-extrabold">{item}</h3><p className="mt-2 text-xs leading-5 text-zinc-500">Linh hoạt theo lịch, trao đổi minh bạch và hỗ trợ onboarding.</p></article>)}</div>
      {!isOpen ? (
        <div role="status" className="rounded-3xl border border-amber-200 bg-amber-50 p-6 text-center dark:border-amber-900/50 dark:bg-amber-950/20">
          <p className="text-lg">☁️</p><p className="mt-2 text-sm font-bold">Tạm ngưng tuyển dụng</p><p className="mt-1 text-xs text-zinc-500">Sachi sẽ thông báo khi mở nhận hồ sơ trở lại.</p>
        </div>
      ) : <form onSubmit={submit} className="stream-panel grid gap-3 rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725] md:grid-cols-2">
        <h3 className="text-sm font-extrabold md:col-span-2">Gửi form ứng tuyển demo</h3>
        <select value={role} onChange={(event) => setRole(event.target.value)} className={inputClass}><option>CTV bán hàng</option><option>Người kéo game</option><option>Reader Tarot</option></select>
        <input required value={contact} onChange={(event) => setContact(event.target.value)} placeholder="Discord / phương thức liên hệ" className={inputClass} />
        <textarea required value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Giới thiệu ngắn về bạn" rows={3} className={`${inputClass} md:col-span-2`} />
        <button className="rounded-xl bg-pink-600 px-4 py-3 text-xs font-bold text-white dark:bg-violet-600 md:col-span-2">Gửi thông tin ứng tuyển</button>
        <p className="text-[10px] text-zinc-500 md:col-span-2">Form chỉ hiện thông báo cục bộ; gửi thật cần tích hợp API hoặc Discord bot.</p>
      </form>}
    </div>
  );
}

export function BookingDialog({
  talent,
  deck,
  onDeckChange,
  onClose,
  onAdd,
  onMessage,
}: {
  talent: BookingTalent | null;
  deck: string;
  onDeckChange: (value: string) => void;
  onClose: () => void;
  onAdd: (talent: BookingTalent, deck: string, selectedPackage: ServicePackage, slot: string) => void;
  onMessage: (talent: BookingTalent, slot: string) => void;
}) {
  const [selectedPackageName, setSelectedPackageName] = useState("");
  const [slot, setSlot] = useState("Tối 20h-23h");
  const [portfolioPreview, setPortfolioPreview] = useState("");
  if (!talent) return null;
  const packages = talent.packages ?? [
    { name: talent.name, price: talent.price, description: talent.bio, unit: talent.unit },
  ];
  const selectedPackage = packages.find((item) => item.name === selectedPackageName) ?? packages[0];
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-zinc-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="talent-dialog-title" data-stream-label="CREATOR CARD" className="stream-panel max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-[2rem] border border-white/10 bg-white p-6 pt-8 shadow-2xl dark:bg-[#1a1725] sm:rounded-[2rem]">
        <div className="flex items-start justify-between"><div className="flex items-center gap-3"><span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-pink-50 text-3xl dark:bg-violet-950/50">{talent.avatarEmoji}</span><div><h2 id="talent-dialog-title" className="font-extrabold">{talent.name}</h2><p className="mt-1 text-xs text-zinc-500">Đánh giá thật sẽ hiển thị sau khi được duyệt.</p></div></div><button onClick={onClose} aria-label="Đóng hồ sơ" className="rounded-full p-2 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/10"><ChevronRight className="h-5 w-5 rotate-90" /></button></div>
        <p className="mt-5 text-sm leading-6 text-zinc-600 dark:text-zinc-300">{talent.bio}</p>
        {talent.decks && <label className="mt-5 block text-xs font-bold">Chọn bộ bài Tarot<select value={deck} onChange={(event) => onDeckChange(event.target.value)} className={`${inputClass} mt-2`}>{talent.decks.map((item) => <option key={item}>{item}</option>)}</select></label>}
        {packages.length > 0 && <div className="mt-5 space-y-2"><h3 className="text-xs font-extrabold">Bảng giá & gói dịch vụ</h3>{packages.map((item) => <label key={item.name} className={`flex cursor-pointer items-start gap-2 rounded-xl border p-3 ${selectedPackage.name === item.name ? "border-pink-400 bg-pink-50 dark:border-violet-500 dark:bg-violet-950/25" : "border-zinc-200 dark:border-zinc-700"}`}><input type="radio" name="talent-package" checked={selectedPackage.name === item.name} onChange={() => setSelectedPackageName(item.name)} className="mt-1 accent-pink-600" /><span className="min-w-0 flex-1"><span className="block text-xs font-bold">{item.name} · {item.unit}</span><span className="mt-1 block text-[10px] text-zinc-500">{item.description}</span></span><strong className="shrink-0 text-xs text-pink-600 dark:text-violet-300">{item.price.toLocaleString("vi-VN")}đ</strong></label>)}</div>}
        {talent.type === "design" && (talent.portfolio ?? []).length > 0 && <div className="mt-5"><h3 className="mb-2 text-xs font-extrabold">Portfolio mini · mẫu minh họa</h3><div className="grid grid-cols-2 gap-2">{(talent.portfolio ?? []).map((item, index) => <button key={item} onClick={() => setPortfolioPreview(item)} className={`flex aspect-[4/3] items-end rounded-xl bg-gradient-to-br p-3 text-left text-[10px] font-black text-white shadow-inner ${["from-pink-400 to-rose-700", "from-violet-400 to-indigo-800", "from-sky-400 to-blue-800", "from-amber-300 to-orange-700"][index % 4]}`}>{item}</button>)}</div></div>}
        <label className="mt-5 block text-xs font-bold">Chọn khung giờ hẹn<select value={slot} onChange={(event) => setSlot(event.target.value)} className={`${inputClass} mt-2`}><option>Sáng 9h-12h</option><option>Chiều 14h-17h</option><option>Tối 20h-23h</option></select></label>
        <div className="mt-5 grid grid-cols-2 gap-2"><button onClick={() => onMessage(talent, slot)} className="rounded-xl border border-pink-200 px-3 py-3 text-xs font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200">Nhắn riêng · {slot}</button><button onClick={() => onAdd(talent, deck, selectedPackage, slot)} className="rounded-xl bg-pink-600 px-3 py-3 text-xs font-bold text-white dark:bg-violet-600">Thêm vào giỏ · {selectedPackage.price.toLocaleString("vi-VN")}đ</button></div>
      </section>
      {portfolioPreview && <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setPortfolioPreview(""); }}><div role="dialog" aria-modal="true" className="w-full max-w-2xl"><div className="flex aspect-video items-center justify-center rounded-3xl bg-gradient-to-br from-pink-400 via-violet-500 to-indigo-900 p-8 text-center text-3xl font-black text-white">{portfolioPreview}</div><p className="mt-2 text-center text-xs text-white/80">Mẫu thiết kế minh họa · {talent.name}</p></div></div>}
    </div>
  );
}

export function PolicyDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[75] flex items-end justify-center bg-black/50 p-2 sm:items-center" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="policy-title" className="stream-panel w-full max-w-lg rounded-3xl bg-white p-6 dark:bg-[#1a1725]">
        <div className="flex items-center justify-between"><h2 id="policy-title" className="font-black">Chính sách & hướng dẫn nhận hàng</h2><button onClick={onClose} aria-label="Đóng"><ChevronRight className="h-5 w-5 rotate-90" /></button></div>
        <div className="mt-4 space-y-3 text-xs leading-5 text-zinc-600 dark:text-zinc-300"><p><strong className="text-zinc-900 dark:text-white">Trong prototype:</strong> thanh toán, trạng thái giao hàng và bảo hành là dữ liệu demo, không phát sinh giao dịch thật.</p><p><strong className="text-zinc-900 dark:text-white">Khi triển khai shop:</strong> xác nhận giao dịch từ backend, gửi hướng dẫn nhận hàng qua kênh được khách chọn và không lưu mật khẩu tài khoản ở trình duyệt.</p><p><strong className="text-zinc-900 dark:text-white">Bảo hành:</strong> áp dụng theo nội dung công khai ở trang sản phẩm và đơn hàng.</p></div>
        <button onClick={onClose} className="mt-5 w-full rounded-xl bg-pink-600 py-3 text-xs font-bold text-white dark:bg-violet-600">Đã hiểu</button>
      </section>
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return <div className="rounded-2xl border border-dashed border-pink-200 bg-white/60 p-8 text-center text-xs text-zinc-500 dark:border-violet-900/50 dark:bg-white/5">{message}</div>;
}

function BankRow({ label, value, onCopy }: { label: string; value: string; onCopy?: () => void }) {
  return <div className="flex items-center justify-between gap-3"><div><p className="text-[10px] font-medium text-zinc-500">{label}</p><p className="mt-0.5 text-xs font-bold">{value}</p></div>{onCopy && <button onClick={onCopy} aria-label={`Sao chép ${label}`} className="rounded-lg p-2 text-zinc-400 hover:bg-white hover:text-pink-600 dark:hover:bg-white/10"><Copy className="h-4 w-4" /></button>}</div>;
}

function CircleHelpIcon() {
  return <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border-2 border-current text-xs font-black">?</span>;
}

const inputClass = "w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-3 text-sm outline-none transition placeholder:text-zinc-400 focus:border-pink-400 dark:border-zinc-800 dark:bg-[#12101a] dark:focus:border-violet-500";


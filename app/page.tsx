"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import {
  ArrowRight,
  Check,
  Clock3,
  Gift,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import AdminStudio from "@/components/AdminStudio";
import VisualLiveEditor from "@/components/VisualLiveEditor";
import AuthDialog from "@/components/AuthDialog";
import AmbientParticles from "@/components/AmbientParticles";
import { AmbientGifStickers, ChibiMascot } from "@/components/ChibiMascot";
import CheckoutDialog from "@/components/CheckoutDialog";
import {
  BoostingView,
  CommunityPerks,
  EventServiceView,
  GiftDialog,
  GiftReveal,
  MarketplaceView,
  TipDialog,
} from "@/components/CommunityFeatures";
import LiveChat from "@/components/LiveChat";
import { ProductDetailView, StaffProfileView } from "@/components/DetailViews";
import Navbar, { type TabKey } from "@/components/Navbar";
import SplashScreen from "@/components/SplashScreen";
import {
  BookingView,
  BuffView,
  CardTopupView,
  CatalogView,
  DiscordDecorShop,
  GameTopupView,
  HiringView,
  OverviewView,
  OrdersView,
  PolicyDialog,
  RankingView,
  RewardsView,
  ShopProfileFeed,
  TopupView,
  WalletWithdrawalView,
} from "@/components/StoreSections";
import type {
  BookingTalent,
  BuffService,
  CatalogProduct,
  CustomerFeedback,
  EventService,
  MarketplaceListing,
  RankService,
  ServicePackage,
  ShopSocialPost,
} from "@/data/sachiData";
import {
  ACCOUNT_PRODUCTS,
  BOOKING_TALENTS,
  BUFF_SERVICES,
  CHAT_STAFF,
  CUSTOMER_FEEDBACK,
  DISCORD_PRODUCTS,
  EVENT_SERVICES,
  INITIAL_MARKETPLACE_LISTINGS,
  LEADERBOARD_ENTRIES,
  NITRO_PRODUCTS,
  PREMIUM_PRODUCTS,
  RANK_SERVICES,
  STORE_FAQ,
} from "@/data/sachiData";
import { isDiscordId } from "@/lib/discord/identity";
import { completeDiscordLinkCallback } from "@/lib/discord/link";
import { BANK_CONFIG, SITE_CONFIG } from "@/config/siteConfig";
import type {
  CartLine,
  CardTelco,
  CardTopupTransaction,
  WithdrawalRequest,
  ShopSettings,
  StoreOrder,
  RewardVoucher,
} from "@/components/storefrontTypes";
import {
  isAuthenticatedUser,
  type AuthenticatedUser,
} from "@/lib/auth/types";
import { supabaseConfigured } from "@/lib/supabase/config";
import { createClient as createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  DEFAULT_MASCOT_GREETINGS,
  DEFAULT_CARD_TOPUP_DISCOUNTS,
  DEFAULT_GAME_CARD_PRODUCTS,
  DEFAULT_GAME_TOPUP_GAMES,
  DEFAULT_GAME_TOPUP_SETTINGS,
} from "@/components/storefrontTypes";

const THEME_STORAGE_KEY = "sachi-theme";
const THEME_CHANGE_EVENT = "sachi-theme-change";
let fallbackTheme = false;
let themeStorageUnavailable = false;

function subscribeToTheme(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(THEME_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(THEME_CHANGE_EVENT, onChange);
  };
}

function getThemeSnapshot() {
  try {
    fallbackTheme = window.localStorage.getItem(THEME_STORAGE_KEY) === "dark";
  } catch (error) {
    if (!themeStorageUnavailable) {
      console.error("Không thể tải chế độ màu đã lưu:", error);
      themeStorageUnavailable = true;
    }
  }
  return fallbackTheme;
}

function getServerThemeSnapshot() {
  return false;
}

const STORAGE_KEY = "sachi-service-demo-v2";
const DISCORD_CATALOG: CatalogProduct[] = DISCORD_PRODUCTS.map((product) => ({
  ...product,
  category: "discord",
  stock: 12,
  warranty: "Hỗ trợ cài đặt theo đơn",
  description: "Gói trang trí profile Discord · ảnh minh họa có thể cập nhật từ Admin Studio.",
}));
const BUFF_CATALOG: CatalogProduct[] = BUFF_SERVICES.map((service) => ({
  id: service.id,
  name: service.name,
  category: "buff",
  tag: "Buff MXH",
  emoji: service.icon,
  price: service.pricePer1k,
  originalPrice: service.originalPricePer1k ?? Math.round(service.pricePer1k * 1.2),
  stock: 10000,
  warranty: "Tùy nền tảng và chất lượng link",
  description: `${service.name} · đơn giá theo 1.000 lượt.`,
  usageNotes: "Chỉ nhập đường dẫn nội dung công khai. Không chia sẻ thông tin đăng nhập.",
  detailKind: "buff",
  variants: service.variants,
  overview: `${service.name}. Chọn đúng server/gói trước khi gửi yêu cầu.`,
  longDescription: `${service.name}\n\nGiá áp dụng cho mỗi 1.000 lượt. Chọn server phù hợp, nhập đường dẫn nội dung công khai và chọn số lượng trong trang chi tiết. Tốc độ và kết quả phụ thuộc nền tảng, chất lượng liên kết và chính sách hiện hành.`,
}));
const EVENT_CATALOG: CatalogProduct[] = EVENT_SERVICES.map((service) => ({
  id: `event-${service.id}`,
  name: service.name,
  category: "events",
  tag: service.category === "ssm" ? "SSM" : "Sự kiện",
  emoji: service.category === "ssm" ? "📘" : "🌟",
  price: service.price,
  originalPrice: service.price,
  stock: 100,
  warranty: "Gói dịch vụ demo",
  description: service.detail,
  overview: service.detail,
  usageNotes: "Không nhập mật khẩu hoặc mã xác thực trong prototype.",
  detailKind: "event",
  staffId: service.talentId,
}));

const INITIAL_SETTINGS: ShopSettings = {
  shopTitle: `${SITE_CONFIG.brandFirst} ${SITE_CONFIG.brandSecond}`,
  heroSlogan:
    "Decor Discord xinh & dịch vụ số giao nhanh 24/7.",
  marquee:
    "☁️ Sachi Cloud Shop · Discord decor · Tài khoản Premium · Buff MXH · Game, Tarot & Des · Hỗ trợ mỗi ngày ·",
  heroImageUrl: "",
  characterImageUrl: "",
  backgroundImageUrl: "",
  backgroundSize: 100,
  backgroundOpacity: 24,
  bank: { ...BANK_CONFIG },
  products: [...DISCORD_CATALOG, ...NITRO_PRODUCTS, ...PREMIUM_PRODUCTS, ...ACCOUNT_PRODUCTS, ...BUFF_CATALOG, ...EVENT_CATALOG],
  faqs: [...STORE_FAQ],
  feedback: [...CUSTOMER_FEEDBACK],
  talents: [...BOOKING_TALENTS],
  leaderboard: [...LEADERBOARD_ENTRIES],
  staff: [...CHAT_STAFF],
  marketplace: [...INITIAL_MARKETPLACE_LISTINGS],
  blacklist: [],
  hiringOpen: true,
  language: "VI",
  lofiEnabled: false,
  cursorEffects: false,
  maintenanceMode: false,
  maintenanceMessage: "Shop đang được bảo trì để nâng cấp trải nghiệm. Sachi sẽ quay lại thật sớm nhé!",
  pwaIconUrl: "",
  pwaSplashBackgroundUrl: "",
  pwaSplashColor: "#FFF6F9",
  cardTopupDiscounts: { ...DEFAULT_CARD_TOPUP_DISCOUNTS },
  gameTopupSettings: { ...DEFAULT_GAME_TOPUP_SETTINGS },
  gameTopupGames: DEFAULT_GAME_TOPUP_GAMES.map((game) => ({ ...game, packages: game.packages.map((item) => ({ ...item })) })),
  gameCardProducts: DEFAULT_GAME_CARD_PRODUCTS.map((product) => ({ ...product, packages: product.packages.map((item) => ({ ...item })) })),
  ownerBio: "Dịch vụ số, cộng đồng gaming và những góc nhỏ thật dễ thương.",
  ownerBannerUrl: "",
  ownerAvatarUrl: "",
  ownerPresenceStatus: "online",
  ownerNote: "Đang online · Sẵn sàng tư vấn gói của bạn",
  rankOwnerTitle: "Sachi Rank Support",
  rankOwnerBio: "Tư vấn cày thuê & kéo rank theo lộ trình riêng.",
  rankOwnerBannerUrl: "",
  rankOwnerAvatarUrl: "",
  rankOwnerPresenceStatus: "online",
  rankOwnerNote: "Đang online · Sẵn sàng tư vấn gói rank của bạn",
  rankSocialPosts: [],
  rankFeedback: [],
  rewardUnlockSpend: 500000,
  socialPosts: [],
  mascotEnabled: true,
  mascotImageUrl: "",
  mascotGreetings: DEFAULT_MASCOT_GREETINGS,
  ambientStickers: [],
};

interface PersistedDemo {
  settings: ShopSettings;
  cart: CartLine[];
  balance: number;
  orders: StoreOrder[];
  points: number;
  totalSpend: number;
  memberName: string;
  customerDiscordId?: string;
  cardTransactions: CardTopupTransaction[];
  withdrawalRequests?: WithdrawalRequest[];
  rewardVouchers?: RewardVoucher[];
  gachaClaimed?: boolean;
}

interface CheckoutUser {
  discordName: string;
  discordId: string;
  orderId: string;
}

interface GiftData {
  id: string;
  productName: string;
  recipient: string;
  message: string;
  opened: boolean;
}

interface Voucher {
  code: string;
  percent: number;
  flat: number;
}

type DiscordWebhookPayload =
  | {
      type: "order" | "booking";
      orderId: string;
      discordId: string;
      customerName: string;
      itemTitle: string;
      amount: number;
      paymentMethod: string;
      note?: string;
    }
  | {
      type: "bank-log";
      txType: "VIETQR_CONFIRM" | "WALLET_TOPUP" | "CARD_EXCHANGE" | "WITHDRAWAL" | "GAME_TOPUP";
      orderId: string;
      discordId: string;
      customerName: string;
      amount: number;
      bankOrCardInfo: string;
      status: string;
    }
  | { type: "points"; orderId: string; discordId: string; amount: number }
  | { type: "test-order" }
  | { type: "test-bank" }
  | { type: "test-points"; discordId: string };

const currency = (amount: number) => `${amount.toLocaleString("vi-VN")}đ`;

function removeSeedFeedback(feedback: CustomerFeedback[] | undefined) {
  return (feedback ?? []).filter((item) => item.approvalStatus === "approved");
}

function isSyncedDiscordProduct(value: unknown): value is CatalogProduct {
  if (typeof value !== "object" || value === null) return false;
  return (
    "id" in value &&
    typeof value.id === "string" &&
    "name" in value &&
    typeof value.name === "string" &&
    "category" in value &&
    value.category === "discord" &&
    "sku" in value &&
    typeof value.sku === "string" &&
    "decorOptions" in value &&
    Array.isArray(value.decorOptions) &&
    "syncSource" in value &&
    value.syncSource === "discord-shop"
  );
}

export default function SachiServiceApp() {
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const darkMode = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getServerThemeSnapshot,
  );
  const setDarkMode = useCallback(
    (update: boolean | ((current: boolean) => boolean)) => {
      fallbackTheme =
        typeof update === "function" ? update(getThemeSnapshot()) : update;
      try {
        window.localStorage.setItem(
          THEME_STORAGE_KEY,
          fallbackTheme ? "dark" : "light",
        );
      } catch (error) {
        console.error("Không thể lưu chế độ màu:", error);
      }
      window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
    },
    [],
  );
  const [ambientEnabled, setAmbientEnabled] = useState(true);
  const [settings, setSettings] = useState<ShopSettings>(INITIAL_SETTINGS);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [balance, setBalance] = useState(250000);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [points, setPoints] = useState(0);
  const [totalSpend, setTotalSpend] = useState(0);
  const [memberName, setMemberName] = useState("Khách Sachi");
  const [customerDiscordId, setCustomerDiscordId] = useState("");
  const [cardTransactions, setCardTransactions] = useState<CardTopupTransaction[]>([]);
  const [withdrawalRequests, setWithdrawalRequests] = useState<WithdrawalRequest[]>([]);
  const [isReady, setIsReady] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [authUser, setAuthUser] = useState<AuthenticatedUser | null>(null);
  const [accountDialogOpen, setAccountDialogOpen] = useState(false);
  const [discordCatalogSyncing, setDiscordCatalogSyncing] = useState(false);
  const [discordCatalogSyncMessage, setDiscordCatalogSyncMessage] = useState("");
  const [discordWebhookStatus, setDiscordWebhookStatus] = useState({
    orderConfigured: false,
    bankConfigured: false,
    pointsConfigured: false,
  });
  const [chatOpen, setChatOpen] = useState(false);
  const [preferredStaffId, setPreferredStaffId] = useState("support");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutOrderId, setCheckoutOrderId] = useState("");
  const [tipStaff, setTipStaff] = useState<ShopSettings["staff"][number] | null>(null);
  const [giftProduct, setGiftProduct] = useState<CatalogProduct | null>(null);
  const [giftReveal, setGiftReveal] = useState<GiftData | null>(null);
  const [tipOpen, setTipOpen] = useState(false);
  const [giftOpen, setGiftOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [liveNotice, setLiveNotice] = useState("");
  const [query, setQuery] = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [topupAmount, setTopupAmount] = useState(100000);
  const [topupMethod, setTopupMethod] = useState<"vietqr" | "card">("vietqr");
  const [walletTab, setWalletTab] = useState<"deposit" | "withdraw">("deposit");
  const [appliedVoucher, setAppliedVoucher] = useState<Voucher | null>(null);
  const [voucherText, setVoucherText] = useState("");
  const [selectedTalent, setSelectedTalent] = useState<BookingTalent | null>(null);
  const [detailProduct, setDetailProduct] = useState<CatalogProduct | null>(null);
  const [policyOpen, setPolicyOpen] = useState(false);
  const [leaderboardPeriod, setLeaderboardPeriod] = useState<
    "this-month" | "last-month" | "all-time"
  >("this-month");
  const [rewardMessage, setRewardMessage] = useState("");
  const [myRewards, setMyRewards] = useState<string[]>([]);
  const [rewardVouchers, setRewardVouchers] = useState<RewardVoucher[]>([]);
  const [gachaClaimed, setGachaClaimed] = useState(false);
  const [saleRemaining, setSaleRemaining] = useState(0);
  const [topupReference, setTopupReference] = useState("NAP-SACHI-DEMO");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const storageWarningShown = useRef(false);
  const isAdmin = authUser?.role === "admin";

  useEffect(() => {
    const url = new URL(window.location.href);
    const legacyProfile = url.searchParams.get("linked_profile");
    if (legacyProfile) {
      try {
        const profile = JSON.parse(legacyProfile);
        window.localStorage.setItem("sachi_linked_discord_v1", JSON.stringify(profile));
        window.dispatchEvent(new CustomEvent("sachi-discord-linked", { detail: profile }));
        url.searchParams.delete("linked_profile");
        window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
      } catch (error) {
        console.error("Không thể đọc hồ sơ Discord được chuyển về:", error);
      }
    }

    void completeDiscordLinkCallback()
      .then((profile) => {
        if (profile) void refreshAuthUser().catch((error: unknown) => {
          console.error("Không thể khôi phục hồ sơ sau khi liên kết Discord:", error);
        });
      })
      .catch((error: unknown) => {
        console.error("Không thể hoàn tất liên kết Discord:", error);
        showToast(error instanceof Error ? error.message : "Không thể hoàn tất liên kết Discord.");
      });
  }, []);

  const refreshAuthUser = useCallback(async () => {
    const response = await fetch("/api/auth/me", { cache: "no-store" });
    if (response.status === 401) {
      setAuthUser(null);
      return null;
    }

    const payload: unknown = await response.json();
    if (!response.ok) {
      const message =
        typeof payload === "object" &&
        payload !== null &&
        "error" in payload &&
        typeof payload.error === "string"
          ? payload.error
          : "Không thể tải hồ sơ tài khoản.";
      throw new Error(message);
    }

    if (
      typeof payload !== "object" ||
      payload === null ||
      !("user" in payload) ||
      !isAuthenticatedUser(payload.user)
    ) {
      throw new Error("Máy chủ trả về hồ sơ tài khoản không hợp lệ.");
    }

    setAuthUser(payload.user);
    setMemberName(payload.user.displayName);
    return payload.user;
  }, []);

  const handleSignOut = useCallback(async () => {
    const { error } = await createSupabaseBrowserClient().auth.signOut();
    if (error) throw error;
    setAuthUser(null);
    setAdminOpen(false);
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2800);
  }, []);

  const saveSettingsShared = useCallback(async (next: ShopSettings) => {
    setSettings(next);
    if (!isAdmin) return;
    try {
      const response = await fetch("/api/site-settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(next) });
      if (!response.ok) throw new Error((await response.json()).error || "Không thể lưu máy chủ");
    } catch (error) {
      console.error("Không thể đồng bộ cấu hình shop:", error);
      showToast(error instanceof Error ? error.message : "Không thể đồng bộ cấu hình shop.");
    }
  }, [isAdmin, showToast]);

  const updateOwnerSettings = useCallback((patch: { bannerUrl?: string; avatarUrl?: string; status?: "online" | "busy" | "offline"; note?: string }) => {
    void saveSettingsShared({ ...settings, ownerBannerUrl: patch.bannerUrl ?? settings.ownerBannerUrl, ownerAvatarUrl: patch.avatarUrl ?? settings.ownerAvatarUrl, ownerPresenceStatus: patch.status ?? settings.ownerPresenceStatus, ownerNote: patch.note ?? settings.ownerNote });
  }, [saveSettingsShared, settings]);

  useEffect(() => {
    let disposed = false;
    const loadSharedSettings = async () => {
      try {
        const response = await fetch("/api/site-settings", { cache: "no-store" });
        if (!response.ok) return;
        const payload: unknown = await response.json();
        if (!disposed && typeof payload === "object" && payload !== null && "settings" in payload && typeof payload.settings === "object" && payload.settings !== null) {
          const incoming = payload.settings as Partial<ShopSettings>;
          setSettings((current) => ({ ...current, ...incoming, feedback: removeSeedFeedback(incoming.feedback ?? current.feedback) }));
        }
      } catch (error) { console.warn("Không tải được cấu hình dùng chung:", error); }
    };
    void loadSharedSettings();
    const timer = window.setInterval(loadSharedSettings, 15000);
    return () => { disposed = true; window.clearInterval(timer); };
  }, []);

  const notifyDiscordWebhook = useCallback(async (payload: DiscordWebhookPayload) => {
    try {
      const response = await fetch("/api/discord-webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const result: unknown = await response.json();
        const message =
          typeof result === "object" &&
          result !== null &&
          "error" in result &&
          typeof result.error === "string"
            ? result.error
            : `Webhook trả về HTTP ${response.status}.`;
        throw new Error(message);
      }
      return true;
    } catch (error) {
      console.error("Không gửi được thông báo Discord:", error);
      showToast(
        `Đã lưu dữ liệu demo trên thiết bị nhưng thông báo Discord thất bại: ${
          error instanceof Error ? error.message : "lỗi kết nối"
        }`,
      );
      return false;
    }
  }, [showToast]);

  const testDiscordWebhook = useCallback(async (target: "order" | "bank" | "points", discordId: string) => {
    const accepted = await notifyDiscordWebhook(
      target === "order"
        ? { type: "test-order" }
        : target === "bank"
          ? { type: "test-bank" }
          : { type: "test-points", discordId },
    );
    if (accepted) {
      showToast(
        target === "order"
          ? "Đã gửi thử cầu nối Đơn hàng."
          : target === "bank"
            ? "Đã gửi thử cầu nối Log Bank Auto."
            : "Đã gửi thử Inventor; thông báo test sẽ cộng 1 điểm.",
      );
    }
  }, [notifyDiscordWebhook, showToast]);

  const syncDiscordCatalog = useCallback(async () => {
    setDiscordCatalogSyncing(true);
    setDiscordCatalogSyncMessage("");

    try {
      const response = await fetch("/api/discord-shop-sync", { cache: "no-store" });
      const payload: unknown = await response.json();
      if (!response.ok || typeof payload !== "object" || payload === null || !("items" in payload)) {
        const message =
          typeof payload === "object" &&
          payload !== null &&
          "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : "Không thể tải danh mục Discord Shop.";
        throw new Error(message);
      }

      const syncedProducts = Array.isArray(payload.items)
        ? payload.items.filter(isSyncedDiscordProduct)
        : [];
      if (syncedProducts.length === 0) {
        throw new Error("API không trả về sản phẩm Discord hợp lệ.");
      }

      const source = "source" in payload && payload.source === "discord" ? "Discord Shop" : "bộ dữ liệu mẫu dự phòng";
      const warning =
        "warning" in payload && typeof payload.warning === "string" ? ` ${payload.warning}` : "";
      const syncedIds = new Set(syncedProducts.map((product) => product.id));

      setSettings((current) => ({
        ...current,
        products: [
          ...current.products.filter(
            (product) =>
              product.syncSource !== "discord-shop" && !syncedIds.has(product.id),
          ),
          ...syncedProducts,
        ],
      }));

      const message = `Đã đồng bộ ${syncedProducts.length} sản phẩm từ ${source}.${warning}`;
      setDiscordCatalogSyncMessage(message);
      showToast(`Đã tải ${syncedProducts.length} mẫu Discord Decor.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Không thể đồng bộ Discord Shop.";
      console.error("Không thể đồng bộ Discord Collectibles Catalog:", error);
      setDiscordCatalogSyncMessage(message);
      showToast(message);
    } finally {
      setDiscordCatalogSyncing(false);
    }
  }, [showToast]);

  useEffect(() => {
    // Tự động đồng bộ Discord Shop khi ứng dụng khởi động
    const lastSync = window.localStorage.getItem("sachi-last-discord-sync");
    const now = Date.now();
    // Đồng bộ nếu chưa đồng bộ bao giờ hoặc đã quá 1 giờ
    if (!lastSync || now - Number(lastSync) > 3600000) {
      void syncDiscordCatalog().then(() => {
        window.localStorage.setItem("sachi-last-discord-sync", String(now));
      });
    }
  }, [syncDiscordCatalog]);


  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/discord-webhook/status", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload: unknown = await response.json();
        if (
          typeof payload !== "object" ||
          payload === null ||
          !("orderConfigured" in payload) ||
          typeof payload.orderConfigured !== "boolean" ||
          !("bankConfigured" in payload) ||
          typeof payload.bankConfigured !== "boolean" ||
          !("pointsConfigured" in payload) ||
          typeof payload.pointsConfigured !== "boolean"
        ) {
          throw new Error("Trạng thái Webhook trả về không hợp lệ.");
        }
        setDiscordWebhookStatus({
          orderConfigured: payload.orderConfigured,
          bankConfigured: payload.bankConfigured,
          pointsConfigured: payload.pointsConfigured,
        });
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        console.error("Không tải được trạng thái Discord Webhook:", error);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!supabaseConfigured) return;

    let active = true;
    const refresh = () => {
      void refreshAuthUser().catch((error: unknown) => {
        console.error("Không thể xác minh tài khoản Supabase:", error);
        if (active) showToast("Không thể xác minh tài khoản. Hãy tải lại trang hoặc thử lại sau.");
      });
    };

    refresh();
    const supabase = createSupabaseBrowserClient();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(refresh);

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [refreshAuthUser, showToast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const giftId = new URLSearchParams(window.location.search).get("gift");
      if (!giftId) return;
      try {
        const saved = JSON.parse(window.localStorage.getItem("sachi-gifts-demo") ?? "[]");
        if (!Array.isArray(saved)) throw new Error("Hộp quà đã lưu không đúng định dạng.");
        const gift = saved.find(
          (item): item is GiftData =>
            typeof item === "object" &&
            item !== null &&
            item.id === giftId &&
            typeof item.productName === "string" &&
            typeof item.recipient === "string" &&
            typeof item.message === "string",
        );
        if (gift) setGiftReveal(gift);
      } catch (error) {
        console.error("Không thể mở hộp quà demo:", error);
        showToast("Không đọc được hộp quà trên thiết bị này.");
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [showToast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed: unknown = JSON.parse(saved);
          if (!isPersistedDemo(parsed)) {
            throw new Error("Dữ liệu Sachi đã lưu không đúng định dạng.");
          }
          setSettings({
            ...INITIAL_SETTINGS,
            ...parsed.settings,
            feedback: removeSeedFeedback(parsed.settings.feedback),
            talents: parsed.settings.talents ?? [...BOOKING_TALENTS],
            cardTopupDiscounts: {
              ...DEFAULT_CARD_TOPUP_DISCOUNTS,
              ...(parsed.settings.cardTopupDiscounts ?? {}),
            },
            gameTopupSettings: {
              ...DEFAULT_GAME_TOPUP_SETTINGS,
              ...(parsed.settings.gameTopupSettings ?? {}),
            },
            gameTopupGames: parsed.settings.gameTopupGames?.length
              ? parsed.settings.gameTopupGames
              : DEFAULT_GAME_TOPUP_GAMES,
            gameCardProducts: parsed.settings.gameCardProducts ?? DEFAULT_GAME_CARD_PRODUCTS,
          });
          setCart(parsed.cart);
          setBalance(parsed.balance);
          setOrders(parsed.orders.map((order) => ({
            ...order,
            status: normalizeOrderStatus(order.status),
          })));
          setPoints(parsed.points);
          setTotalSpend(parsed.totalSpend);
          setMemberName(parsed.memberName);
          setCustomerDiscordId(parsed.customerDiscordId ?? "");
          setCardTransactions(parsed.cardTransactions ?? []);
          setWithdrawalRequests(parsed.withdrawalRequests ?? []);
          setRewardVouchers(parsed.rewardVouchers ?? []);
          setGachaClaimed(parsed.gachaClaimed ?? false);
        }
      } catch (error) {
        console.error("Không thể tải dữ liệu Sachi demo:", error);
        showToast("Không đọc được dữ liệu lưu cũ; đang mở dữ liệu mẫu.");
      } finally {
        setIsReady(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [showToast]);

  useEffect(() => {
    if (!isReady) return;
    const snapshot: PersistedDemo = {
      settings,
      cart,
      balance,
      orders,
      points,
      totalSpend,
      memberName,
      customerDiscordId,
      cardTransactions,
      withdrawalRequests,
      rewardVouchers,
      gachaClaimed,
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
      storageWarningShown.current = false;
    } catch (error) {
      console.error("Không thể lưu dữ liệu Sachi demo:", error);
      if (!storageWarningShown.current) {
        showToast("Không thể lưu thêm dữ liệu. Có thể bộ nhớ trình duyệt đã đầy.");
        storageWarningShown.current = true;
      }
    }
  }, [isReady, settings, cart, balance, orders, points, totalSpend, memberName, customerDiscordId, cardTransactions, withdrawalRequests, rewardVouchers, gachaClaimed, showToast]);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  useEffect(() => {
    const endAt = Date.now() + 5 * 60 * 60 * 1000;
    const updateClock = () => setSaleRemaining(Math.max(0, endAt - Date.now()));
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);


  const cartSubtotal = cart.reduce(
    (sum, line) => sum + line.product.price * line.quantity,
    0,
  );
  const bulkSavings = cart.reduce((sum, line) => {
    if (line.product.category !== "accounts") return sum;
    const rate = line.quantity >= 10 ? 0.1 : line.quantity >= 5 ? 0.05 : 0;
    return sum + Math.round(line.product.price * line.quantity * rate);
  }, 0);
  const subtotalAfterBulk = Math.max(0, cartSubtotal - bulkSavings);
  const voucherSavings = appliedVoucher
    ? Math.min(
        subtotalAfterBulk,
        Math.round(subtotalAfterBulk * appliedVoucher.percent) + appliedVoucher.flat,
      )
    : 0;
  const cartTotal = Math.max(0, subtotalAfterBulk - voucherSavings);
  const availableProducts = settings.products.filter((product) => product.stock > 0);
  const saleClock = formatCountdown(saleRemaining);
  const bgStyle: CSSProperties = settings.backgroundImageUrl
    ? {
        backgroundImage: `linear-gradient(rgba(255,255,255,${1 - settings.backgroundOpacity / 100}), rgba(255,255,255,${1 - settings.backgroundOpacity / 100})), url("${settings.backgroundImageUrl}")`,
        backgroundPosition: "center",
        backgroundSize: `${settings.backgroundSize}% auto`,
        backgroundAttachment: "fixed",
      }
    : {};

  const filteredCatalog = (category: CatalogProduct["category"]) =>
    settings.products.filter(
      (product) =>
        product.category === category &&
        product.name.toLocaleLowerCase("vi").includes(query.trim().toLocaleLowerCase("vi")),
    );

  const addToCart = (product: CatalogProduct, quantity: number, openCart = true) => {
    if (product.stock <= 0) {
      showToast("Sản phẩm hiện đã hết hàng.");
      return false;
    }
    const existingQuantity =
      cart.find((line) => line.product.id === product.id)?.quantity ?? 0;
    if (existingQuantity + quantity > product.stock) {
      showToast(`Kho hiện còn ${product.stock} sản phẩm.`);
      return false;
    }
    setCart((current) => {
      const existing = current.find((line) => line.product.id === product.id);
      return existing
        ? current.map((line) =>
            line.product.id === product.id
              ? { ...line, quantity: line.quantity + quantity }
              : line,
          )
        : [...current, { product, quantity }];
    });
    if (openCart) setCartOpen(true);
    showToast(`Đã thêm ${quantity} × ${product.name} vào giỏ.`);
    return true;
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    setCart((current) =>
      current
        .map((line) =>
          line.product.id === productId
            ? {
                ...line,
                quantity: Math.min(
                  Math.max(0, quantity),
                  line.product.stock,
                ),
              }
            : line,
        )
        .filter((line) => line.quantity > 0),
    );
  };

  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);

  const copyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      showToast(`Đã sao chép ${label}.`);
    } catch (error) {
      console.error("Không thể sao chép:", error);
      showToast("Không thể sao chép. Hãy thử trên kết nối HTTPS.");
    }
  };

  const createOrder = (
    items: string[],
    total: number,
    voucher = "",
    status: StoreOrder["status"] = "Chờ duyệt",
    details: {
      orderId?: string;
      discordName?: string;
      discordId?: string;
      deliveredCredentials?: string[];
      deliveryNote?: string;
      productIds?: string[];
      staffIds?: string[];
      deliveryCredentials?: StoreOrder["deliveryCredentials"];
      webhookType?: "order" | "booking";
      paymentMethod?: string;
      webhookNote?: string;
    } = {},
  ) => {
    const id = details.orderId ?? newOrderId();
    const coinsEarned = Math.floor(total / 1000);
    const order: StoreOrder = {
      id,
      createdAt: new Date().toISOString(),
      status,
      items,
      total,
      voucher,
      coinsEarned,
      deliveryNote:
        details.deliveryNote ??
        "Đơn demo: chưa kết nối kho giao hàng. Không gửi thông tin tài khoản thật trong prototype.",
      deliveredCredentials: details.deliveredCredentials ?? [],
      deliveryCredentials: details.deliveryCredentials,
      discordName: details.discordName ?? authUser?.displayName ?? memberName,
      discordId: details.discordId || customerDiscordId,
      productIds: details.productIds ?? [],
      staffIds: details.staffIds ?? [],
      customerUserId: authUser?.id,
    };
    setOrders((current) => [order, ...current]);
    setPoints((current) => current + coinsEarned);
    setTotalSpend((current) => current + total);
    void notifyDiscordWebhook({
      type: details.webhookType ?? "order",
      orderId: id,
      discordId: isDiscordId(order.discordId) ? order.discordId : "guest",
      customerName: order.discordName,
      itemTitle: items.join(" · "),
      amount: Math.round(total),
      paymentMethod: details.paymentMethod ?? "Ví Sachi",
      note: details.webhookNote ?? (voucher ? `Voucher ${voucher}` : "none"),
    });
    return order;
  };

  const checkout = () => {
    if (cart.length === 0) return;
    const outOfStock = cart.find((line) => {
      const current = settings.products.find(
        (product) => product.id === (line.product.inventoryId ?? line.product.id),
      );
      return current ? current.stock < line.quantity : line.product.stock < line.quantity;
    });
    if (outOfStock) {
      showToast(`${outOfStock.product.name} không còn đủ số lượng trong kho.`);
      return;
    }
    const inventoryShortage = cart.find(
      (line) =>
        line.product.category === "accounts" &&
        (settings.products.find((product) => product.id === (line.product.inventoryId ?? line.product.id))?.autoDeliveryData ?? line.product.autoDeliveryData ?? []).length < line.quantity,
    );
    if (inventoryShortage) {
      showToast("Kho demo chưa có đủ mã giả để tự giao đơn này.");
      return;
    }
    setCheckoutOrderId(newOrderId());
    setCartOpen(false);
    setCheckoutOpen(true);
  };

  const completeCheckout = ({
    discordName,
    discordId,
    orderId,
  }: CheckoutUser) => {
    const items = cart.map(
      (line) => `${line.quantity} × ${line.product.name}`,
    );
    const deliveredCredentials = cart.flatMap((line) =>
      line.product.category === "accounts"
        ? line.product.autoDeliveryData?.slice(0, line.quantity) ?? []
        : [],
    );
    const remainingStock = new Map(
      cart.map((line) => [
        line.product.inventoryId ?? line.product.id,
        line.product.category === "accounts"
          ? line.product.autoDeliveryData?.slice(line.quantity) ?? []
          : line.product.autoDeliveryData,
      ]),
    );
    setSettings((current) => ({
      ...current,
      products: current.products.map((product) => {
        const bought = cart.find((line) => (line.product.inventoryId ?? line.product.id) === product.id);
        return bought
          ? {
              ...product,
              stock: Math.max(0, product.stock - bought.quantity),
              autoDeliveryData: remainingStock.get(product.id),
            }
          : product;
      }),
    }));
    createOrder(
      items,
      cartTotal,
      appliedVoucher?.code ?? "",
      "Chờ duyệt",
      {
        orderId,
        discordName,
        discordId,
        deliveredCredentials,
        productIds: cart.map((line) => line.product.reviewProductId ?? line.product.id),
        staffIds: [...new Set(cart.flatMap((line) => line.product.staffId ? [line.product.staffId] : []))],
        webhookType: cart.some((line) => line.product.category === "booking") ? "booking" : "order",
        paymentMethod: "VietQR",
        deliveryNote:
          deliveredCredentials.length > 0
            ? "Mã giả dùng riêng để kiểm tra Auto-Delivery. Không dùng tài khoản thật trong prototype."
            : "Đơn demo đã ghi nhận. Chưa kết nối hệ thống giao hàng thật.",
      },
    );
    if (appliedVoucher) {
      setRewardVouchers((current) => current.map((item) => item.code === appliedVoucher.code ? { ...item, used: true } : item));
    }
    void notifyDiscordWebhook({
      type: "bank-log",
      txType: "VIETQR_CONFIRM",
      orderId,
      discordId: isDiscordId(discordId) ? discordId : "guest",
      customerName: discordName,
      amount: Math.round(cartTotal),
      bankOrCardInfo: `${settings.bank.bankName}; nội dung ${settings.bank.transferPrefix} ${orderId.replace(/^SACHI-/i, "")}`,
      status: "Khách báo đã chuyển · chờ xác minh",
    });
    setCart([]);
    setAppliedVoucher(null);
    setVoucherText("");
    setCheckoutOpen(false);
    setActiveTab("orders");
    showToast("Đã mô phỏng thanh toán đủ 100% và tạo đơn demo.");
  };

  const handleVoucher = () => {
    const code = voucherText.trim().toUpperCase();
    const owned = rewardVouchers.find((item) => item.code === code && !item.used);
    if (owned) {
      setAppliedVoucher({ code, percent: (owned.discountPercent ?? 0) / 100, flat: owned.discountFlat ?? 0 });
      showToast(`Đã áp dụng voucher ${code}.`);
    } else if (code === "SACHI10") {
      setAppliedVoucher({ code, percent: 0.1, flat: 0 });
      showToast("Áp dụng voucher SACHI10 · giảm 10% demo.");
    } else if (code === "NEWBIE") {
      setAppliedVoucher({ code, percent: 0, flat: 10000 });
      showToast("Áp dụng voucher NEWBIE · giảm 10.000đ demo.");
    } else {
      setAppliedVoucher(null);
      showToast("Mã voucher không hợp lệ.");
    }
  };

  const handleBuffOrder = (service: (typeof BUFF_SERVICES)[number], link: string, quantity: number) => {
    if (!link.trim()) {
      showToast("Hãy chọn dịch vụ và nhập link hoặc username.");
      return;
    }
    const safeQuantity = Math.min(10000, Math.max(100, quantity));
    const discount = safeQuantity >= 10000 ? 0.1 : safeQuantity >= 5000 ? 0.05 : 0;
    const cost = Math.round((safeQuantity / 1000) * service.pricePer1k * (1 - discount));
    if (balance < cost) {
      setActiveTab("topup");
      showToast("Số dư demo chưa đủ.");
      return;
    }
    setBalance((current) => current - cost);
    createOrder(
      [`${service.name} · ${safeQuantity.toLocaleString("vi-VN")} · ${link.trim()}`],
      cost,
      discount ? `Số lượng giảm ${Math.round(discount * 100)}%` : "",
      "Đang xử lý",
      { productIds: [service.id], paymentMethod: "Ví Sachi" },
    );
    setActiveTab("orders");
    showToast("Đã tạo đơn Buff demo.");
  };

  const handleDemoTopup = (identity: { discordName: string; discordId: string }) => {
    const reference = topupReference;
    setBalance((current) => current + topupAmount);
    setTopupReference(newOrderId());
    void notifyDiscordWebhook({
      type: "bank-log",
      txType: "WALLET_TOPUP",
      orderId: reference,
      discordId: isDiscordId(identity.discordId) ? identity.discordId : "guest",
      customerName: identity.discordName,
      amount: topupAmount,
      bankOrCardInfo: `${settings.bank.bankName}; nội dung ${settings.bank.transferPrefix} ${reference}`,
      status: "Khách báo nạp · chờ xác minh",
    });
    showToast(`Mô phỏng cộng ${currency(topupAmount)} vào ví trên trình duyệt.`);
  };

  const bookTalent = (
    talent: BookingTalent,
    servicePackage: ServicePackage,
    slot: string,
    note: string,
  ) => {
    const product: CatalogProduct = {
      id: `booking-${talent.id}-${servicePackage.name}-${slot}`,
      name: `Booking ${talent.name} · ${servicePackage.name} · ${slot}${note ? ` · ${note}` : ""}`,
      category: "booking",
      tag: talent.type === "tarot" ? "Tarot" : talent.type === "design" ? "Design" : talent.type === "chill" ? "Chill" : "Game",
      emoji: talent.avatarEmoji,
      price: servicePackage.price,
      originalPrice: servicePackage.originalPrice ?? servicePackage.price,
      stock: 20,
      staffId: talent.id,
      warranty: "Đặt lịch trực tiếp với nhân viên",
      description: `${servicePackage.description} · Hẹn ${slot}. ${talent.bio}`,
    };
    addToCart(product, 1);
    setSelectedTalent(null);
  };

  const openChatForStaff = (staffId: string) => {
    setPreferredStaffId(
      (settings.staff ?? []).some((staff) => staff.id === staffId) ? staffId : "support",
    );
    setChatOpen(true);
  };

  const handleSpin = (blindBox = false) => {
    const unlockSpend = settings.rewardUnlockSpend ?? 500000;
    if (totalSpend < unlockSpend || gachaClaimed) {
      showToast(gachaClaimed ? "Bạn đã nhận quà của mốc này." : `Còn thiếu ${(unlockSpend - totalSpend).toLocaleString("vi-VN")}đ để mở khóa.`);
      return;
    }
    const prizes: { title: string; discountPercent?: number; discountFlat?: number }[] = blindBox
      ? [{ title: "Voucher 20.000đ", discountFlat: 20000 }]
      : [{ title: "Voucher 10%", discountPercent: 10 }];
    const prize = prizes[Math.floor(Math.random() * prizes.length)];
    const reward: RewardVoucher = { id: `reward-${Date.now().toString(36)}`, code: `SACHI-${Math.random().toString(36).slice(2, 6).toUpperCase()}`, title: prize.title, discountPercent: prize.discountPercent, discountFlat: prize.discountFlat, used: false, createdAt: new Date().toISOString() };
    setRewardMessage(`${reward.title} · ${reward.code}`);
    setRewardVouchers((current) => [reward, ...current]);
    setMyRewards((current) => [reward.title, ...current].slice(0, 5));
    setGachaClaimed(true);
    showToast(`Bạn nhận được: ${reward.title}`);
  };

  const handleHiring = (role: string, contact: string, message: string) => {
    const submission = `Ứng tuyển: ${role}\nLiên hệ: ${contact}\nGiới thiệu: ${message}`;
    void copyText(submission, "nội dung ứng tuyển");
    showToast("Đã chuẩn bị nội dung ứng tuyển để bạn gửi tới Discord.");
  };

  const handleRankOrder = (service: RankService) => {
    const product: CatalogProduct = {
      id: `rank-${service.id}-${service.game}-${service.price}`,
      name: service.name,
      category: "booking",
      tag: "Cày thuê",
      emoji: "🎮",
      price: service.price,
      originalPrice: service.price,
      stock: 20,
      warranty: "Tiến độ mô phỏng; xác nhận yêu cầu trước khi triển khai thật",
      description: `${service.game} · ${service.duration} · ${service.booster}. Thông tin nhạy cảm không được lưu trong giỏ.`,
      staffId: service.talentId,
      detailKind: "rank",
    };
    addToCart(product, 1);
  };

  const handleEventOrder = (
    service: EventService,
  ) => {
    const product = settings.products.find((item) => item.id === `event-${service.id}`)
      ?? EVENT_CATALOG.find((item) => item.id === `event-${service.id}`);
    if (!product) {
      showToast("Không tìm thấy gói SSM/Sự kiện.");
      return;
    }
    addToCart(product, 1);
  };

  const openProductDetail = (product: CatalogProduct) => setDetailProduct(product);

  const openBuffDetail = (service: (typeof BUFF_SERVICES)[number]) => {
    const savedProduct = settings.products.find((product) => product.id === service.id);
    const defaults: CatalogProduct = {
      id: service.id,
      name: service.name,
      category: "buff",
      tag: "Buff MXH",
      emoji: service.icon,
      price: service.pricePer1k,
      originalPrice: service.originalPricePer1k ?? Math.round(service.pricePer1k * 1.2),
      stock: 10000,
      warranty: "Tùy nền tảng và chất lượng link",
      description: `${service.name} · đơn giá theo 1.000 lượt.`,
      usageNotes: "Kiểm tra kỹ link công khai và chính sách nền tảng trước khi đặt.",
      detailKind: "buff",
      soldCount: 0,
      variants: service.variants,
      overview: `${service.name}. Chọn đúng server/gói trước khi gửi yêu cầu.`,
      longDescription: `${service.name}\n\nGiá áp dụng cho mỗi 1.000 lượt. Chọn server phù hợp, nhập đường dẫn nội dung công khai và chọn số lượng trong trang chi tiết.`,
    };
    setDetailProduct(savedProduct
      ? {
          ...defaults,
          ...savedProduct,
          variants: savedProduct.variants?.length ? savedProduct.variants : service.variants,
          detailKind: "buff",
          usageNotes: savedProduct.usageNotes || defaults.usageNotes,
          overview: savedProduct.overview || defaults.overview,
          longDescription: savedProduct.longDescription || defaults.longDescription,
        }
      : defaults);
  };

  const openEventDetail = (service: EventService) => {
    const product = settings.products.find((item) => item.id === `event-${service.id}`)
      ?? EVENT_CATALOG.find((item) => item.id === `event-${service.id}`);
    if (!product) {
      showToast("Không tìm thấy gói SSM/Sự kiện.");
      return;
    }
    setDetailProduct(product);
  };

  const addProductDetailToCart = (
    product: CatalogProduct,
    quantity: number,
    note: string,
  ) => {
    const customized = {
      ...product,
      id: `${product.id}-${Date.now().toString(36)}`,
      name: note ? `${product.name} · ${note}` : product.name,
    };
    if (addToCart(customized, quantity)) setDetailProduct(null);
  };

  const buyProductDetailNow = (
    product: CatalogProduct,
    quantity: number,
    note: string,
  ) => {
    const customized = {
      ...product,
      id: `${product.id}-${Date.now().toString(36)}`,
      name: note ? `${product.name} · ${note}` : product.name,
    };
    if (!addToCart(customized, quantity, false)) return;
    setDetailProduct(null);
    setCartOpen(false);
    setCheckoutOrderId(newOrderId());
    setCheckoutOpen(true);
  };

  const handleCardTopup = (details: { telco: CardTelco; amount: number; realAmount: number; discordId: string; gameInfo?: string }) => {
    const transaction: CardTopupTransaction = {
      id: newOrderId(),
      discordId: details.discordId,
      telco: details.telco,
      amount: details.amount,
      realAmount: details.realAmount,
      gameInfo: details.gameInfo,
      status: "Đang xử lý",
      createdAt: new Date().toISOString(),
    };
    setCardTransactions((current) => [transaction, ...current]);
    void notifyDiscordWebhook({
      type: "bank-log",
      txType: "CARD_EXCHANGE",
      orderId: transaction.id,
      discordId: isDiscordId(transaction.discordId) ? transaction.discordId : "guest",
      customerName: authUser?.displayName ?? memberName,
      amount: transaction.amount,
      bankOrCardInfo: `Thẻ cào ${transaction.telco}; số dư dự kiến ${transaction.realAmount.toLocaleString("vi-VN")}đ${transaction.gameInfo ? `; ${transaction.gameInfo}` : ""}`,
      status: "Yêu cầu đổi thẻ · chờ xác minh",
    });
    showToast(`Đã tạo yêu cầu nạp demo ${transaction.id}; không gửi thẻ thật.`);
  };

  const updateCardTransaction = (id: string, status: CardTopupTransaction["status"]) => {
    const transaction = cardTransactions.find((item) => item.id === id);
    if (transaction?.status === "Đang xử lý" && status === "Đã duyệt") {
      setBalance((current) => current + transaction.realAmount);
    }
    setCardTransactions((current) => current.map((transaction) => transaction.id === id ? { ...transaction, status } : transaction));
  };

  const createWithdrawalRequest = (details: { amount: number; payoutMethod: string; discordId: string }) => {
    if (details.amount <= 0 || details.amount > balance) {
      showToast("Số tiền rút không hợp lệ hoặc vượt quá số dư ví.");
      return;
    }
    const request: WithdrawalRequest = {
      id: newOrderId(),
      memberName,
      discordId: isDiscordId(details.discordId) ? details.discordId : undefined,
      amount: details.amount,
      payoutMethod: details.payoutMethod,
      status: "Chờ duyệt",
      createdAt: new Date().toISOString(),
    };
    setBalance((current) => current - details.amount);
    setWithdrawalRequests((current) => [request, ...current]);
    void notifyDiscordWebhook({
      type: "bank-log",
      txType: "WITHDRAWAL",
      orderId: request.id,
      discordId: request.discordId ?? "guest",
      customerName: request.memberName,
      amount: request.amount,
      bankOrCardInfo: `Kênh nhận ${request.payoutMethod}; không kèm số tài khoản`,
      status: "Yêu cầu rút · chờ Admin duyệt",
    });
    showToast(`Đã lưu yêu cầu ${request.id} trên thiết bị; shop cần xác minh riêng trước khi chuyển tiền.`);
  };

  const updateWithdrawalRequest = (id: string, status: WithdrawalRequest["status"]) => {
    const request = withdrawalRequests.find((item) => item.id === id);
    if (!request || request.status !== "Chờ duyệt") return;
    if (status === "Từ chối") setBalance((current) => current + request.amount);
    setWithdrawalRequests((current) => current.map((item) => item.id === id ? { ...item, status } : item));
  };

  const updateOrderStatus = (id: string, status: StoreOrder["status"]) => {
    if (!isAdmin && authUser?.role !== "staff") {
      showToast("Chỉ nhân viên hoặc Admin mới được cập nhật trạng thái đơn demo.");
      return;
    }
    const order = orders.find((item) => item.id === id);
    const normalizedStatus = normalizeOrderStatus(status);
    setOrders((current) => current.map((item) => item.id === id ? { ...item, status: normalizedStatus } : item));
    if (
      isAdmin &&
      order &&
      normalizedStatus === "Hoàn thành" &&
      normalizeOrderStatus(order.status) !== "Hoàn thành" &&
      !order.pointsAwarded &&
      isDiscordId(order.discordId) &&
      Math.floor(order.total / 1000) > 0
    ) {
      void notifyDiscordWebhook({
        type: "points",
        orderId: order.id,
        discordId: order.discordId,
        amount: Math.round(order.total),
      }).then((accepted) => {
        if (accepted) {
          setOrders((current) => current.map((item) => item.id === id ? { ...item, pointsAwarded: true } : item));
        }
      });
    }
  };

  const updateOrderCredentials = (
    id: string,
    deliveryCredentials: NonNullable<StoreOrder["deliveryCredentials"]>,
  ) => {
    if (!isAdmin) {
      showToast("Chỉ Admin mới được nhập thông tin bàn giao.");
      return;
    }
    setOrders((current) =>
      current.map((order) =>
        order.id === id ? { ...order, deliveryCredentials } : order,
      ),
    );
  };

  const submitCustomerFeedback = (entry: Omit<NonNullable<ShopSettings["feedback"]>[number], "id" | "approvalStatus"> & { orderId: string }) => {
    const completedOrder = orders.find((order) => order.id.toLowerCase() === entry.orderId.trim().toLowerCase() && normalizeOrderStatus(order.status) === "Hoàn thành");
    if (!completedOrder) {
      showToast("Chỉ mã đơn đã hoàn thành trong lịch sử mới gửi được Feedback.");
      return;
    }
    if (entry.productId && !(completedOrder.productIds ?? []).includes(entry.productId)) {
      showToast("Mã đơn không chứa sản phẩm này.");
      return;
    }
    if (entry.staffId && !(completedOrder.staffIds ?? []).includes(entry.staffId)) {
      showToast("Mã đơn không gắn với hồ sơ nhân viên này.");
      return;
    }
    if (entry.productGroup && !orderMatchesFeedbackGroup(completedOrder, entry.productGroup, settings.products, BUFF_SERVICES)) {
      showToast("Mã đơn không thuộc danh mục Feedback đã chọn.");
      return;
    }
    if ((settings.feedback ?? []).some((feedback) =>
      feedback.orderId === completedOrder.id &&
      feedback.productId === entry.productId &&
      feedback.staffId === entry.staffId,
    )) {
      showToast("Mỗi đơn hàng chỉ gửi được một Feedback.");
      return;
    }
    setSettings((current) => ({
      ...current,
      feedback: [{
        ...entry,
        id: `feedback-${Date.now().toString(36)}`,
        orderId: completedOrder.id,
        approvalStatus: "pending",
      }, ...(current.feedback ?? [])],
    }));
    showToast("Feedback đã gửi vào hàng chờ Admin duyệt.");
  };

  const updateFeedbackStatus = (id: string, status: "approved" | "rejected") => {
    const feedback = (settings.feedback ?? []).find((item) => item.id === id);
    if (!feedback) return;
    if (status === "approved" && feedback.approvalStatus !== "approved") setPoints((current) => current + 2000);
    setSettings((current) => ({
      ...current,
      feedback: (current.feedback ?? []).map((item) => item.id === id ? { ...item, approvalStatus: status } : item),
    }));
  };

  const updateTalentPosts = (talentId: string, posts: ShopSocialPost[]) => {
    if (!isAdmin && !(authUser?.role === "staff" && authUser.staffId === talentId)) {
      showToast("Chỉ nhân viên được gán đúng hồ sơ hoặc Admin mới được đăng bài.");
      return;
    }
    setSettings((current) => ({
      ...current,
      talents: (current.talents ?? []).map((talent) =>
        talent.id === talentId ? { ...talent, posts } : talent,
      ),
    }));
  };

  const submitMarketplaceListing = (
    listing: Omit<MarketplaceListing, "id" | "status">,
  ) => {
    setSettings((current) => ({
      ...current,
      marketplace: [
        { ...listing, id: `market-${Date.now()}`, status: "pending" },
        ...current.marketplace,
      ],
    }));
    showToast("Đã gửi yêu cầu ký gửi để Admin duyệt.");
  };

  const completeTip = (
    staff: ShopSettings["staff"][number],
    amount: number,
  ) => {
    if (!Number.isFinite(amount) || amount < 1000) {
      showToast("Mức tip tối thiểu là 1.000đ.");
      return;
    }
    setPoints((current) => current + Math.floor(amount / 1000));
    setTotalSpend((current) => current + amount);
    setTipOpen(false);
    showToast(`Đã mô phỏng tip ${currency(amount)} cho ${staff.name}.`);
  };

  const openGift = (product: CatalogProduct) => {
    setGiftProduct(product);
    setGiftOpen(true);
  };

  const tipStaffById = (staffId: string) => {
    const staff = (settings.staff ?? []).find((member) => member.id === staffId);
    if (!staff) {
      showToast("Chưa tìm thấy nhân viên nhận tip.");
      return;
    }
    setTipStaff(staff);
    setTipOpen(true);
  };

  const activeTalent = selectedTalent
    ? (settings.talents ?? []).find((talent) => talent.id === selectedTalent.id) ?? selectedTalent
    : null;

  if (isReady && settings.maintenanceMode && !isAdmin) {
    return (
      <div className="fixed inset-0 z-[9999] flex min-h-[100dvh] items-center justify-center overflow-y-auto bg-[#fff5fa] px-4 py-10 text-zinc-900 dark:bg-[#131126] dark:text-zinc-100">
        <section className="stream-panel w-full max-w-xl rounded-[2rem] border border-pink-200 bg-white/90 p-7 text-center shadow-xl dark:border-violet-900/60 dark:bg-[#1a1725]/95 sm:p-10">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-pink-50 text-4xl dark:bg-violet-950/40">🛠️</div>
          <p className="mt-5 text-[10px] font-black tracking-[0.24em] text-pink-600 dark:text-violet-300">SACHI SERVICE · BẢO TRÌ</p>
          <h1 className="mt-3 text-2xl font-black sm:text-3xl">Bé web đang được chị Xă yêu tút tát nhan sắc ✨</h1>
          <p className="mt-3 text-sm leading-6 text-zinc-600 dark:text-zinc-300">{settings.maintenanceMessage || "Shop sẽ sớm trở lại. Trong lúc chờ, bạn có thể liên hệ Sachi qua các kênh bên dưới nhé."}</p>
          <div className="mt-6 grid gap-2 sm:grid-cols-3">
            <a href="https://zalo.me" target="_blank" rel="noopener noreferrer" className="rounded-xl border border-pink-200 px-4 py-2 text-xs font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200">Liên hệ Zalo</a>
            <a href={SITE_CONFIG.supportZaloOrFb} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-pink-200 px-4 py-2 text-xs font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200">Facebook</a>
            <a href="https://discord.gg/sachiservice" target="_blank" rel="noopener noreferrer" className="rounded-xl border border-pink-200 px-4 py-2 text-xs font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200">Server Discord</a>
          </div>
          <button type="button" onClick={() => setAccountDialogOpen(true)} className="mt-6 rounded-full bg-pink-600 px-6 py-2 text-xs font-extrabold text-white dark:bg-violet-600">Đăng nhập Admin</button>
        </section>
        <AuthDialog open={accountDialogOpen} user={authUser} orders={orders} discordId={customerDiscordId} onDiscordIdChange={setCustomerDiscordId} onCopy={(value, label) => void copyText(value, label)} onClose={() => setAccountDialogOpen(false)} onRefreshUser={refreshAuthUser} onSignOut={handleSignOut} darkMode={darkMode} onToggleDarkMode={() => setDarkMode((value) => !value)} />
      </div>
    );
  }

  return (
    <div className="stream-world min-h-screen pb-28 text-zinc-900 transition-colors duration-300 dark:text-zinc-100 md:pb-12" style={bgStyle}>
      {ambientEnabled && <AmbientParticles darkMode={darkMode} />}
      <div className="stream-sparkles" aria-hidden="true">
        <span>✦</span><span>✦</span><span>✧</span><span>✦</span><span>✧</span><span>✦</span>
      </div>
      <span className="hanging-star hanging-star-one" aria-hidden="true">☆</span>
      <span className="hanging-star hanging-star-two" aria-hidden="true">✦</span>
      <span className="hanging-star hanging-star-three" aria-hidden="true">☆</span>
      <svg className="cloud-band cloud-band-top" viewBox="0 0 1440 150" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 74c78-60 163-47 222-3 53-62 150-69 207-14 60-83 191-75 245 5 69-49 164-25 194 23 62-70 168-66 223-6 69-56 170-39 212 11 43-40 93-47 137-25v85H0z" fill="currentColor" />
        <path d="M0 104c84-44 157-35 222-1 67-47 148-37 204 0 69-52 169-43 218 6 65-42 152-26 196 10 69-43 157-31 209 6 60-46 145-38 203-3 67-33 137-29 188-3v55H0z" fill="currentColor" opacity=".56" />
      </svg>
      <svg className="cloud-band cloud-band-bottom" viewBox="0 0 1440 190" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 89c62-39 130-40 183-9 68-74 178-69 237-4 71-80 194-62 237 10 76-56 177-41 216 15 69-74 184-67 234-7 78-64 195-41 246 16 32-26 57-35 87-29v109H0z" fill="currentColor" />
        <path d="M0 126c73-46 144-33 197-1 68-53 155-43 211 5 65-61 168-44 214 8 67-42 150-31 199 12 70-56 158-43 217 0 65-54 157-41 208 5 72-37 138-22 194 8v27H0z" fill="currentColor" opacity=".58" />
      </svg>

      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        user={authUser}
        onOpenAccount={() => setAccountDialogOpen(true)}
        balance={balance}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        onOpenChat={() => setChatOpen(true)}
        ambientEnabled={ambientEnabled}
        setAmbientEnabled={setAmbientEnabled}
        logoImageUrl={settings.characterImageUrl}
        shopTitle={settings.shopTitle}
      />

      <div className="announcement-bar relative z-20 overflow-hidden">
        <div className="announcement-track" aria-label="Thông báo cửa hàng">
          {[0, 1].map((copy) => (
            <span key={copy}>
              {settings.marquee || settings.shopTitle}
              {orders[0] ? `　✦　Mới ghi nhận mã đơn ${orders[0].id} · ${orders[0].items.length} sản phẩm` : ""}
              {"　✦　"}
            </span>
          ))}
        </div>
      </div>

      <SplashScreen darkMode={darkMode} mascotUrl={settings.heroImageUrl} />

      <main className="relative z-10 mx-auto max-w-7xl space-y-10 px-4 pt-6 sm:px-6 sm:pt-8">
        {activeTab === "overview" && (
          <>
            <section data-stream-label="✨ SACHI LIVE · 24/7" className="stream-panel hero-overlay relative isolate rounded-[2rem] border border-pink-200/80 bg-gradient-to-br from-rose-100 via-pink-50 to-amber-50 p-3.5 shadow-sm dark:border-violet-900/60 dark:from-[#281b39] dark:via-[#211a31] dark:to-[#302034] sm:p-10">
              <span className="absolute right-7 top-6 rounded-full border border-emerald-300/60 bg-emerald-50/85 px-3 py-1.5 text-[9px] font-black tracking-widest text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-300">
                <span className="mr-1.5 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" /> OPEN 24/7
              </span>
              <div className="grid items-center gap-2 md:grid-cols-[1fr_auto] md:gap-8">
                <div className="max-w-3xl">
                  <span className="inline-flex items-center gap-2 rounded-full border border-pink-200 bg-white/70 px-3 py-1.5 text-[10px] font-black tracking-wide text-pink-700 dark:border-violet-700/50 dark:bg-black/20 dark:text-violet-200">
                    <Sparkles className="h-3.5 w-3.5" /> KAWAII CLOUD SHOP
                  </span>
                  <h1 className="mt-2.5 text-2xl font-black leading-tight tracking-tight sm:mt-5 sm:text-5xl">
                    {settings.shopTitle}
                    <span className="ml-2 text-pink-500 dark:text-violet-300">✦</span>
                  </h1>
                  <p className="mt-2 max-w-2xl text-xs leading-5 text-zinc-600 dark:text-zinc-300 sm:mt-4 sm:text-base sm:leading-7">
                    {settings.heroSlogan}
                  </p>
                  <div className="mt-3.5 grid grid-cols-2 gap-2 sm:mt-6 sm:flex sm:flex-wrap sm:gap-3">
                    <button onClick={() => setActiveTab("discord")} className="kawaii-button-primary inline-flex items-center gap-2 px-5 py-2 text-sm shadow-lg shadow-pink-600/20">
                      Khám phá cửa hàng <ArrowRight className="h-4 w-4" />
                    </button>
                    <button onClick={() => setActiveTab("booking")} className="cloud-button inline-flex items-center gap-2 px-5 py-2 text-sm font-bold text-zinc-700 dark:text-zinc-200">
                      🎮 Tìm bạn đồng hành
                    </button>
                    <button onClick={() => setActiveTab("game-topup")} className="cloud-button inline-flex items-center gap-2 px-5 py-2 text-sm font-bold text-zinc-700 dark:text-zinc-200">
                      🎮 Nạp Game & Thẻ Cào
                    </button>
                    <button onClick={() => setActiveTab("rewards")} className="cloud-button inline-flex items-center gap-2 px-5 py-2 text-sm font-bold text-zinc-700 dark:text-zinc-200">
                      <Gift className="h-4 w-4" /> Thẻ & quà
                    </button>
                  </div>
                  <div className="mt-7 flex flex-wrap gap-2 text-[10px] font-bold text-zinc-600 dark:text-zinc-300">
                    <span className="rounded-full border border-pink-200 bg-white/70 px-3 py-1.5 dark:border-violet-900 dark:bg-white/5"><ShieldCheck className="mr-1 inline h-3.5 w-3.5 text-emerald-500" /> Huy hiệu & chính sách rõ ràng</span>
                    <span className="rounded-full border border-pink-200 bg-white/70 px-3 py-1.5 dark:border-violet-900 dark:bg-white/5"><Clock3 className="mr-1 inline h-3.5 w-3.5 text-pink-500 dark:text-violet-300" /> Hỗ trợ mỗi ngày</span>
                    <span className="rounded-full border border-amber-200 bg-amber-50/80 px-3 py-1.5 text-amber-800 dark:border-amber-900 dark:bg-amber-950/20 dark:text-amber-200">DEMO · dữ liệu lưu trên thiết bị</span>
                  </div>
                </div>
                <div className="relative mx-auto flex h-48 w-48 items-center justify-center sm:h-56 sm:w-56">
                  <div className="absolute inset-2 rounded-[2.5rem] border border-white/80 bg-white/45 shadow-xl shadow-pink-900/5  dark:border-white/10 dark:bg-white/5" />
                  <div className="absolute inset-7 rotate-6 rounded-[2rem] bg-gradient-to-br from-pink-300/70 to-amber-200/70 dark:from-violet-500/30 dark:to-pink-500/20" />
                  <div className="avatar-glow relative z-10 flex h-28 w-28 items-center justify-center overflow-hidden rounded-[2rem] border border-white/90 bg-white/85 dark:border-violet-200/20 dark:bg-[#211b38] sm:h-32 sm:w-32">
                    {settings.heroImageUrl ? (
                      <img src={settings.heroImageUrl} alt="Ảnh đại diện Sachi" className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-5xl sm:text-7xl" aria-hidden="true">🐰</span>
                    )}
                  </div>
                  {settings.characterImageUrl && <img src={settings.characterImageUrl} alt="" className="absolute -right-2 top-1 z-10 h-12 w-12 rounded-2xl border-2 border-white object-cover shadow-lg dark:border-violet-800" />}
                  <span className="absolute right-2 top-5 rounded-2xl border border-pink-100 bg-white px-3 py-2 text-2xl shadow-lg dark:border-violet-800 dark:bg-[#1b1726]">🔮</span>
                  <span className="absolute bottom-4 left-0 rounded-2xl border border-pink-100 bg-white px-3 py-2 text-2xl shadow-lg dark:border-violet-800 dark:bg-[#1b1726]">🎀</span>
                </div>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 border-t border-pink-200/70 pt-3 sm:mt-8 sm:gap-3 sm:pt-5 dark:border-violet-800/50 sm:max-w-xl">
                {[[`${settings.products.filter((product) => product.category === "discord").length}`, "Gói Discord"], [`${settings.products.filter((product) => product.category === "premium").length}`, "Gói Premium"], ["24/7", "Luôn sẵn sàng"]].map(([value, label]) => (
                  <div key={label}><p className="text-xl font-black text-pink-600 dark:text-violet-300">{value}</p><p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">{label}</p></div>
                ))}
              </div>
            </section>

            <OverviewView
              products={availableProducts}
              reviews={(settings.feedback ?? []).filter((review) => review.approvalStatus === "approved")}
              faqs={settings.faqs}
              query={query}
              onQueryChange={setQuery}
              saleTime={saleClock}
              onAdd={addToCart}
              onNavigate={setActiveTab}
              onGift={openGift}
              onDetail={openProductDetail}
            />
          </>
        )}

        {activeTab === "nitro" && (
          <CatalogView eyebrow="DISCORD MEMBERSHIP" title="Discord Nitro" description="Nitro Boost và Basic theo gói tháng/năm, với hình thức nhận được ghi rõ trên từng sản phẩm." category="nitro" products={filteredCatalog("nitro")} onAdd={addToCart} onGift={openGift} onDetail={openProductDetail} quantities={quantities} onQuantityChange={(id, value) => setQuantities((current) => ({ ...current, [id]: value }))} />
        )}
        {activeTab === "discord" && (
          <DiscordDecorShop products={filteredCatalog("discord")} query={query} onQueryChange={setQuery} onAdd={addToCart} onGift={openGift} onDetail={openProductDetail} />
        )}
        {activeTab === "premium" && (
          <CatalogView eyebrow="PREMIUM CORNER" title="Tài khoản Premium" description="Các gói tiện ích số mẫu. Kiểm tra mô tả, thời hạn và tình trạng kho trước khi đặt." category="premium" products={filteredCatalog("premium")} onAdd={addToCart} onGift={openGift} onDetail={openProductDetail} quantities={quantities} onQuantityChange={(id, value) => setQuantities((current) => ({ ...current, [id]: value }))} />
        )}
        {activeTab === "accounts" && (
          <CatalogView eyebrow="ACCOUNT SHELF" title="Clone & Gmail" description="Thông tin tồn kho và chính sách bảo hành hiển thị rõ trên từng sản phẩm." category="accounts" products={filteredCatalog("accounts")} onAdd={addToCart} onDetail={openProductDetail} quantities={quantities} onQuantityChange={(id, value) => setQuantities((current) => ({ ...current, [id]: value }))} />
        )}
        {activeTab === "buff" && (
          <BuffView services={BUFF_SERVICES} onDetail={openBuffDetail} />
        )}
        {activeTab === "grind" && (
          <BoostingView services={RANK_SERVICES} talents={settings.talents ?? BOOKING_TALENTS} orders={orders} isAdmin={isAdmin} ownerTitle={settings.rankOwnerTitle} ownerBannerUrl={settings.rankOwnerBannerUrl} ownerAvatarUrl={settings.rankOwnerAvatarUrl} ownerBio={settings.rankOwnerBio} ownerPresenceStatus={settings.rankOwnerPresenceStatus} ownerNote={settings.rankOwnerNote} rankPosts={settings.rankSocialPosts} onRankPostsChange={(rankSocialPosts) => void saveSettingsShared({ ...settings, rankSocialPosts })} rankFeedback={settings.rankFeedback} onOwnerChange={(patch) => void saveSettingsShared({ ...settings, rankOwnerTitle: patch.title ?? settings.rankOwnerTitle, rankOwnerBio: patch.bio ?? settings.rankOwnerBio, rankOwnerBannerUrl: patch.bannerUrl ?? settings.rankOwnerBannerUrl, rankOwnerAvatarUrl: patch.avatarUrl ?? settings.rankOwnerAvatarUrl, rankOwnerPresenceStatus: patch.status ?? settings.rankOwnerPresenceStatus, rankOwnerNote: patch.note ?? settings.rankOwnerNote })} onOrder={handleRankOrder} onConsult={(message) => { setPreferredStaffId("support"); setChatOpen(true); window.setTimeout(() => window.dispatchEvent(new CustomEvent("sachi-chat-prefill", { detail: message })), 0); }} onOfflineNotice={() => showToast("Nhân viên sẽ tư vấn trước khi chốt đơn")} />
        )}
        {activeTab === "events" && (
          <EventServiceView services={EVENT_SERVICES} onOrder={handleEventOrder} onDetail={openEventDetail} />
        )}
        {activeTab === "booking" && (
          <BookingView talents={settings.talents ?? BOOKING_TALENTS} onMessage={openChatForStaff} onTip={tipStaffById} onBook={setSelectedTalent} onOfflineNotice={() => showToast("Nhân viên này hiện đang off, bạn có thể để lại tin nhắn hoặc đặt lịch trước")} />
        )}
        {activeTab === "feedback" && <ShopProfileFeed feedback={settings.feedback ?? []} orders={orders} products={settings.products ?? []} buffServices={BUFF_SERVICES} memberName={memberName} ownerBio={settings.ownerBio} ownerBannerUrl={settings.ownerBannerUrl} ownerAvatarUrl={settings.ownerAvatarUrl} ownerPresenceStatus={settings.ownerPresenceStatus} ownerNote={settings.ownerNote} posts={settings.socialPosts ?? []} isAdmin={isAdmin} onOwnerChange={updateOwnerSettings} onPostsChange={(socialPosts: ShopSocialPost[]) => setSettings((current) => ({ ...current, socialPosts }))} onSubmit={submitCustomerFeedback} />}
        {activeTab === "marketplace" && (
          <MarketplaceView listings={settings.marketplace} onSubmit={submitMarketplaceListing} />
        )}
        {activeTab === "ranking" && (
          <RankingView entries={settings.leaderboard} period={leaderboardPeriod} onPeriodChange={setLeaderboardPeriod} />
        )}
        {activeTab === "rewards" && (
          <div className="space-y-4">
            <RewardsView memberName={memberName} onMemberNameChange={setMemberName} totalSpend={totalSpend} unlockSpend={settings.rewardUnlockSpend ?? 500000} points={points} reward={rewardMessage} onSpin={() => handleSpin()} onBlindBox={() => handleSpin(true)} gachaClaimed={gachaClaimed} vouchers={rewardVouchers.filter((item) => !item.used)} usedVouchers={rewardVouchers.filter((item) => item.used)} onUseVoucher={(item) => { setVoucherText(item.code); setAppliedVoucher({ code: item.code, percent: (item.discountPercent ?? 0) / 100, flat: item.discountFlat ?? 0 }); showToast(`Đã áp dụng ${item.code} vào giỏ hàng.`); }} onCopyVoucher={(code) => void copyText(code, "mã voucher")} />
            <CommunityPerks onCopy={(value, label) => void copyText(value, label)} onAddPoints={(earned) => setPoints((current) => current + earned)} onSevenDay={() => handleSpin(true)} />
            {myRewards.length > 0 && <div className="stream-panel rounded-2xl bg-white p-4 dark:bg-[#1a1725]"><p className="text-xs font-extrabold">Phần thưởng demo gần đây</p><div className="mt-2 flex flex-wrap gap-2">{myRewards.map((reward, index) => <span key={`${reward}-${index}`} className="rounded-full bg-amber-50 px-3 py-1.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/20 dark:text-amber-200">{reward}</span>)}</div></div>}
          </div>
        )}
        {activeTab === "orders" && (
          <OrdersView orders={orders} canManageStatuses={authUser?.role === "staff"} onOrderStatus={updateOrderStatus} voucher={voucherText} onVoucherChange={setVoucherText} onApplyVoucher={handleVoucher} onCopy={(value, label) => void copyText(value, label)} onOpenPolicy={() => setPolicyOpen(true)} />
        )}
        {activeTab === "hiring" && <HiringView onApply={handleHiring} isOpen={settings.hiringOpen} />}
        {activeTab === "game-topup" && <GameTopupView games={settings.gameTopupGames} cardProducts={settings.gameCardProducts} settings={settings.gameTopupSettings ?? DEFAULT_GAME_TOPUP_SETTINGS} bank={settings.bank} cardDiscounts={settings.cardTopupDiscounts} cardTransactions={cardTransactions} initialDiscordId={customerDiscordId} onDiscordIdChange={setCustomerDiscordId} customerName={authUser?.displayName ?? memberName} onCardPurchase={(product, quantity) => { addToCart(product, quantity); }} onCardExchange={handleCardTopup} onCardRequest={(details) => {
          handleCardTopup({
            telco: details.telco,
            amount: details.faceValue,
            realAmount: details.chargedAmount,
            discordId: details.discordId,
            gameInfo: details.gameInfo,
          });
        }} />}
        {activeTab === "topup" && (
          <div className="space-y-5">
            <header className="stream-panel flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]">
              <div><p className="text-[9px] font-black tracking-[0.16em] text-pink-600 dark:text-violet-300">SACHI WALLET</p><h1 className="mt-1 text-lg font-black">Nạp tiền / Số dư ví</h1></div>
              <p className="rounded-full bg-pink-50 px-4 py-2 text-sm font-black text-pink-700 dark:bg-violet-950/30 dark:text-violet-200">{balance.toLocaleString("vi-VN")}đ</p>
            </header>
            <nav aria-label="Thao tác ví" className="grid grid-cols-2 gap-2">
              <button type="button" aria-pressed={walletTab === "deposit"} onClick={() => setWalletTab("deposit")} className={`${walletTab === "deposit" ? "kawaii-button-primary" : "kawaii-button-secondary"} px-4 py-2 text-xs`}>Nạp Tiền Vào Ví</button>
              <button type="button" aria-pressed={walletTab === "withdraw"} onClick={() => setWalletTab("withdraw")} className={`${walletTab === "withdraw" ? "kawaii-button-primary" : "kawaii-button-secondary"} px-4 py-2 text-xs`}>Rút / Hoàn Tiền Về Ngân Hàng</button>
            </nav>
            {walletTab === "deposit" ? <div className="space-y-5">
              <div className="flex flex-wrap gap-2"><button onClick={() => setTopupMethod("vietqr")} className={`${topupMethod === "vietqr" ? "kawaii-button-primary" : "kawaii-button-secondary"} px-4 py-2 text-xs`}>VietQR Timo</button><button onClick={() => setTopupMethod("card")} className={`${topupMethod === "card" ? "kawaii-button-primary" : "kawaii-button-secondary"} px-4 py-2 text-xs`}>Thẻ cào</button></div>
              {topupMethod === "vietqr"
                ? <TopupView bank={settings.bank} amount={topupAmount} onAmountChange={setTopupAmount} onCopy={(value, label) => void copyText(value, label)} onDemoTopup={handleDemoTopup} discordInvite={SITE_CONFIG.discordInvite} reference={topupReference} initialDiscordId={customerDiscordId} onDiscordIdChange={setCustomerDiscordId} onNewReference={() => setTopupReference(newTopupReference())} />
                : <CardTopupView discounts={settings.cardTopupDiscounts} transactions={cardTransactions} initialDiscordId={customerDiscordId} onDiscordIdChange={setCustomerDiscordId} onSubmit={handleCardTopup} />}
            </div> : <WalletWithdrawalView balance={balance} memberName={memberName} discordId={customerDiscordId} withdrawalRequests={withdrawalRequests} onWithdrawalRequest={createWithdrawalRequest} />}
          </div>
        )}

        <footer className="flex flex-col gap-3 border-t border-pink-100 pb-24 pt-6 text-xs text-zinc-500 dark:border-violet-900/40 dark:text-zinc-400 sm:flex-row sm:items-center sm:justify-between md:pb-8">
          <div><p className="font-extrabold text-zinc-800 dark:text-zinc-200">{settings.shopTitle} <span className="text-pink-500">✦</span></p><p className="mt-1">{SITE_CONFIG.subTitle}</p></div>
          <p className="max-w-xl text-[10px] leading-4">Đăng nhập và vai trò được xác thực qua Supabase. Đơn hàng, bài đăng và cấu hình shop vẫn lưu trong localStorage; quyền trên dữ liệu chưa được bảo vệ ở máy chủ.</p>
        </footer>
      </main>

      {isAdmin && (
        <button
          onClick={() => setAdminOpen(true)}
          title="Mở Admin Studio"
          className="fixed bottom-28 left-3 z-30 inline-flex items-center gap-1.5 rounded-full border border-pink-200/90 bg-white/95 px-2.5 py-1.5 text-[10px] font-extrabold text-pink-700 shadow-md backdrop-blur transition hover:scale-105 dark:border-violet-800 dark:bg-[#211b38]/95 dark:text-violet-200 md:bottom-5"
        >
          <span>⚙️</span>
          <span className="hidden sm:inline">Admin Studio</span>
          <span className="sm:hidden">Admin</span>
        </button>
      )}

      <AmbientGifStickers stickers={settings.ambientStickers} />

      {liveNotice && activeTab === "overview" && (
        <div className="live-order-toast fixed right-3 top-24 z-30 max-w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl border border-pink-200 bg-white/95 p-3 shadow-xl backdrop-blur dark:border-violet-800 dark:bg-[#211b38]/95">
          <div className="flex items-start gap-2"><span className="text-lg">🛍️</span><div><p className="text-[9px] font-black tracking-widest text-pink-600 dark:text-violet-300">CLOUD ACTIVITY · DEMO</p><p className="mt-1 text-[10px] font-semibold leading-4">{liveNotice}</p></div><button onClick={() => setLiveNotice("")} aria-label="Đóng thông báo" className="ml-1 text-zinc-400"><X className="h-3.5 w-3.5" /></button></div>
        </div>
      )}

      {cartOpen && (
        <div className="fixed inset-0 z-[80] flex items-start justify-end bg-black/45 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setCartOpen(false); }}>
            <aside role="dialog" aria-modal="true" aria-labelledby="cart-title" data-stream-label="YOUR CART" className="stream-panel mt-[max(calc(env(safe-area-inset-top,0px)+14px),56px)] flex h-[calc(100dvh-max(calc(env(safe-area-inset-top,0px)+14px),56px))] w-full max-w-md flex-col overflow-hidden rounded-t-[32px] border border-white/10 bg-white shadow-2xl dark:bg-[#171420]" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
            <header className="flex shrink-0 items-center justify-between border-b border-zinc-100 px-5 pb-5 pt-0 dark:border-zinc-800">
              <div><h2 id="cart-title" className="font-extrabold">Giỏ hàng</h2><p className="text-xs text-zinc-500">{cartCount} sản phẩm · số dư {currency(balance)}</p></div>
              <button onClick={() => setCartOpen(false)} aria-label="Đóng giỏ hàng" className="rounded-full p-2 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/10"><X className="h-5 w-5" /></button>
            </header>
            <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
              {cart.length === 0 ? <p className="py-12 text-center text-sm text-zinc-500">Giỏ hàng đang trống.</p> : cart.map((line) => {
                const discountRate = line.product.category === "accounts" ? line.quantity >= 10 ? 0.1 : line.quantity >= 5 ? 0.05 : 0 : 0;
                const lineTotal = Math.round(line.product.price * line.quantity * (1 - discountRate));
                return <article key={line.product.id} className="rounded-2xl border border-zinc-100 p-4 dark:border-zinc-800"><div className="flex justify-between gap-3"><p className="text-xs font-bold">{line.product.name}</p><strong className="shrink-0 text-xs text-pink-600 dark:text-violet-300">{currency(lineTotal)}</strong></div><div className="mt-3 flex items-center justify-between"><span className="text-[10px] text-zinc-500">{currency(line.product.price)} / món {discountRate > 0 ? `· giảm ${Math.round(discountRate * 100)}%` : ""}</span><div className="flex items-center gap-2"><button onClick={() => updateCartQuantity(line.product.id, line.quantity - 1)} aria-label="Giảm số lượng" className="rounded-lg border border-zinc-200 p-1.5 dark:border-zinc-700">{line.quantity === 1 ? <Trash2 className="h-3.5 w-3.5" /> : <Minus className="h-3.5 w-3.5" />}</button><span className="w-5 text-center text-xs font-bold">{line.quantity}</span><button onClick={() => updateCartQuantity(line.product.id, line.quantity + 1)} aria-label="Tăng số lượng" className="rounded-lg border border-zinc-200 p-1.5 dark:border-zinc-700"><Plus className="h-3.5 w-3.5" /></button></div></div></article>;
              })}
            </div>
            {cart.length > 0 && (
              <footer className="border-t border-zinc-100 p-5 dark:border-zinc-800">
                <div className="mb-2 flex justify-between text-[10px] text-zinc-500"><span>Tạm tính</span><span>{currency(cartSubtotal)}</span></div>
                {bulkSavings > 0 && <div className="mb-2 flex justify-between text-[10px] text-emerald-600"><span>Giảm giá mua sỉ</span><span>−{currency(bulkSavings)}</span></div>}
                {appliedVoucher && <div className="mb-2 flex justify-between text-[10px] text-emerald-600"><span>Voucher {appliedVoucher.code}</span><span>−{currency(voucherSavings)}</span></div>}
                <div className="mb-4 flex justify-between border-t border-dashed border-zinc-200 pt-3 text-sm font-extrabold dark:border-zinc-700"><span>Tổng cộng</span><span className="text-pink-600 dark:text-violet-300">{currency(cartTotal)}</span></div>
                <div className="mb-3 flex gap-2"><input value={voucherText} onChange={(event) => setVoucherText(event.target.value)} placeholder="Mã SACHI10 / NEWBIE" className="min-w-0 flex-1 rounded-xl border border-zinc-200 bg-transparent px-3 py-2 text-[10px] dark:border-zinc-700" /><button onClick={handleVoucher} className="rounded-xl border border-pink-200 px-3 text-[10px] font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200">Áp dụng</button></div>
                <button onClick={checkout} className="w-full rounded-xl bg-pink-600 px-4 py-2.5 text-xs sm:py-2 sm:text-sm font-bold text-white transition hover:bg-pink-700 dark:bg-violet-600 dark:hover:bg-violet-500">Tiếp tục thanh toán VietQR · 100%</button>
                <button onClick={() => { if (balance < cartTotal) { showToast("Số dư ví chưa đủ, hãy nạp thêm trước nhé."); return; } setBalance((value) => value - cartTotal); setCart([]); setCartOpen(false); showToast(`Đã thanh toán ${currency(cartTotal)} bằng Ví.`); }} className="mt-2 w-full rounded-xl border border-pink-300 px-4 py-2.5 text-xs font-bold text-pink-700 dark:border-violet-700 dark:text-violet-200">Thanh toán bằng Ví · {currency(balance)}</button>
                <button onClick={() => { setCartOpen(false); setActiveTab("topup"); setWalletTab("deposit"); }} className="mt-2 w-full text-[10px] font-extrabold text-pink-600 underline dark:text-violet-300">Nạp tiền vào Ví</button>
                <p className="mt-2 text-center text-[9px] text-zinc-500">QR và xác nhận thanh toán chỉ mô phỏng; không xác minh ngân hàng.</p>
              </footer>
            )}
          </aside>
        </div>
      )}

      {detailProduct && <ProductDetailView product={detailProduct} feedback={settings.feedback ?? []} orders={orders} faqs={settings.faqs ?? []} relatedProducts={availableProducts} saleTime={saleClock} adminUnlocked={isAdmin} onAdminEdit={() => { if (isAdmin) setAdminOpen(true); }} onBack={() => setDetailProduct(null)} onAdd={addProductDetailToCart} onBuyNow={buyProductDetailNow} onFeedback={submitCustomerFeedback} onSelectRelated={setDetailProduct} />}
      {activeTalent && <StaffProfileView key={activeTalent.id} talent={activeTalent} staffFeedback={settings.feedback ?? []} orders={orders} rankServices={RANK_SERVICES.filter((service) => service.talentId === activeTalent.id)} onRankOrder={handleRankOrder} onBack={() => setSelectedTalent(null)} onAdd={bookTalent} onMessage={(talent) => { setSelectedTalent(null); openChatForStaff(talent.staffId ?? "support"); }} onTip={tipStaffById} onFeedback={submitCustomerFeedback} canEditSections={[]} isStaffAuthenticated={false} canPost={authUser?.role === "staff" && authUser.staffId === activeTalent.id} isAdmin={isAdmin} memberName={memberName} onPostsChange={updateTalentPosts} onOfflineAction={() => showToast("Nhân viên này hiện đang off, bạn có thể để lại tin nhắn hoặc đặt lịch trước")} staffTipAccount={settings.staff.find((member) => member.id === activeTalent.staffId)} />}
      <AdminStudio open={adminOpen} isAdmin={isAdmin} settings={settings} orders={orders} cardTransactions={cardTransactions} withdrawalRequests={withdrawalRequests} totalSpend={totalSpend} onCardTransactionStatus={updateCardTransaction} onWithdrawalStatus={updateWithdrawalRequest} onFeedbackStatus={updateFeedbackStatus} onOrderStatus={updateOrderStatus} onOrderCredentialsChange={updateOrderCredentials} onSyncDiscordCatalog={syncDiscordCatalog} discordOrderWebhookConfigured={discordWebhookStatus.orderConfigured} discordBankWebhookConfigured={discordWebhookStatus.bankConfigured} discordPointsWebhookConfigured={discordWebhookStatus.pointsConfigured} onTestDiscordWebhook={testDiscordWebhook} discordCatalogSyncing={discordCatalogSyncing} discordCatalogSyncMessage={discordCatalogSyncMessage} onClose={() => setAdminOpen(false)} onSave={(next) => void saveSettingsShared(next)} notify={showToast} />
      <AuthDialog open={accountDialogOpen} user={authUser} orders={orders} discordId={customerDiscordId} onDiscordIdChange={setCustomerDiscordId} onCopy={(value, label) => void copyText(value, label)} onClose={() => setAccountDialogOpen(false)} onRefreshUser={refreshAuthUser} onSignOut={handleSignOut} darkMode={darkMode} onToggleDarkMode={() => setDarkMode((value) => !value)} />
      <LiveChat open={chatOpen} preferredStaffId={preferredStaffId} staff={settings.staff ?? []} onOpen={() => setChatOpen(true)} onClose={() => setChatOpen(false)} />
      <CheckoutDialog open={checkoutOpen} orderId={checkoutOrderId} amount={cartTotal} bank={settings.bank} discordInvite={SITE_CONFIG.discordInvite} initialDiscordId={customerDiscordId} onDiscordIdChange={setCustomerDiscordId} onClose={() => setCheckoutOpen(false)} onConfirmDemoPayment={completeCheckout} />
      <TipDialog staff={tipStaff} open={tipOpen} onClose={() => setTipOpen(false)} onTip={completeTip} />
      <GiftDialog product={giftProduct} open={giftOpen} onClose={() => setGiftOpen(false)} onCopy={(value, label) => void copyText(value, label)} />
      <GiftReveal gift={giftReveal} onClose={() => setGiftReveal(null)} />
      <PolicyDialog open={policyOpen} onClose={() => setPolicyOpen(false)} />

      {toast && (
        <div role="status" className="fixed bottom-28 left-1/2 z-[140] flex max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-2 rounded-full border border-white/10 bg-zinc-900 px-4 py-2 text-center text-xs font-semibold text-white shadow-xl dark:bg-white dark:text-zinc-900 md:bottom-6">
          <Check className="h-4 w-4 shrink-0 text-emerald-400 dark:text-emerald-600" /> {toast}
        </div>
      )}
    </div>
  );
}

function isPersistedDemo(value: unknown): value is PersistedDemo {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<PersistedDemo>;
  return (
    isShopSettings(candidate.settings) &&
    Array.isArray(candidate.cart) &&
    candidate.cart.every(isCartLine) &&
    typeof candidate.balance === "number" &&
    Array.isArray(candidate.orders) &&
    candidate.orders.every(isStoreOrder) &&
    typeof candidate.points === "number" &&
    typeof candidate.totalSpend === "number" &&
    typeof candidate.memberName === "string" &&
    (candidate.customerDiscordId === undefined ||
      (typeof candidate.customerDiscordId === "string" && /^\d{0,20}$/.test(candidate.customerDiscordId))) &&
    (candidate.cardTransactions === undefined ||
      (Array.isArray(candidate.cardTransactions) && candidate.cardTransactions.every(isCardTopupTransaction))) &&
    (candidate.withdrawalRequests === undefined ||
      (Array.isArray(candidate.withdrawalRequests) && candidate.withdrawalRequests.every(isWithdrawalRequest)))
  );
}

function isWithdrawalRequest(value: unknown): value is WithdrawalRequest {
  if (typeof value !== "object" || value === null) return false;
  const request = value as Partial<WithdrawalRequest>;
  return (
    typeof request.id === "string" &&
    typeof request.memberName === "string" &&
    (request.discordId === undefined || typeof request.discordId === "string") &&
    typeof request.amount === "number" &&
    Number.isFinite(request.amount) &&
    typeof request.payoutMethod === "string" &&
    (request.status === "Chờ duyệt" ||
      request.status === "Đã chuyển khoản" ||
      request.status === "Từ chối") &&
    typeof request.createdAt === "string"
  );
}

function isCardTopupTransaction(value: unknown): value is CardTopupTransaction {
  if (typeof value !== "object" || value === null) return false;
  const transaction = value as Partial<CardTopupTransaction>;
  return (
    typeof transaction.id === "string" &&
    typeof transaction.discordId === "string" &&
    typeof transaction.telco === "string" &&
    ["Viettel", "Mobifone", "Vinaphone", "Vietnamobile", "Zing", "Garena"].includes(transaction.telco) &&
    typeof transaction.amount === "number" &&
    typeof transaction.realAmount === "number" &&
    (transaction.gameInfo === undefined || typeof transaction.gameInfo === "string") &&
    (transaction.status === "Đang xử lý" || transaction.status === "Đã duyệt" || transaction.status === "Từ chối") &&
    typeof transaction.createdAt === "string"
  );
}

function isShopSettings(value: unknown): value is ShopSettings {
  if (typeof value !== "object" || value === null) return false;
  const settings = value as Partial<ShopSettings>;
  return (
    typeof settings.shopTitle === "string" &&
    typeof settings.heroSlogan === "string" &&
    typeof settings.marquee === "string" &&
    typeof settings.bank === "object" &&
    settings.bank !== null &&
    Array.isArray(settings.products) &&
    Array.isArray(settings.faqs) &&
    Array.isArray(settings.feedback) &&
    Array.isArray(settings.leaderboard) &&
    (settings.mascotEnabled === undefined || typeof settings.mascotEnabled === "boolean") &&
    (settings.mascotImageUrl === undefined || typeof settings.mascotImageUrl === "string") &&
    (settings.mascotGreetings === undefined ||
      (typeof settings.mascotGreetings === "object" &&
        settings.mascotGreetings !== null &&
        typeof settings.mascotGreetings.morning === "string" &&
        typeof settings.mascotGreetings.afternoon === "string" &&
        typeof settings.mascotGreetings.night === "string")) &&
    (settings.ambientStickers === undefined ||
      (Array.isArray(settings.ambientStickers) &&
        settings.ambientStickers.every((sticker) =>
          typeof sticker.id === "string" &&
          typeof sticker.url === "string" &&
          typeof sticker.enabled === "boolean" &&
          typeof sticker.size === "number" &&
          typeof sticker.opacity === "number",
        ))) &&
    (settings.gameCardProducts === undefined ||
      (Array.isArray(settings.gameCardProducts) && settings.gameCardProducts.every(isGameCardProduct)))
  );
}

function isGameCardProduct(value: unknown): boolean {
  if (typeof value !== "object" || value === null) return false;
  const product = value as Record<string, unknown>;
  return typeof product.id === "string" &&
    typeof product.name === "string" &&
    typeof product.emoji === "string" &&
    (product.category === "game" || product.category === "phone" || product.category === "app") &&
    Array.isArray(product.packages) &&
    product.packages.every((entry) => {
      if (typeof entry !== "object" || entry === null) return false;
      const pack = entry as Record<string, unknown>;
      return typeof pack.id === "string" &&
        typeof pack.faceValue === "number" &&
        Number.isFinite(pack.faceValue) &&
        typeof pack.discountPercent === "number" &&
        Number.isFinite(pack.discountPercent) &&
        typeof pack.enabled === "boolean";
    });
}

function isCartLine(value: unknown): value is CartLine {
  if (typeof value !== "object" || value === null) return false;
  const line = value as Partial<CartLine>;
  return (
    typeof line.quantity === "number" &&
    typeof line.product === "object" &&
    line.product !== null &&
    typeof line.product.id === "string" &&
    typeof line.product.name === "string" &&
    typeof line.product.price === "number"
  );
}

function isStoreOrder(value: unknown): value is StoreOrder {
  if (typeof value !== "object" || value === null) return false;
  const order = value as Partial<StoreOrder>;
  return (
    typeof order.id === "string" &&
    typeof order.createdAt === "string" &&
    (order.status === "Chờ duyệt" ||
      order.status === "Đang xử lý" ||
      order.status === "Hoàn thành" ||
      order.status === "Chờ thanh toán" ||
      order.status === "Chờ xử lý" ||
      order.status === "Đã giao demo" ||
      order.status === "Đã hoàn thành") &&
    Array.isArray(order.items) &&
    typeof order.total === "number" &&
    typeof order.voucher === "string" &&
    typeof order.coinsEarned === "number" &&
    typeof order.deliveryNote === "string" &&
    Array.isArray(order.deliveredCredentials) &&
    order.deliveredCredentials.every((credential) => typeof credential === "string") &&
    typeof order.discordName === "string" &&
    typeof order.discordId === "string" &&
    (order.productIds === undefined || (Array.isArray(order.productIds) && order.productIds.every((id) => typeof id === "string"))) &&
    (order.staffIds === undefined || (Array.isArray(order.staffIds) && order.staffIds.every((id) => typeof id === "string"))) &&
    (order.progress === undefined || typeof order.progress === "number") &&
    (order.booster === undefined || typeof order.booster === "string") &&
    (order.customerUserId === undefined || typeof order.customerUserId === "string") &&
    (order.pointsAwarded === undefined || typeof order.pointsAwarded === "boolean") &&
    (order.deliveryCredentials === undefined ||
      (typeof order.deliveryCredentials === "object" &&
        order.deliveryCredentials !== null &&
        (["gmail", "password", "twoFactorKey", "activationKey"] as const).every((key) => {
          const value = order.deliveryCredentials?.[key];
          return value === undefined || typeof value === "string";
        })))
  );
}

function normalizeOrderStatus(status: StoreOrder["status"]): StoreOrder["status"] {
  if (status === "Chờ duyệt" || status === "Chờ thanh toán") return "Chờ duyệt";
  if (status === "Đang xử lý" || status === "Chờ xử lý") return "Đang xử lý";
  return "Hoàn thành";
}

function newOrderId() {
  return `SACHI-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

function newTopupReference() {
  return `NAP-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

function formatCountdown(remainingMs: number) {
  const totalSeconds = Math.floor(remainingMs / 1000);
  const hours = Math.floor(totalSeconds / 3600).toString().padStart(2, "0");
  const minutes = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}

function orderMatchesFeedbackGroup(
  order: StoreOrder,
  group: NonNullable<CustomerFeedback["productGroup"]>,
  products: CatalogProduct[],
  buffServices: BuffService[],
) {
  for (const productId of order.productIds ?? []) {
    const product = products.find((item) => item.id === productId);
    if (product?.category === "discord" || product?.category === "nitro") {
      if (group === "discord") return true;
    } else if (product?.category === "accounts") {
      if (group === "accounts") return true;
    } else if (product?.category === "premium") {
      if (group === "premium") return true;
    } else if (product?.category === "buff" || buffServices.some((item) => item.id === productId)) {
      if (group === "buff") return true;
    } else if (product?.category === "events" || productId.startsWith("event-")) {
      if (group === "ssm") return true;
    }
  }
  const summary = order.items.join(" ").toLocaleLowerCase("vi");
  if (group === "ssm") return /sổ sứ mệnh|\bssm\b|sự kiện/.test(summary);
  if (group === "buff") return /buff|tiktok|instagram|fanpage/.test(summary);
  if (group === "accounts") return /clone|gmail/.test(summary);
  if (group === "premium") return /spotify|netflix|canva|youtube premium/.test(summary);
  return /discord|nitro|decor/.test(summary);
}

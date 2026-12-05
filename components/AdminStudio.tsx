"use client";

import { useMemo, useState, type ChangeEvent } from "react";
import { createPortal } from "react-dom";
import {
  FileImage,
  FileJson,
  ImagePlus,
  Plus,
  RefreshCw,
  Save,
  Settings2,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type {
  BookingTalent,
  CatalogCategory,
  CatalogProduct,
  CustomerFeedback,
  ProductVariant,
  ServicePackage,
  StoreFaq,
} from "@/data/sachiData";
import {
  DEFAULT_MASCOT_GREETINGS,
  DEFAULT_CARD_TOPUP_DISCOUNTS,
  DEFAULT_GAME_CARD_PRODUCTS,
  DEFAULT_GAME_TOPUP_GAMES,
  DEFAULT_GAME_TOPUP_SETTINGS,
  type AmbientSticker,
  type CardTelco,
  type CardTopupTransaction,
  type GameTopupSetting,
  type GameTopupGame,
  type GameTopupPackage,
  type GameCardProduct,
  type GameCardPackage,
  type WithdrawalRequest,
  type ShopSettings,
  type StoreOrder,
} from "@/components/storefrontTypes";
import { isDiscordId } from "@/lib/discord/identity";
import ImageCropper from "@/components/ImageCropper";

interface AdminStudioProps {
  open: boolean;
  isAdmin: boolean;
  settings?: ShopSettings;
  orders?: StoreOrder[];
  cardTransactions?: CardTopupTransaction[];
  withdrawalRequests?: WithdrawalRequest[];
  totalSpend: number;
  onClose: () => void;
  onSave: (settings: ShopSettings) => void;
  onCardTransactionStatus?: (id: string, status: CardTopupTransaction["status"]) => void;
  onWithdrawalStatus?: (id: string, status: WithdrawalRequest["status"]) => void;
  onFeedbackStatus?: (id: string, status: "approved" | "rejected") => void;
  onOrderStatus?: (id: string, status: StoreOrder["status"]) => void;
  onOrderCredentialsChange?: (
    id: string,
    credentials: NonNullable<StoreOrder["deliveryCredentials"]>,
  ) => void;
  onSyncDiscordCatalog: () => Promise<void>;
  discordOrderWebhookConfigured: boolean;
  discordBankWebhookConfigured: boolean;
  discordPointsWebhookConfigured: boolean;
  onTestDiscordWebhook: (target: "order" | "bank" | "points", discordId: string) => Promise<void>;
  discordCatalogSyncing: boolean;
  discordCatalogSyncMessage: string;
  notify: (message: string) => void;
}

type StudioTab = "brand" | "appearance" | "connections" | "content" | "products" | "profiles" | "import" | "operations";

const formatCurrency = (amount: number) => `${amount.toLocaleString("vi-VN")}đ`;
const EMPTY_ADMIN_SETTINGS: ShopSettings = {
  shopTitle: "Sachi Service",
  heroSlogan: "",
  marquee: "",
  heroImageUrl: "",
  characterImageUrl: "",
  backgroundImageUrl: "",
  backgroundSize: 100,
  backgroundOpacity: 24,
  bank: {
    bankId: "TIMO",
    bankName: "Timo",
    accountNumber: "",
    accountName: "SACHI SERVICE",
    transferPrefix: "SACHI",
  },
  products: [],
  faqs: [],
  feedback: [],
  leaderboard: [],
  staff: [],
  talents: [],
  marketplace: [],
  blacklist: [],
  hiringOpen: false,
  language: "VI",
  lofiEnabled: false,
  cursorEffects: false,
  maintenanceMode: false,
  cardTopupDiscounts: { ...DEFAULT_CARD_TOPUP_DISCOUNTS },
  gameTopupSettings: { ...DEFAULT_GAME_TOPUP_SETTINGS },
  gameTopupGames: DEFAULT_GAME_TOPUP_GAMES,
  gameCardProducts: DEFAULT_GAME_CARD_PRODUCTS,
  ownerBio: "Dịch vụ số, cộng đồng gaming và những góc nhỏ thật dễ thương.",
  ownerBannerUrl: "",
  ownerAvatarUrl: "",
  socialPosts: [],
  mascotEnabled: true,
  mascotImageUrl: "",
  mascotGreetings: DEFAULT_MASCOT_GREETINGS,
  ambientStickers: [],
};

export default function AdminStudio({
  open,
  isAdmin,
  settings: providedSettings = EMPTY_ADMIN_SETTINGS,
  orders = [],
  cardTransactions = [],
  withdrawalRequests = [],
  totalSpend,
  onClose,
  onSave,
  onCardTransactionStatus,
  onWithdrawalStatus,
  onFeedbackStatus,
  onOrderStatus,
  onOrderCredentialsChange,
  onSyncDiscordCatalog,
  discordOrderWebhookConfigured,
  discordBankWebhookConfigured,
  discordPointsWebhookConfigured,
  onTestDiscordWebhook,
  discordCatalogSyncing,
  discordCatalogSyncMessage,
  notify,
}: AdminStudioProps) {
  const settings: ShopSettings = {
    ...EMPTY_ADMIN_SETTINGS,
    ...providedSettings,
    products: providedSettings.products ?? [],
    faqs: providedSettings.faqs ?? [],
    feedback: providedSettings.feedback ?? [],
    leaderboard: providedSettings.leaderboard ?? [],
    staff: providedSettings.staff ?? [],
    talents: providedSettings.talents ?? [],
    marketplace: providedSettings.marketplace ?? [],
    blacklist: providedSettings.blacklist ?? [],
    maintenanceMode: providedSettings.maintenanceMode ?? false,
    cardTopupDiscounts: {
      ...DEFAULT_CARD_TOPUP_DISCOUNTS,
      ...(providedSettings.cardTopupDiscounts ?? {}),
    },
    gameTopupSettings: {
      ...DEFAULT_GAME_TOPUP_SETTINGS,
      ...(providedSettings.gameTopupSettings ?? {}),
    },
    gameTopupGames: providedSettings.gameTopupGames?.length
      ? providedSettings.gameTopupGames
      : DEFAULT_GAME_TOPUP_GAMES,
    gameCardProducts: providedSettings.gameCardProducts ?? DEFAULT_GAME_CARD_PRODUCTS,
    mascotEnabled: providedSettings.mascotEnabled ?? true,
    mascotImageUrl: providedSettings.mascotImageUrl ?? "",
    mascotGreetings: {
      ...DEFAULT_MASCOT_GREETINGS,
      ...(providedSettings.mascotGreetings ?? {}),
    },
    ambientStickers: providedSettings.ambientStickers ?? [],
  };
  const safeOrders = orders ?? [];
  const mascotGreetings = settings.mascotGreetings ?? DEFAULT_MASCOT_GREETINGS;
  const safeCardTransactions = cardTransactions ?? [];
  const safeWithdrawalRequests = withdrawalRequests ?? [];
  const [tab, setTab] = useState<StudioTab>("brand");
  const [exchangeRate, setExchangeRate] = useState(18000);
  const [jsonInput, setJsonInput] = useState("");
  const [error, setError] = useState("");
  const [newProductName, setNewProductName] = useState("");
  const [newProductPrice, setNewProductPrice] = useState(25000);
  const [newProductCategory, setNewProductCategory] = useState<CatalogCategory>("discord");
  const [newProductImage, setNewProductImage] = useState("");
  const [blacklistDraft, setBlacklistDraft] = useState("");
  const [feedbackName, setFeedbackName] = useState("");
  const [feedbackService, setFeedbackService] = useState("");
  const [feedbackQuote, setFeedbackQuote] = useState("");
  const [feedbackCategory, setFeedbackCategory] = useState<CustomerFeedback["category"]>("tarot");
  const [feedbackImage, setFeedbackImage] = useState("");
  const [newStickerUrl, setNewStickerUrl] = useState("");
  const [testDiscordId, setTestDiscordId] = useState("");
  const [webhookTest, setWebhookTest] = useState<"order" | "points" | "bank" | null>(null);
  const [productCrop, setProductCrop] = useState<{ source: string; id: string } | null>(null);
  const [pwaCrop, setPwaCrop] = useState<{ source: string; field: "pwaIconUrl" | "pwaSplashBackgroundUrl" } | null>(null);
  const [talentCrop, setTalentCrop] = useState<{ source: string; talentId: string; field: "avatarUrl" | "bannerUrl" } | null>(null);

  const productCount = (settings.products ?? []).length;
  const tabs: { id: StudioTab; label: string }[] = [
    { id: "brand", label: "Giao diện" },
    { id: "appearance", label: "🎀 Giao diện & GIF Động" },
    { id: "connections", label: "⚙️ Kết nối & Webhook" },
    { id: "content", label: "Nội dung" },
    { id: "products", label: `Kho hàng (${productCount})` },
    { id: "profiles", label: `Hồ sơ (${(settings.talents ?? []).length})` },
    { id: "import", label: "Nhập JSON" },
    { id: "operations", label: "Vận hành" },
  ];

  const updateSettings = (patch: Partial<ShopSettings>) => {
    onSave({ ...settings, ...patch });
    setError("");
  };

  const closeStudio = () => {
    onClose();
  };

  const sendWebhookTest = async (target: "order" | "bank" | "points") => {
    if (target === "points" && !isDiscordId(testDiscordId)) {
      notify("Nhập Discord ID hợp lệ gồm 17–20 chữ số để thử cầu nối Inventor.");
      return;
    }
    setWebhookTest(target);
    try {
      await onTestDiscordWebhook(target, testDiscordId);
    } finally {
      setWebhookTest(null);
    }
  };

  const handleImageFile = (
    event: ChangeEvent<HTMLInputElement>,
    field: "heroImageUrl" | "characterImageUrl" | "backgroundImageUrl" | "ownerBannerUrl" | "ownerAvatarUrl" | "mascotImageUrl",
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Hãy chọn tệp ảnh PNG, JPG, WebP hoặc GIF.");
      return;
    }
    if (file.size > 2_000_000) {
      setError("Ảnh tải lên cần nhỏ hơn 2 MB để tránh vượt giới hạn lưu trữ trình duyệt.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setError("Không đọc được ảnh vừa chọn.");
        return;
      }
      updateSettings({ [field]: reader.result });
      notify("Đã cập nhật ảnh xem trước. Nội dung được lưu trên trình duyệt này.");
    };
    reader.onerror = () => setError("Không thể đọc tệp ảnh.");
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const handleDataImage = (event: ChangeEvent<HTMLInputElement>, field: "pwaIconUrl" | "pwaSplashBackgroundUrl") => {
    const file = event.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    if (file.size > 2 * 1024 * 1024) { notify("Ảnh tối đa 2 MB để Safari/PWA tải ổn định."); return; }
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === "string") setPwaCrop({ source: reader.result, field }); };
    reader.readAsDataURL(file);
  };

  const savePwaImage = async (value: string, field: "pwaIconUrl" | "pwaSplashBackgroundUrl") => {
    let next = value;
    try {
      const response = await fetch("/api/site-assets", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dataUrl: value, name: field }) });
      const payload = await response.json() as { url?: string; error?: string };
      if (response.ok && payload.url) next = payload.url;
    } catch { /* local data URL remains a safe offline fallback */ }
    updateSettings({ [field]: next });
  };

  const addSticker = (rawUrl: string, id: string) => {
    const url = rawUrl.trim();
    if (!url.startsWith("https://") && !url.startsWith("data:image/")) {
      setError("Sticker cần là URL HTTPS hoặc ảnh đã tải lên.");
      return;
    }
    const sticker: AmbientSticker = {
      id,
      url,
      enabled: true,
      size: 72,
      opacity: 22,
    };
    updateSettings({ ambientStickers: [...(settings.ambientStickers ?? []), sticker] });
    setNewStickerUrl("");
  };

  const handleStickerFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/gif", "image/png", "image/webp"].includes(file.type) || file.size > 2_000_000) {
      setError("Chọn sticker GIF, PNG hoặc WebP có dung lượng tối đa 2 MB.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setError("Không đọc được sticker GIF.");
        return;
      }
      addSticker(reader.result, `sticker-${crypto.randomUUID()}`);
    };
    reader.onerror = () => setError("Không thể đọc sticker vừa chọn.");
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const updateSticker = (id: string, patch: Partial<AmbientSticker>) => {
    updateSettings({
      ambientStickers: (settings.ambientStickers ?? []).map((sticker) =>
        sticker.id === id ? { ...sticker, ...patch } : sticker,
      ),
    });
  };

  const updateProduct = (id: string, patch: Partial<CatalogProduct>) => {
    updateSettings({
      products: (settings.products ?? []).map((product) =>
        product.id === id ? { ...product, ...patch } : product,
      ),
    });
  };

  const updateTalent = (id: string, patch: Partial<BookingTalent>) => {
    updateSettings({
      talents: (settings.talents ?? []).map((talent) =>
        talent.id === id ? { ...talent, ...patch } : talent,
      ),
    });
  };

  const addTalent = () => {
    const talent: BookingTalent = {
      id: createLocalId("talent"),
      type: "game",
      name: "Nhân viên mới",
      avatarEmoji: "🌸",
      online: false,
      presenceStatus: "offline",
      rating: 5,
      reviewsCount: 0,
      voiceTag: "Sẵn sàng hỗ trợ",
      badges: ["Nhân viên Sachi"],
      price: 50000,
      unit: "buổi",
      bio: "Cập nhật giới thiệu trong Admin Studio.",
      sampleReview: "",
      packages: [],
      accessKey: "",
      assignedSections: ["profile", "packages", "portfolio"],
    };
    updateSettings({ talents: [...(settings.talents ?? []), talent] });
  };

  const addStaffMember = () => {
    const member: ShopSettings["staff"][number] = {
      id: createLocalId("staff"),
      name: "Nhân viên mới",
      title: "Hỗ trợ khách hàng",
      avatar: "",
      online: false,
    };
    updateSettings({ staff: [...(settings.staff ?? []), member] });
  };

  const addLeaderboardEntry = () => {
    updateSettings({
      leaderboard: [
        ...(settings.leaderboard ?? []),
        { name: "Thành viên mới", title: "Cloud Member", spend: 0, avatar: "☁️" },
      ],
    });
  };

  const updateLeaderboardEntry = (
    index: number,
    patch: Partial<ShopSettings["leaderboard"][number]>,
  ) => {
    updateSettings({
      leaderboard: (settings.leaderboard ?? []).map((entry, entryIndex) =>
        entryIndex === index ? { ...entry, ...patch } : entry,
      ),
    });
  };

  const updateGameTopupGame = (id: string, patch: Partial<GameTopupGame>) => {
    updateSettings({
      gameTopupGames: settings.gameTopupGames.map((game) =>
        game.id === id ? { ...game, ...patch } : game,
      ),
    });
  };

  const updateGamePackage = (
    gameId: string,
    packageId: string,
    patch: Partial<GameTopupPackage>,
  ) => {
    updateSettings({
      gameTopupGames: settings.gameTopupGames.map((game) => game.id !== gameId
        ? game
        : {
            ...game,
            packages: game.packages.map((item) =>
              item.id === packageId ? { ...item, ...patch } : item,
            ),
          }),
    });
  };

  const addGameTopupGame = () => {
    const id = createLocalId("game");
    const game: GameTopupGame = {
      id,
      name: "Game mới",
      emoji: "🎮",
      currencyName: "Coin",
      packages: [],
    };
    updateSettings({
      gameTopupGames: [...settings.gameTopupGames, game],
      gameTopupSettings: {
        ...settings.gameTopupSettings,
        [id]: { enabled: true, discountPercent: 5, affiliateUrl: "" },
      },
    });
  };

  const addGamePackage = (gameId: string) => {
    const game = settings.gameTopupGames.find((item) => item.id === gameId);
    if (!game) return;
    const id = createLocalId("package");
    updateGameTopupGame(gameId, {
      packages: [...game.packages, {
        id,
        name: "Gói mới",
        coinAmount: 0,
        originalPrice: 0,
        bankPrice: 0,
      }],
    });
  };

  const removeGameTopupGame = (gameId: string) => {
    const gameTopupSettings = { ...settings.gameTopupSettings };
    delete gameTopupSettings[gameId];
    updateSettings({
      gameTopupGames: settings.gameTopupGames.filter((game) => game.id !== gameId),
      gameTopupSettings,
    });
  };

  const updateGameCardProduct = (id: string, patch: Partial<GameCardProduct>) => {
    updateSettings({
      gameCardProducts: settings.gameCardProducts.map((product) =>
        product.id === id ? { ...product, ...patch } : product,
      ),
    });
  };

  const updateGameCardPackage = (
    productId: string,
    packageId: string,
    patch: Partial<GameCardPackage>,
  ) => {
    updateSettings({
      gameCardProducts: settings.gameCardProducts.map((product) => product.id !== productId
        ? product
        : {
            ...product,
            packages: product.packages.map((item) =>
              item.id === packageId ? { ...item, ...patch } : item,
            ),
          }),
    });
  };

  const addGameCardProduct = () => {
    updateSettings({
      gameCardProducts: [...settings.gameCardProducts, {
        id: createLocalId("card"),
        name: "Mã thẻ mới",
        emoji: "🎫",
        category: "game",
        packages: [],
      }],
    });
  };

  const addGameCardPackage = (productId: string) => {
    const product = settings.gameCardProducts.find((item) => item.id === productId);
    if (!product) return;
    updateGameCardProduct(productId, {
      packages: [...product.packages, {
        id: createLocalId("card-package"),
        faceValue: 10000,
        discountPercent: 5,
        enabled: true,
      }],
    });
  };

  const updateTalentImage = (
    event: ChangeEvent<HTMLInputElement>,
    talentId: string,
    field: "avatarUrl" | "bannerUrl",
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 2_000_000) {
      setError("Ảnh hồ sơ phải là tệp ảnh nhỏ hơn 2 MB.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setError("Không đọc được ảnh hồ sơ.");
        return;
      }
      setTalentCrop({ source: reader.result, talentId, field });
    };
    reader.onerror = () => setError("Không thể đọc ảnh hồ sơ.");
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const handleTalentPortfolioImage = (
    event: ChangeEvent<HTMLInputElement>,
    talentId: string,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 700_000) {
      setError("Ảnh portfolio cần là tệp ảnh nhỏ hơn 700 KB.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setError("Không đọc được ảnh portfolio.");
        return;
      }
      const talent = (settings.talents ?? []).find((item) => item.id === talentId);
      if (!talent) {
        setError("Không tìm thấy hồ sơ cần cập nhật.");
        return;
      }
      updateTalent(talentId, {
        portfolioImages: [...(talent.portfolioImages ?? []), reader.result],
      });
      notify("Đã thêm ảnh portfolio.");
    };
    reader.onerror = () => setError("Không thể đọc ảnh portfolio.");
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const applyProductJson = (
    productId: string,
    field: "faqs" | "variants" | "decorOptions",
    raw: string,
  ) => {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error("Giá trị cần là mảng JSON.");
      if (field === "faqs" && !parsed.every(isStoreFaq)) throw new Error("FAQ cần question và answer dạng chữ.");
      if (field === "variants" && !parsed.every(isProductVariant)) throw new Error("Mỗi gói cần id, name, price và originalPrice.");
      if (field === "decorOptions" && !parsed.every(isDecorOption)) throw new Error("Mỗi tuỳ chọn Decor cần id hợp lệ, label, price, originalPrice và originalUsd.");
      updateProduct(productId, { [field]: parsed } as Pick<CatalogProduct, typeof field>);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "JSON không hợp lệ.");
    }
  };

  const applyTalentPackages = (talentId: string, raw: string) => {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed) || !parsed.every(isServicePackage)) throw new Error("Mỗi gói cần name, price, description và unit.");
      updateTalent(talentId, { packages: parsed });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "JSON bảng giá không hợp lệ.");
    }
  };

  const updateStaff = (id: string, patch: Partial<ShopSettings["staff"][number]>) => {
    updateSettings({
      staff: (settings.staff ?? []).map((member) =>
        member.id === id ? { ...member, ...patch } : member,
      ),
    });
  };

  const updateListing = (
    id: string,
    status: ShopSettings["marketplace"][number]["status"],
  ) => {
    updateSettings({
      marketplace: (settings.marketplace ?? []).map((listing) =>
        listing.id === id ? { ...listing, status } : listing,
      ),
    });
  };

  const addBlacklistEntry = () => {
    const entry = blacklistDraft.trim();
    if (!entry || (settings.blacklist ?? []).includes(entry)) return;
    updateSettings({ blacklist: [...(settings.blacklist ?? []), entry] });
    setBlacklistDraft("");
  };

  const exportBackup = () => {
    downloadFile(
      `sachi-demo-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify({
        settings,
        orders: safeOrders,
        cardTransactions: safeCardTransactions,
        withdrawalRequests: safeWithdrawalRequests,
        totalSpend,
      }, null, 2),
      "application/json",
    );
    notify("Đã xuất bản sao lưu dữ liệu demo.");
  };

  const exportOrders = () => {
    const rows = [
      ["Mã đơn", "Ngày tạo", "Trạng thái", "Sản phẩm", "Tổng"],
      ...safeOrders.map((order) => [
        order.id,
        order.createdAt,
        order.status,
        order.items.join("; "),
        String(order.total),
      ]),
    ];
    const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
    downloadFile("sachi-demo-orders.csv", `\uFEFF${csv}`, "text/csv;charset=utf-8");
    notify("Đã xuất lịch sử đơn demo dạng CSV.");
  };

  const addProduct = () => {
    if (!newProductName.trim()) {
      setError("Nhập tên sản phẩm trước khi thêm.");
      return;
    }
    const product: CatalogProduct = {
      id: createLocalId("custom"),
      name: newProductName.trim(),
      category: newProductCategory,
      tag: "Mới",
      emoji: "🎀",
      price: Math.max(0, newProductPrice),
      originalPrice: Math.max(0, newProductPrice),
      stock: 10,
      warranty: "Hỗ trợ theo đơn",
      description: "Sản phẩm mới · cập nhật mô tả trong Admin Studio.",
      ...(newProductImage ? { imageUrl: newProductImage } : {}),
    };
    updateSettings({ products: [...(settings.products ?? []), product] });
    setNewProductName("");
    setNewProductImage("");
    notify("Đã thêm sản phẩm vào danh mục đã chọn.");
  };

  const handleFeedbackImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 700_000) {
      setError("Ảnh Feedback cần là tệp ảnh nhỏ hơn 700 KB để phù hợp localStorage.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setError("Không đọc được ảnh Feedback.");
        return;
      }
      setFeedbackImage(reader.result);
      setError("");
    };
    reader.onerror = () => setError("Không thể đọc ảnh Feedback.");
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const addFeedback = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!feedbackName.trim() || !feedbackService.trim() || !feedbackQuote.trim()) {
      setError("Nhập tên khách, dịch vụ và nội dung Feedback.");
      return;
    }
    const entry: CustomerFeedback = {
      name: feedbackName.trim(),
      rank: "Khách hàng",
      service: feedbackService.trim(),
      category: feedbackCategory,
      stars: 5,
      quote: feedbackQuote.trim(),
      ...(feedbackImage ? { imageUrl: feedbackImage } : {}),
    };
    updateSettings({ feedback: [entry, ...(settings.feedback ?? [])] });
    setFeedbackName("");
    setFeedbackService("");
    setFeedbackQuote("");
    setFeedbackImage("");
    notify("Đã thêm Feedback do Admin đăng vào trang.");
  };

  const handleProductImage = (
    event: ChangeEvent<HTMLInputElement>,
    productId: string,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 2_000_000) {
      setError("Chọn ảnh hợp lệ có dung lượng tối đa 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setProductCrop({ source: reader.result, id: productId });
      } else {
        setError("Không đọc được ảnh sản phẩm.");
      }
    };
    reader.onerror = () => setError("Không thể đọc tệp ảnh sản phẩm.");
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const importJson = (raw = jsonInput) => {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        throw new Error("JSON phải là một mảng sản phẩm.");
      }
      if (parsed.length === 0) {
        throw new Error("Mảng JSON đang trống.");
      }
      const importedProducts = parsed.map((entry, index): CatalogProduct => {
        if (typeof entry !== "object" || entry === null) {
          throw new Error(`Phần tử ${index + 1} không phải object.`);
        }
        const row = entry as Record<string, unknown>;
        const name = typeof row.name === "string" ? row.name.trim() : "";
        const usd = Number(row.priceUSD ?? row.priceUsd ?? row.price);
        const imageUrl =
          typeof row.imageUrl === "string"
            ? row.imageUrl
            : typeof row.image === "string"
              ? row.image
              : "";
        if (!name || !Number.isFinite(usd) || usd < 0) {
          throw new Error(`Phần tử ${index + 1} cần có name và priceUSD hợp lệ.`);
        }
        return {
          id: createLocalId(`import-${index}`),
          name,
          category: "discord",
          tag: "Nhập JSON",
          emoji: "✨",
          price: Math.round(usd * exchangeRate),
          originalPrice: Math.round(usd * exchangeRate),
          stock: 10,
          warranty: "Cập nhật chính sách bảo hành trước khi bán",
          description: `Giá nguồn: $${usd.toFixed(2)} · quy đổi theo tỷ giá cài đặt.`,
          imageUrl,
        };
      });
      updateSettings({ products: [...(settings.products ?? []), ...importedProducts] });
      setJsonInput("");
      setError("");
      notify(`Đã nhập ${importedProducts.length} sản phẩm Discord decor.`);
    } catch (caught) {
      const message =
        caught instanceof Error ? caught.message : "Không thể đọc dữ liệu JSON.";
      setError(message);
    }
  };

  const handleJsonFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".json")) {
      setError("Chọn một tệp có đuôi .json.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setError("Không đọc được nội dung JSON.");
        return;
      }
      setJsonInput(reader.result);
      importJson(reader.result);
    };
    reader.onerror = () => setError("Không thể đọc tệp JSON.");
    reader.readAsText(file);
    event.target.value = "";
  };

  const updateJsonField = (
    key: "faqs" | "feedback" | "leaderboard",
    raw: string,
  ) => {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error("Nội dung phải là một mảng JSON.");
      updateSettings({ [key]: parsed } as Pick<ShopSettings, typeof key>);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "JSON không hợp lệ.");
    }
  };

  if (!open || !isAdmin) return null;

  const updateImageUrl = (
    field: "heroImageUrl" | "characterImageUrl" | "backgroundImageUrl",
    value: string,
  ) => updateSettings({ [field]: value });

  return (
    <>{typeof document !== "undefined" && createPortal(<div className="fixed inset-0 z-[120] flex items-end justify-center bg-[#130f20]/60 p-0 backdrop-blur-md sm:items-center sm:p-5" style={{ paddingTop: "max(calc(env(safe-area-inset-top, 0px) + 20px), 64px)" }}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-studio-title"
        className="stream-panel flex max-h-[calc(100dvh-64px)] w-full max-w-5xl flex-col overflow-y-auto rounded-t-[2rem] bg-white p-4 shadow-2xl dark:bg-[#1b1730] sm:max-h-[96vh] sm:rounded-[2rem] sm:p-6"
      >
        <header className="flex items-center justify-between gap-3 border-b border-pink-100 pb-4 dark:border-violet-900/50">
          <div className="flex items-center gap-3">
            <span className="rounded-2xl bg-pink-100 p-3 text-pink-700 dark:bg-violet-400/15 dark:text-violet-200">
              <Settings2 className="h-5 w-5" />
            </span>
            <div>
              <h2 id="admin-studio-title" className="font-black">Admin Studio Toàn Năng</h2>
              <p className="mt-1 text-[10px] text-zinc-500">Vai trò Admin đã xác thực · dữ liệu vẫn lưu cục bộ trong trình duyệt</p>
            </div>
          </div>
          <button onClick={closeStudio} aria-label="Đóng Admin Studio" className="rounded-full p-2 hover:bg-zinc-100 dark:hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </header>

        <nav className="my-4 flex flex-wrap gap-2 py-1 pb-1">
          {tabs.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-bold ${
                tab === item.id
                  ? "bg-pink-600 text-white dark:bg-violet-600"
                  : "bg-pink-50 text-zinc-600 dark:bg-white/5 dark:text-zinc-300"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {error && (
          <p role="alert" className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:bg-rose-950/25 dark:text-rose-300">
            {error}
          </p>
        )}

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto pr-1">
          {tab === "appearance" && (
            <div className="space-y-5">
              <section className="space-y-4 rounded-2xl border border-pink-100 bg-pink-50/50 p-4 dark:border-violet-900/50 dark:bg-white/5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-extrabold">Bé Mascot Chibi</h3>
                    <p className="mt-1 text-[10px] text-zinc-500">Mặc định là mèo pixel-art; mascot nổi phía trên nút chat và không chặn thao tác.</p>
                  </div>
                  <button type="button" aria-pressed={settings.mascotEnabled !== false} onClick={() => updateSettings({ mascotEnabled: settings.mascotEnabled === false })} className={`rounded-full px-3 py-2 text-[10px] font-bold ${settings.mascotEnabled !== false ? "bg-emerald-100 text-emerald-800" : "bg-zinc-200 text-zinc-700 dark:bg-white/10 dark:text-zinc-300"}`}>
                    {settings.mascotEnabled !== false ? "ĐANG BẬT" : "ĐANG TẮT"}
                  </button>
                </div>
                <Field label="URL ảnh Mascot GIF / WebP / PNG">
                  <input value={settings.mascotImageUrl ?? ""} onChange={(event) => updateSettings({ mascotImageUrl: event.target.value })} placeholder="https://.../sachi.gif" className={inputClass} />
                </Field>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-pink-200 px-3 py-2 text-[10px] font-bold dark:border-violet-800">
                  <ImagePlus className="h-4 w-4" /> Tải Mascot từ máy (tối đa 2 MB)
                  <input type="file" accept="image/gif,image/webp,image/png" className="sr-only" onChange={(event) => handleImageFile(event, "mascotImageUrl")} />
                </label>
                {settings.mascotImageUrl && (
                  <div className="flex items-center gap-3 rounded-xl bg-white p-3 dark:bg-black/10">
                    <img src={settings.mascotImageUrl} alt="Xem trước Mascot" className="h-16 w-16 rounded-xl object-contain" />
                    <button type="button" onClick={() => updateSettings({ mascotImageUrl: "" })} className="rounded-lg border border-rose-200 px-3 py-2 text-[10px] font-bold text-rose-600">Dùng mèo pixel mặc định</button>
                  </div>
                )}
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Lời chào buổi sáng">
                    <input value={mascotGreetings.morning} onChange={(event) => updateSettings({ mascotGreetings: { ...mascotGreetings, morning: event.target.value } })} className={inputClass} />
                  </Field>
                  <Field label="Lời chào buổi chiều">
                    <input value={mascotGreetings.afternoon} onChange={(event) => updateSettings({ mascotGreetings: { ...mascotGreetings, afternoon: event.target.value } })} className={inputClass} />
                  </Field>
                  <Field label="Lời chào buổi khuya">
                    <input value={mascotGreetings.night} onChange={(event) => updateSettings({ mascotGreetings: { ...mascotGreetings, night: event.target.value } })} className={inputClass} />
                  </Field>
                </div>
              </section>

              <section className="space-y-4 rounded-2xl border border-violet-100 p-4 dark:border-violet-900/50">
                <div>
                  <h3 className="text-sm font-extrabold">Sticker GIF trang trí nền</h3>
                  <p className="mt-1 text-[10px] text-zinc-500">Sticker có opacity thấp, pointer-events-none và nằm dưới nội dung chính.</p>
                </div>
                <form onSubmit={(event) => { event.preventDefault(); addSticker(newStickerUrl, `sticker-${crypto.randomUUID()}`); }} className="grid gap-2 sm:grid-cols-[1fr_auto]">
                  <input value={newStickerUrl} onChange={(event) => setNewStickerUrl(event.target.value)} placeholder="URL HTTPS của GIF / WebP / PNG" className={inputClass} />
                  <button type="submit" className="kawaii-button-primary px-4 py-2 text-[10px]">Thêm sticker</button>
                </form>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-pink-300 px-3 py-2 text-[10px] font-bold dark:border-violet-800">
                  <Upload className="h-4 w-4" /> Tải sticker GIF / PNG / WebP
                  <input type="file" accept="image/gif,image/webp,image/png" className="sr-only" onChange={handleStickerFile} />
                </label>
                {(settings.ambientStickers ?? []).map((sticker) => (
                  <article key={sticker.id} className="grid gap-3 rounded-xl border border-zinc-200 p-3 dark:border-zinc-700 sm:grid-cols-[auto_1fr_auto]">
                    <div className="flex items-center gap-2">
                      <img src={sticker.url} alt="" className="h-12 w-12 rounded-lg object-contain" />
                      <label className="flex items-center gap-1 text-[9px] font-bold">
                        <input type="checkbox" checked={sticker.enabled} onChange={(event) => updateSticker(sticker.id, { enabled: event.target.checked })} className="accent-pink-600" />
                        Bật
                      </label>
                    </div>
                    <div className="space-y-2">
                      <input value={sticker.url} onChange={(event) => updateSticker(sticker.id, { url: event.target.value })} aria-label="URL sticker GIF" className={inputClass} />
                      <label className="flex items-center gap-2 text-[9px]">Kích thước {sticker.size}px<input type="range" min="24" max="160" value={sticker.size} onChange={(event) => updateSticker(sticker.id, { size: Number(event.target.value) })} className="flex-1 accent-pink-500" /></label>
                      <label className="flex items-center gap-2 text-[9px]">Độ mờ {sticker.opacity}%<input type="range" min="5" max="45" value={sticker.opacity} onChange={(event) => updateSticker(sticker.id, { opacity: Number(event.target.value) })} className="flex-1 accent-pink-500" /></label>
                    </div>
                    <button type="button" aria-label="Xóa sticker" onClick={() => updateSettings({ ambientStickers: (settings.ambientStickers ?? []).filter((item) => item.id !== sticker.id) })} className="rounded-lg border border-rose-200 p-2 text-rose-600"><Trash2 className="h-4 w-4" /></button>
                  </article>
                ))}
                {(settings.ambientStickers ?? []).length === 0 && <p className="text-[10px] text-zinc-500">Chưa có sticker nền.</p>}
              </section>
            </div>
          )}

          {tab === "connections" && (
            <section className="space-y-4 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-700">
              <div>
                <h3 className="text-sm font-extrabold">Ba kênh Webhook Discord</h3>
                <p className="mt-1 text-[10px] leading-5 text-zinc-500">URL chỉ lưu trong biến môi trường server, không dán vào trình duyệt. Mỗi kênh có trạng thái riêng; sau khi đổi biến môi trường cần khởi động lại ứng dụng.</p>
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                <div role="status" className={`rounded-xl p-3 text-xs font-bold ${discordOrderWebhookConfigured ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/25 dark:text-emerald-200" : "bg-amber-50 text-amber-900 dark:bg-amber-950/20 dark:text-amber-200"}`}>
                  Đơn hàng & QR: {discordOrderWebhookConfigured ? "đã cấu hình" : "chưa cấu hình"}
                  <p className="mt-1 break-all font-mono text-[9px]">DISCORD_WEBHOOK_ORDER_URL</p>
                </div>
                <div role="status" className={`rounded-xl p-3 text-xs font-bold ${discordBankWebhookConfigured ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/25 dark:text-emerald-200" : "bg-amber-50 text-amber-900 dark:bg-amber-950/20 dark:text-amber-200"}`}>
                  Log Bank Auto: {discordBankWebhookConfigured ? "đã cấu hình" : "chưa cấu hình"}
                  <p className="mt-1 break-all font-mono text-[9px]">DISCORD_WEBHOOK_BANK_URL</p>
                </div>
                <div role="status" className={`rounded-xl p-3 text-xs font-bold ${discordPointsWebhookConfigured ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/25 dark:text-emerald-200" : "bg-amber-50 text-amber-900 dark:bg-amber-950/20 dark:text-amber-200"}`}>
                  Inventor tích điểm: {discordPointsWebhookConfigured ? "đã cấu hình" : "chưa cấu hình"}
                  <p className="mt-1 break-all font-mono text-[9px]">DISCORD_WEBHOOK_POINTS_URL</p>
                </div>
              </div>
              <div className="space-y-3 rounded-xl bg-zinc-50 p-3 text-[10px] leading-5 text-zinc-600 dark:bg-white/5 dark:text-zinc-300">
                <p>Đặt <code>DISCORD_WEBHOOK_ORDER_URL</code>, <code>DISCORD_WEBHOOK_BANK_URL</code> và <code>DISCORD_WEBHOOK_POINTS_URL</code> ở môi trường server. Nếu chưa đặt URL đơn hàng, hệ thống dùng <code>DISCORD_WEBHOOK_URL</code> (sau đó là biến legacy <code>DISCORD_GAME_TOPUP_WEBHOOK_URL</code>). Không dùng tiền tố <code>NEXT_PUBLIC_</code>.</p>
                <div><p className="font-bold">Cầu nối Đơn hàng</p><code className="break-all">NEW_ORDER|orderId|discordId/guest|customerName|itemTitle|amount|paymentMethod|note</code></div>
                <div><p className="font-bold">Log Bank Auto</p><code className="break-all">BANK_LOG|txType|orderId|discordId/guest|customerName|amount|bankOrCardInfo|status</code></div>
                <div><p className="font-bold">Inventor Tích điểm</p><code className="break-all">ADD_POINTS|discordId|points|orderId|amount</code><p>1.000đ = 1 điểm, làm tròn xuống. Điểm gửi khi Admin xác nhận hoàn thành đơn. Thanh toán hiện tại là bản demo và chưa được ngân hàng xác minh.</p></div>
                <button type="button" disabled={!discordOrderWebhookConfigured || webhookTest !== null} onClick={() => void sendWebhookTest("order")} className="rounded-xl border border-pink-200 px-3 py-2 text-[10px] font-bold text-pink-800 disabled:opacity-50 dark:border-violet-800 dark:text-violet-200">
                  {webhookTest === "order" ? "Đang gửi..." : "Gửi thử cầu nối Đơn hàng"}
                </button>
                <button type="button" disabled={!discordBankWebhookConfigured || webhookTest !== null} onClick={() => void sendWebhookTest("bank")} className="ml-2 rounded-xl border border-teal-200 px-3 py-2 text-[10px] font-bold text-teal-800 disabled:opacity-50 dark:border-teal-800 dark:text-teal-200">
                  {webhookTest === "bank" ? "Đang gửi..." : "Gửi thử cầu nối Log Bank Auto"}
                </button>
                <div className="space-y-2 rounded-xl border border-zinc-200 p-3 dark:border-zinc-700">
                  <label className="block font-bold">Discord ID kiểm thử (17–20 chữ số)
                    <input inputMode="numeric" maxLength={20} value={testDiscordId} onChange={(event) => setTestDiscordId(event.target.value.replace(/\D/g, "").slice(0, 20))} className={`${inputClass} mt-1.5`} />
                  </label>
                  <p className="text-amber-700 dark:text-amber-300">Lưu ý: gửi thử sẽ cộng thực tế 1 điểm cho ID đã nhập.</p>
                  <button type="button" disabled={!discordPointsWebhookConfigured || webhookTest !== null || !isDiscordId(testDiscordId)} onClick={() => void sendWebhookTest("points")} className="rounded-xl border border-pink-200 px-3 py-2 text-[10px] font-bold text-pink-800 disabled:opacity-50 dark:border-violet-800 dark:text-violet-200">
                    {webhookTest === "points" ? "Đang gửi..." : "Gửi thử cầu nối Inventor Tích điểm"}
                  </button>
                </div>
              </div>
            </section>
          )}

          {tab === "brand" && (
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-3">
                <Field label="Tên shop">
                  <input value={settings.shopTitle} onChange={(event) => updateSettings({ shopTitle: event.target.value })} className={inputClass} />
                </Field>
                <Field label="Slogan Hero">
                  <textarea rows={3} value={settings.heroSlogan} onChange={(event) => updateSettings({ heroSlogan: event.target.value })} className={inputClass} />
                </Field>
                <Field label="Ticker Bar · ưu đãi & thông báo hoạt động">
                  <textarea rows={2} value={settings.marquee} onChange={(event) => updateSettings({ marquee: event.target.value })} className={inputClass} />
                </Field>
                <Field label="About me · Profile Chủ Shop">
                  <textarea rows={4} value={settings.ownerBio ?? ""} onChange={(event) => updateSettings({ ownerBio: event.target.value })} className={inputClass} />
                </Field>
                <Field label="Ảnh bìa Profile Chủ Shop · URL">
                  <input value={settings.ownerBannerUrl ?? ""} onChange={(event) => updateSettings({ ownerBannerUrl: event.target.value })} placeholder="https://..." className={inputClass} />
                </Field>
                <ImageUpload label="Tải ảnh bìa Profile" onChange={(event) => handleImageFile(event, "ownerBannerUrl")} />
                <Field label="Avatar Profile Chủ Shop · URL">
                  <input value={settings.ownerAvatarUrl ?? ""} onChange={(event) => updateSettings({ ownerAvatarUrl: event.target.value })} placeholder="https://..." className={inputClass} />
                </Field>
                <ImageUpload label="Tải avatar Profile" onChange={(event) => handleImageFile(event, "ownerAvatarUrl")} />
                <div className="mt-4 rounded-2xl border border-violet-200 bg-violet-50/60 p-4 dark:border-violet-900/50 dark:bg-violet-950/20">
                  <p className="text-xs font-black">Hồ sơ riêng · Cày thuê & kéo rank</p>
                  <input value={settings.rankOwnerTitle ?? "Sachi Rank Support"} onChange={(event) => updateSettings({ rankOwnerTitle: event.target.value })} placeholder="Tên hồ sơ Cày thuê" className={`${inputClass} mt-2`} />
                  <textarea value={settings.rankOwnerBio ?? ""} onChange={(event) => updateSettings({ rankOwnerBio: event.target.value })} placeholder="Mô tả riêng Cày thuê" rows={2} className={`${inputClass} mt-2`} />
                  <input value={settings.rankOwnerBannerUrl ?? ""} onChange={(event) => updateSettings({ rankOwnerBannerUrl: event.target.value })} placeholder="URL banner Cày thuê" className={`${inputClass} mt-2`} />
                  <input value={settings.rankOwnerAvatarUrl ?? ""} onChange={(event) => updateSettings({ rankOwnerAvatarUrl: event.target.value })} placeholder="URL avatar Cày thuê" className={`${inputClass} mt-2`} />
                  <input value={settings.rankOwnerNote ?? ""} onChange={(event) => updateSettings({ rankOwnerNote: event.target.value })} placeholder="Note trạng thái Cày thuê" className={`${inputClass} mt-2`} />
                  <select value={settings.rankOwnerPresenceStatus ?? "online"} onChange={(event) => updateSettings({ rankOwnerPresenceStatus: event.target.value as ShopSettings["rankOwnerPresenceStatus"] })} className={`${inputClass} mt-2`}><option value="online">🟢 Trực tuyến</option><option value="busy">🌙 Vắng mặt</option><option value="offline">⚪ Ngoại tuyến</option></select>
                </div>
                <Field label="Mốc mở Quay may mắn / Hộp mù (đã chi)"><input type="number" min="0" value={settings.rewardUnlockSpend ?? 500000} onChange={(event) => updateSettings({ rewardUnlockSpend: Math.max(0, Number(event.target.value)) })} className={inputClass} /></Field>
                <Field label="Ảnh nền từ URL">
                  <input value={settings.backgroundImageUrl} onChange={(event) => updateImageUrl("backgroundImageUrl", event.target.value)} placeholder="https://..." className={inputClass} />
                </Field>
                <ImageUpload label="Ảnh nền từ máy (tối đa 2 MB)" onChange={(event) => handleImageFile(event, "backgroundImageUrl")} />
                <Field label={`Kích thước nền: ${settings.backgroundSize}%`}>
                  <input type="range" min="50" max="160" value={settings.backgroundSize} onChange={(event) => updateSettings({ backgroundSize: Number(event.target.value) })} className="w-full accent-pink-500" />
                </Field>
                <Field label={`Độ mờ nền: ${settings.backgroundOpacity}%`}>
                  <input type="range" min="0" max="100" value={settings.backgroundOpacity} onChange={(event) => updateSettings({ backgroundOpacity: Number(event.target.value) })} className="w-full accent-pink-500" />
                </Field>
              </div>
              <div className="space-y-3">
                <Field label="Ảnh Hero từ URL">
                  <input value={settings.heroImageUrl} onChange={(event) => updateImageUrl("heroImageUrl", event.target.value)} placeholder="https://... GIF / PNG" className={inputClass} />
                </Field>
                <ImageUpload label="Tải ảnh Hero lên" onChange={(event) => handleImageFile(event, "heroImageUrl")} />
                <Field label="Ảnh nhân vật phụ từ URL">
                  <input value={settings.characterImageUrl} onChange={(event) => updateImageUrl("characterImageUrl", event.target.value)} placeholder="https://... GIF / PNG" className={inputClass} />
                </Field>
                <ImageUpload label="Tải nhân vật phụ lên" onChange={(event) => handleImageFile(event, "characterImageUrl")} />
                <div className="grid grid-cols-2 gap-3 pt-1">
                  {settings.heroImageUrl && <img src={settings.heroImageUrl} alt="Xem trước Hero" className="aspect-video w-full rounded-2xl border border-pink-100 object-cover dark:border-violet-900" />}
                  {settings.characterImageUrl && <img src={settings.characterImageUrl} alt="Xem trước nhân vật" className="aspect-video w-full rounded-2xl border border-pink-100 object-cover dark:border-violet-900" />}
                </div>
              </div>
              <div className="md:col-span-2">
                <h3 className="mb-3 text-sm font-extrabold">Thông tin nhận chuyển khoản</h3>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <Field label="Mã ngân hàng"><input value={settings.bank.bankId} onChange={(event) => updateSettings({ bank: { ...settings.bank, bankId: event.target.value } })} className={inputClass} /></Field>
                  <Field label="Tên ngân hàng"><input value={settings.bank.bankName} onChange={(event) => updateSettings({ bank: { ...settings.bank, bankName: event.target.value } })} className={inputClass} /></Field>
                  <Field label="Số tài khoản"><input value={settings.bank.accountNumber} onChange={(event) => updateSettings({ bank: { ...settings.bank, accountNumber: event.target.value } })} className={inputClass} /></Field>
                  <Field label="Tên chủ tài khoản"><input value={settings.bank.accountName} onChange={(event) => updateSettings({ bank: { ...settings.bank, accountName: event.target.value } })} className={inputClass} /></Field>
                  <Field label="Nội dung chuyển khoản"><input value={settings.bank.transferPrefix} onChange={(event) => updateSettings({ bank: { ...settings.bank, transferPrefix: event.target.value } })} className={inputClass} /></Field>
                </div>
              </div>
            </div>
          )}

          {tab === "content" && (
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <JsonEditor title="FAQ" value={settings.faqs ?? []} onApply={(value) => updateJsonField("faqs", value)} />
                <JsonEditor title="Đánh giá khách hàng" value={settings.feedback ?? []} onApply={(value) => updateJsonField("feedback", value)} />
                <section className="space-y-3 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-700">
                  <div className="flex items-center justify-between gap-2"><h3 className="text-sm font-extrabold">Bảng xếp hạng</h3><button type="button" onClick={addLeaderboardEntry} className="kawaii-button-secondary px-3 py-2 text-[10px]"><Plus className="mr-1 inline h-3 w-3" />Thêm</button></div>
                  {(settings.leaderboard ?? []).map((entry, index) => <div key={`${entry.name}-${index}`} className="grid gap-2 rounded-xl bg-zinc-50 p-3 dark:bg-white/5 sm:grid-cols-2">
                    <input aria-label="Tên thành viên" value={entry.name} onChange={(event) => updateLeaderboardEntry(index, { name: event.target.value })} className={inputClass} />
                    <input aria-label="Danh hiệu thành viên" value={entry.title} onChange={(event) => updateLeaderboardEntry(index, { title: event.target.value })} className={inputClass} />
                    <input aria-label="Chi tiêu thành viên" type="number" min={0} value={entry.spend} onChange={(event) => updateLeaderboardEntry(index, { spend: Math.max(0, Number(event.target.value) || 0) })} className={inputClass} />
                    <div className="flex gap-2"><input aria-label="Avatar thành viên" value={entry.avatar} onChange={(event) => updateLeaderboardEntry(index, { avatar: event.target.value })} className={inputClass} /><button type="button" aria-label={`Xóa ${entry.name} khỏi bảng xếp hạng`} onClick={() => updateSettings({ leaderboard: settings.leaderboard.filter((_, entryIndex) => entryIndex !== index) })} className="rounded-xl border border-rose-200 px-3 text-rose-600"><Trash2 className="h-4 w-4" /></button></div>
                  </div>)}
                </section>
              </div>
              <form onSubmit={addFeedback} className="grid gap-3 rounded-2xl border border-pink-100 bg-pink-50/40 p-4 dark:border-violet-900/50 dark:bg-white/5 md:grid-cols-2">
                <div className="md:col-span-2"><h3 className="text-sm font-extrabold">Thêm Feedback 5 sao</h3><p className="mt-1 text-[10px] text-zinc-500">Ảnh bill/kết quả lưu trên thiết bị hiện tại; chỉ đăng ảnh đã được khách đồng ý.</p></div>
                <input required value={feedbackName} onChange={(event) => setFeedbackName(event.target.value)} placeholder="Tên khách" className={inputClass} />
                <input required value={feedbackService} onChange={(event) => setFeedbackService(event.target.value)} placeholder="Dịch vụ đã sử dụng" className={inputClass} />
                <select value={feedbackCategory} onChange={(event) => setFeedbackCategory(event.target.value as CustomerFeedback["category"])} className={inputClass}>
                  <option value="tarot">Tarot & Bài Tây</option><option value="design">Des đồ</option><option value="rank">Cày thuê & SSM</option><option value="digital">Discord & Clone</option>
                </select>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-pink-300 px-3 py-2 text-xs font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200">
                  <ImagePlus className="h-4 w-4" /> {feedbackImage ? "Đã chọn ảnh bill/kết quả" : "Tải ảnh bill / kết quả"}
                  <input type="file" accept="image/*" className="sr-only" onChange={handleFeedbackImage} />
                </label>
                {feedbackImage && <img src={feedbackImage} alt="Xem trước ảnh Feedback" className="max-h-44 rounded-xl object-contain md:col-span-2" />}
                <textarea required rows={3} value={feedbackQuote} onChange={(event) => setFeedbackQuote(event.target.value)} placeholder="Nội dung nhận xét" className={`${inputClass} md:col-span-2`} />
                <button className="rounded-xl bg-pink-600 px-4 py-2.5 text-xs font-bold text-white dark:bg-violet-600 md:col-span-2">Thêm Feedback</button>
              </form>
            </div>
          )}

          {tab === "products" && (
            <div className="space-y-4">
              <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-pink-200 bg-pink-50/60 p-4 dark:border-violet-900/50 dark:bg-violet-950/20">
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-extrabold">Discord Collectibles Catalog</h3>
                  <p className="mt-1 text-[10px] leading-4 text-zinc-500">
                    Đồng bộ Avatar Decorations, Profile Effects và Nameplates; sản phẩm tự thêm được giữ nguyên.
                  </p>
                  {discordCatalogSyncMessage && (
                    <p role="status" className="mt-2 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                      {discordCatalogSyncMessage}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void onSyncDiscordCatalog()}
                  disabled={discordCatalogSyncing}
                  className="kawaii-button-primary inline-flex items-center gap-2 px-4 py-2.5 text-[10px] disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${discordCatalogSyncing ? "animate-spin" : ""}`} />
                  {discordCatalogSyncing ? "Đang đồng bộ..." : "🔄 Đồng bộ toàn bộ Discord Shop"}
                </button>
              </section>
              <div className="grid gap-3 rounded-2xl border border-dashed border-pink-300 p-4 dark:border-violet-800 sm:grid-cols-[1fr_180px_180px_auto]">
                <input value={newProductName} onChange={(event) => setNewProductName(event.target.value)} placeholder="Tên sản phẩm mới" className={inputClass} />
                <input type="number" min="0" value={newProductPrice} onChange={(event) => setNewProductPrice(Number(event.target.value))} className={inputClass} />
                <select aria-label="Danh mục sản phẩm mới" value={newProductCategory} onChange={(event) => setNewProductCategory(event.target.value as CatalogCategory)} className={inputClass}>
                  <option value="discord">Discord Decor</option><option value="nitro">Discord Nitro</option><option value="premium">Tài khoản Premium</option><option value="accounts">Clone & Gmail</option><option value="buff">Buff MXH</option><option value="events">Cày SSM & Sự kiện</option><option value="booking">Dịch vụ đặt lịch</option>
                </select>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-pink-200 px-3 py-2 text-xs font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200"><ImagePlus className="h-4 w-4" /> Ảnh<input type="file" accept="image/*" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) { const reader = new FileReader(); reader.onload = () => { if (typeof reader.result === "string") setProductCrop({ source: reader.result, id: "__new__" }); }; reader.readAsDataURL(file); } event.target.value = ""; }} /></label>
                <button onClick={addProduct} className="kawaii-button-primary inline-flex items-center justify-center gap-2 px-4 py-2 text-xs"><Plus className="h-4 w-4" /> Thêm</button>
              </div>
              <div className="space-y-3">
                {(settings.products ?? []).map((product) => (
                  <div key={product.id} className="grid gap-3 rounded-2xl border border-zinc-200 p-3 dark:border-zinc-700 lg:grid-cols-[1fr_130px_100px_160px_auto]">
                    <div className="space-y-2">
                      <input value={product.name} onChange={(event) => updateProduct(product.id, { name: event.target.value })} className={inputClass} />
                      <input value={product.imageUrl ?? ""} onChange={(event) => updateProduct(product.id, { imageUrl: event.target.value })} placeholder="URL ảnh/GIF" className={inputClass} />
                    </div>
                    <Field label="Giá"><input type="number" min="0" value={product.price} onChange={(event) => updateProduct(product.id, { price: Number(event.target.value) })} className={inputClass} /></Field>
                    <Field label="Tồn kho"><input type="number" min="0" value={product.stock} onChange={(event) => updateProduct(product.id, { stock: Number(event.target.value) })} className={inputClass} /></Field>
                    <Field label="Danh mục">
                      <select value={product.category} onChange={(event) => updateProduct(product.id, { category: event.target.value as CatalogCategory })} className={inputClass}>
                        <option value="discord">Discord decor</option><option value="nitro">Discord Nitro</option><option value="premium">Premium</option><option value="accounts">Clone & Gmail</option><option value="buff">Buff MXH</option><option value="events">SSM & sự kiện</option><option value="booking">Dịch vụ đặt lịch</option>
                      </select>
                    </Field>
                    <div className="flex items-end gap-2">
                      <label className="flex cursor-pointer items-center gap-1 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold dark:border-zinc-700">
                        <ImagePlus className="h-4 w-4" /> Ảnh
                        <input type="file" accept="image/*" className="sr-only" onChange={(event) => handleProductImage(event, product.id)} />
                      </label>
                      <button onClick={() => updateSettings({ products: (settings.products ?? []).filter((item) => item.id !== product.id) })} aria-label={`Xóa ${product.name}`} className="rounded-xl border border-rose-200 p-2 text-rose-600 dark:border-rose-900"><Trash2 className="h-4 w-4" /></button>
                    </div>
                    <details className="rounded-xl border border-dashed border-pink-200 p-3 dark:border-violet-900 lg:col-span-5">
                      <summary className="cursor-pointer text-xs font-bold">Mô tả chi tiết, lưu ý, FAQ & bảng giá phụ</summary>
                      <div className="mt-3 grid gap-3 md:grid-cols-2">
                        <Field label="Mô tả ngắn"><textarea rows={3} value={product.description} onChange={(event) => updateProduct(product.id, { description: event.target.value })} className={inputClass} /></Field>
                        <Field label="Thẻ phân loại"><input value={product.tag} onChange={(event) => updateProduct(product.id, { tag: event.target.value })} className={inputClass} /></Field>
                        <Field label="Emoji"><input value={product.emoji} onChange={(event) => updateProduct(product.id, { emoji: event.target.value })} className={inputClass} /></Field>
                        <Field label="Giá gốc"><input type="number" min={0} value={product.originalPrice} onChange={(event) => updateProduct(product.id, { originalPrice: Math.max(0, Number(event.target.value) || 0) })} className={inputClass} /></Field>
                        <Field label="Bảo hành"><input value={product.warranty} onChange={(event) => updateProduct(product.id, { warranty: event.target.value })} className={inputClass} /></Field>
                        <Field label="Giới thiệu tổng quan"><textarea rows={4} value={product.overview ?? ""} onChange={(event) => updateProduct(product.id, { overview: event.target.value })} className={inputClass} /></Field>
                        <Field label="Mô tả chi tiết"><textarea rows={4} value={product.longDescription ?? ""} onChange={(event) => updateProduct(product.id, { longDescription: event.target.value })} className={inputClass} /></Field>
                        <Field label="Lưu ý khi sử dụng"><textarea rows={4} value={product.usageNotes ?? ""} onChange={(event) => updateProduct(product.id, { usageNotes: event.target.value })} className={inputClass} /></Field>
                        <Field label="Ngày cập nhật"><input type="date" value={product.updatedAt ?? ""} onChange={(event) => updateProduct(product.id, { updatedAt: event.target.value })} className={inputClass} /></Field>
                        <div className="md:col-span-2"><JsonEditor title={`FAQ · ${product.name}`} value={product.faqs ?? []} onApply={(raw) => applyProductJson(product.id, "faqs", raw)} /></div>
                        {product.category !== "discord" && <div className="md:col-span-2"><JsonEditor title={`Gói phụ · ${product.name}`} value={product.variants ?? []} onApply={(raw) => applyProductJson(product.id, "variants", raw)} /></div>}
                        {product.category === "discord" && <div className="md:col-span-2"><JsonEditor title={`Giá Decor · ${product.name}`} value={product.decorOptions ?? []} onApply={(raw) => applyProductJson(product.id, "decorOptions", raw)} /></div>}
                      </div>
                    </details>
                    {product.category === "accounts" && (
                      <Field label="Kho giao tự động · chỉ nhập dữ liệu giả trong prototype">
                        <textarea
                          rows={3}
                          value={(product.autoDeliveryData ?? []).join("\n")}
                          onChange={(event) => {
                            const entries = event.target.value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
                            updateProduct(product.id, { autoDeliveryData: entries, stock: entries.length });
                          }}
                          placeholder="demo-user|DEMO-NOT-A-PASSWORD|DEMO-2FA"
                          className={`${inputClass} font-mono`}
                        />
                      </Field>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "profiles" && (
            <div className="space-y-4">
              <button type="button" onClick={addTalent} className="kawaii-button-primary inline-flex items-center gap-2 px-4 py-2.5 text-xs"><Plus className="h-4 w-4" />Thêm hồ sơ nhân viên / Booster</button>
              <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[10px] leading-5 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200">Ảnh, hồ sơ và bảng giá chỉ lưu cục bộ trong trình duyệt. Dùng dữ liệu mẫu; không nhập thông tin riêng tư của khách vào phần mô tả.</p>
              {(settings.talents ?? []).map((talent) => (
                <details key={talent.id} className="rounded-2xl border border-zinc-200 p-4 dark:border-zinc-700">
                  <summary className="cursor-pointer text-sm font-extrabold">{talent.name} · {talent.type}</summary>
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    <Field label="Tên hiển thị"><input value={talent.name} onChange={(event) => updateTalent(talent.id, { name: event.target.value })} className={inputClass} /></Field>
                    <Field label="Emoji dự phòng"><input value={talent.avatarEmoji} onChange={(event) => updateTalent(talent.id, { avatarEmoji: event.target.value })} className={inputClass} /></Field>
                    <Field label="Staff accessKey"><input value={talent.accessKey ?? ""} onChange={(event) => updateTalent(talent.id, { accessKey: event.target.value.trim() })} placeholder="Ví dụ: STAFF-LUNA" className={inputClass} autoComplete="off" /></Field>
                    <fieldset className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-700">
                      <legend className="px-1 text-[10px] font-bold">assignedSections · quyền trên hồ sơ cá nhân</legend>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          ["profile", "Thông tin & trạng thái"],
                          ["packages", "Bảng giá"],
                          ["portfolio", "Portfolio"],
                          ["tip", "Ngân hàng nhận Tip"],
                        ].map(([section, label]) => (
                          <label key={section} className="flex items-center gap-2 text-[10px]">
                            <input
                              type="checkbox"
                              checked={(talent.assignedSections ?? []).includes(section)}
                              onChange={(event) => {
                                const sections = talent.assignedSections ?? [];
                                updateTalent(talent.id, {
                                  assignedSections: event.target.checked
                                    ? [...new Set([...sections, section])]
                                    : sections.filter((item) => item !== section),
                                });
                              }}
                              className="accent-pink-600"
                            />
                            {label}
                          </label>
                        ))}
                      </div>
                      <p className="mt-2 text-[9px] text-zinc-500">Không cấp quyền chỉnh sửa các khu vực sản phẩm, bài đăng hoặc cài đặt shop.</p>
                    </fieldset>
                    <Field label="Avatar hồ sơ"><label className="mt-1 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-pink-200 px-3 py-2 text-[10px] font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200">📤 Tải ảnh từ thiết bị<input type="file" accept="image/*" className="sr-only" onChange={(event) => updateTalentImage(event, talent.id, "avatarUrl")} /></label>{talent.avatarUrl && <img src={talent.avatarUrl} alt="Xem trước Avatar" className="mt-2 h-14 w-14 rounded-full object-cover" />}</Field>
                    <Field label="Banner hồ sơ"><label className="mt-1 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-pink-200 px-3 py-2 text-[10px] font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200">📤 Tải ảnh từ thiết bị<input type="file" accept="image/*" className="sr-only" onChange={(event) => updateTalentImage(event, talent.id, "bannerUrl")} /></label>{talent.bannerUrl && <img src={talent.bannerUrl} alt="Xem trước Banner" className="mt-2 h-14 w-full rounded-xl object-cover" />}</Field>
                    <Field label="About me"><textarea rows={4} value={talent.about ?? talent.bio} onChange={(event) => updateTalent(talent.id, { about: event.target.value, bio: event.target.value })} className={inputClass} /></Field>
                    <Field label="Mô tả ngắn"><textarea rows={4} value={talent.bio} onChange={(event) => updateTalent(talent.id, { bio: event.target.value })} className={inputClass} /></Field>
                    <Field label="Huy hiệu chuyên môn · mỗi dòng một mục"><textarea rows={3} value={(talent.badges ?? []).join("\n")} onChange={(event) => updateTalent(talent.id, { badges: event.target.value.split(/\r?\n/).map((value) => value.trim()).filter(Boolean) })} className={inputClass} /></Field>
                    <Field label="Thành tích / liên kết · mỗi dòng một mục"><textarea rows={3} value={(talent.achievements ?? []).join("\n")} onChange={(event) => updateTalent(talent.id, { achievements: event.target.value.split(/\r?\n/).map((value) => value.trim()).filter(Boolean) })} className={inputClass} /></Field>
                    <Field label="Portfolio URL · mỗi dòng một ảnh"><textarea rows={4} value={(talent.portfolioImages ?? []).join("\n")} onChange={(event) => updateTalent(talent.id, { portfolioImages: event.target.value.split(/\r?\n/).map((value) => value.trim()).filter(Boolean) })} className={inputClass} /></Field>
                    <Field label="Tải ảnh portfolio"><input type="file" accept="image/*" onChange={(event) => handleTalentPortfolioImage(event, talent.id)} className="block w-full text-[10px]" /><span className="mt-1 block text-[9px] text-zinc-500">Tối đa 700 KB mỗi ảnh để phù hợp localStorage.</span></Field>
                    <Field label="Nhãn portfolio dạng chữ · mỗi dòng một mục"><textarea rows={4} value={(talent.portfolio ?? []).join("\n")} onChange={(event) => updateTalent(talent.id, { portfolio: event.target.value.split(/\r?\n/).map((value) => value.trim()).filter(Boolean) })} className={inputClass} /></Field>
                    <Field label="Liên kết · mỗi dòng nhãn|URL"><textarea rows={3} value={(talent.socialLinks ?? []).map((link) => `${link.label}|${link.url}`).join("\n")} onChange={(event) => updateTalent(talent.id, { socialLinks: event.target.value.split(/\r?\n/).map((line) => line.split("|")).filter((parts) => parts.length >= 2).map(([label, ...urlParts]) => ({ label: label.trim(), url: urlParts.join("|").trim() })).filter((link) => link.label && /^https?:\/\//i.test(link.url)) })} className={inputClass} /></Field>
                    <div className="md:col-span-2"><JsonEditor title={`Bảng giá · ${talent.name}`} value={talent.packages ?? []} onApply={(raw) => applyTalentPackages(talent.id, raw)} /></div>
                    <button type="button" onClick={() => updateSettings({ talents: settings.talents.filter((item) => item.id !== talent.id) })} className="inline-flex items-center justify-center gap-2 rounded-full border border-rose-200 px-4 py-2 text-xs font-bold text-rose-600 md:col-span-2"><Trash2 className="h-4 w-4" />Xóa hồ sơ</button>
                  </div>
                </details>
              ))}
              {(settings.talents ?? []).length === 0 && <p className="text-xs text-zinc-500">Chưa có hồ sơ nhân viên.</p>}
            </div>
          )}

          {tab === "import" && (
            <div className="grid gap-5 md:grid-cols-[0.8fr_1.2fr]">
              <div className="space-y-4">
                <div className="rounded-2xl border border-amber-300/70 bg-amber-50 p-4 text-xs leading-5 text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/25 dark:text-amber-200">
                  <p className="font-extrabold">Nhập dữ liệu do bạn cung cấp</p>
                  <p className="mt-1">Dán hoặc tải JSON sản phẩm mà bạn được phép sử dụng. Không tự động thu thập nội dung từ Discord.</p>
                </div>
                <Field label={`Tỷ giá quy đổi · 1 USD = ${exchangeRate.toLocaleString("vi-VN")}đ`}>
                  <input type="number" min="1" value={exchangeRate} onChange={(event) => setExchangeRate(Number(event.target.value))} className={inputClass} />
                </Field>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-pink-400 px-4 py-3 text-xs font-bold text-pink-700 dark:border-violet-700 dark:text-violet-200">
                  <FileJson className="h-4 w-4" /> Chọn tệp .json
                  <input type="file" accept=".json,application/json" className="sr-only" onChange={handleJsonFile} />
                </label>
                <p className="text-[10px] leading-4 text-zinc-500">
                  Định dạng: <code>[{`{"name":"Gói","priceUSD":2.5,"imageUrl":"https://..."}`}]</code>
                </p>
              </div>
              <div className="space-y-3">
                <textarea
                  rows={13}
                  value={jsonInput}
                  onChange={(event) => setJsonInput(event.target.value)}
                  placeholder={'[\n  {"name":"Gói Decor A","priceUSD":2.5,"imageUrl":"https://..."}\n]'}
                  className={`${inputClass} font-mono text-[11px]`}
                />
                <button onClick={() => importJson()} disabled={!jsonInput.trim() || exchangeRate <= 0} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-pink-600 px-4 py-3 text-xs font-bold text-white disabled:opacity-50 dark:bg-violet-600">
                  <Upload className="h-4 w-4" /> Nhập sản phẩm vào kho
                </button>
              </div>
            </div>
          )}

          {tab === "operations" && (
            <div className="space-y-5">
              <section className="grid gap-3 sm:grid-cols-3">
                {[
                  ["Đơn hàng demo", (orders ?? []).length.toLocaleString("vi-VN")],
                  ["Tổng chi tiêu mẫu", formatCurrency(totalSpend)],
                  ["Yêu cầu ký gửi", (settings.marketplace ?? []).length.toLocaleString("vi-VN")],
                ].map(([label, value]) => (
                  <article key={label} className="rounded-2xl border border-pink-100 bg-pink-50/60 p-4 dark:border-violet-900/50 dark:bg-white/5">
                    <p className="text-[10px] text-zinc-500">{label}</p><p className="mt-1 text-lg font-black">{value}</p>
                  </article>
                ))}
              </section>
              <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[10px] leading-5 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200">
                Analytics và thao tác trong Admin Studio chỉ dựa trên localStorage của trình duyệt này; không phải dữ liệu máy chủ hay sổ sách thanh toán.
              </p>
              <section className="space-y-3 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-700">
                <h3 className="text-sm font-extrabold">Cập nhật trạng thái đơn demo</h3>
                {(orders ?? []).length === 0 ? <p className="text-xs text-zinc-500">Chưa có đơn hàng.</p> : (orders ?? []).map((order) => (
                  <article key={order.id} className="space-y-3 rounded-xl bg-zinc-50 p-3 dark:bg-white/5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="min-w-0 flex-1 text-[10px]"><strong>{order.id} · {formatCurrency(order.total)}</strong><span className="block text-zinc-500">{order.items.join(", ")}</span></p>
                      <select aria-label={`Trạng thái đơn ${order.id}`} value={order.status} onChange={(event) => onOrderStatus?.(order.id, event.target.value as StoreOrder["status"])} className={`${inputClass} sm:max-w-44`}>
                        <option value="Chờ duyệt">Chờ duyệt</option><option value="Đang xử lý">Đang xử lý</option><option value="Hoàn thành">Hoàn thành</option>
                      </select>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {([
                        ["gmail", "Gmail / tài khoản"],
                        ["password", "Mật khẩu"],
                        ["twoFactorKey", "2FA"],
                        ["activationKey", "Key kích hoạt"],
                      ] as const).map(([field, label]) => (
                        <label key={field} className="text-[9px] font-bold">
                          {label}
                          <input
                            type={field === "password" || field === "activationKey" ? "password" : "text"}
                            maxLength={200}
                            autoComplete="off"
                            value={order.deliveryCredentials?.[field] ?? ""}
                            onChange={(event) => onOrderCredentialsChange?.(order.id, {
                              ...order.deliveryCredentials,
                              [field]: event.target.value,
                            })}
                            placeholder={`Nhập ${label.toLowerCase()}`}
                            className={`${inputClass} mt-1`}
                          />
                        </label>
                      ))}
                    </div>
                  </article>
                ))}
                <p className="text-[9px] text-zinc-500">Chỉ đánh dấu hoàn thành sau khi đối soát xong. Không cập nhật dịch vụ hoặc thanh toán thật.</p>
                <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-[9px] leading-4 text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/20 dark:text-rose-200">Không nhập thông tin tài khoản thật trong bản demo: các trường này cùng đơn hàng đang lưu trong localStorage của trình duyệt.</p>
              </section>
              <section className="rounded-2xl border border-zinc-200 p-4 dark:border-zinc-700">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><h3 className="text-sm font-extrabold">Tuyển dụng</h3><p className="text-[10px] text-zinc-500">Ẩn hoặc hiện form ứng tuyển trên trang.</p></div>
                  <button onClick={() => updateSettings({ hiringOpen: !settings.hiringOpen })} className={`rounded-full px-4 py-2 text-xs font-bold ${settings.hiringOpen ? "bg-emerald-100 text-emerald-800" : "bg-zinc-200 text-zinc-700 dark:bg-white/10 dark:text-zinc-300"}`}>{settings.hiringOpen ? "ĐANG MỞ" : "ĐANG KHÓA"}</button>
                </div>
              </section>
              <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 dark:border-amber-900/50 dark:bg-amber-950/10">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><h3 className="text-sm font-extrabold">Chế độ bảo trì</h3><p className="text-[10px] text-zinc-500">Khi bật, khách chỉ thấy trang bảo trì cho đến khi Chủ Shop mở khóa.</p></div>
                  <button type="button" aria-pressed={settings.maintenanceMode} onClick={() => updateSettings({ maintenanceMode: !settings.maintenanceMode })} className={`rounded-full px-4 py-2 text-xs font-bold ${settings.maintenanceMode ? "bg-amber-600 text-white" : "bg-zinc-200 text-zinc-700 dark:bg-white/10 dark:text-zinc-300"}`}>{settings.maintenanceMode ? "ĐANG BẬT" : "ĐANG TẮT"}</button>
                </div>
                <Field label="Nội dung hiển thị khi bảo trì">
                  <textarea value={settings.maintenanceMessage ?? ""} onChange={(event) => updateSettings({ maintenanceMessage: event.target.value })} rows={2} className={inputClass} placeholder="Shop đang được nâng cấp..." />
                </Field>
              </section>
              <section className="space-y-3 rounded-2xl border border-pink-200 bg-pink-50/50 p-4 dark:border-violet-900/60 dark:bg-violet-950/10">
                <div><h3 className="text-sm font-extrabold">PWA · Icon & nền khởi động</h3><p className="mt-1 text-[10px] text-zinc-500">Lưu trên máy chủ để manifest và Home Screen dùng cùng cấu hình mới nhất.</p></div>
                <Field label="Icon App · tải ảnh và cắt 1:1">
                  <label className="mt-1 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-pink-200 px-3 py-2 text-[10px] font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200">📤 Tải ảnh từ thiết bị<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => handleDataImage(event, "pwaIconUrl")} /></label>
                  {settings.pwaIconUrl && <img src={settings.pwaIconUrl} alt="Xem trước Icon App" className="mt-2 h-16 w-16 rounded-2xl object-cover" />}
                </Field>
                <Field label="Nền splash iOS (màu HEX)"><input value={settings.pwaSplashColor ?? "#FFF6F9"} onChange={(event) => updateSettings({ pwaSplashColor: event.target.value })} className={inputClass} /></Field>
                <Field label="Ảnh nền Splash iPhone · cắt dọc 9:16">
                  <label className="mt-1 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-pink-200 px-3 py-2 text-[10px] font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200">📤 Tải ảnh từ thiết bị<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => handleDataImage(event, "pwaSplashBackgroundUrl")} /></label>
                  {settings.pwaSplashBackgroundUrl && <img src={settings.pwaSplashBackgroundUrl} alt="Xem trước Splash" className="mt-2 h-28 w-16 rounded-xl object-cover" />}
                </Field>
              </section>
              <section className="space-y-3 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-700">
                <div className="flex items-center justify-between gap-2"><h3 className="text-sm font-extrabold">Nhân viên & tài khoản nhận tip</h3><button type="button" onClick={addStaffMember} className="kawaii-button-secondary px-3 py-2 text-[10px]"><Plus className="mr-1 inline h-3 w-3" />Thêm nhân viên</button></div>
                <p className="text-[10px] text-amber-700 dark:text-amber-300">Thông tin tài khoản chỉ lưu trên thiết bị hiện tại. Không dùng cấu hình này cho hệ thống thật.</p>
                {(settings.staff ?? []).map((member) => (
                  <div key={member.id} className="grid gap-2 rounded-xl bg-zinc-50 p-3 dark:bg-white/5 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
                    <input aria-label="Tên nhân viên" value={member.name} onChange={(event) => updateStaff(member.id, { name: event.target.value })} className={inputClass} />
                    <input aria-label="Mã ngân hàng tip" value={member.bankId ?? ""} onChange={(event) => updateStaff(member.id, { bankId: event.target.value })} placeholder="Mã ngân hàng" className={inputClass} />
                    <input aria-label="Số tài khoản tip" value={member.accountNo ?? ""} onChange={(event) => updateStaff(member.id, { accountNo: event.target.value })} placeholder="Số tài khoản" className={inputClass} />
                    <input aria-label="Tên chủ tài khoản tip" value={member.accountName ?? ""} onChange={(event) => updateStaff(member.id, { accountName: event.target.value })} placeholder="Tên chủ tài khoản" className={inputClass} />
                    <button type="button" aria-label={`Xóa nhân viên ${member.name}`} onClick={() => updateSettings({ staff: settings.staff.filter((item) => item.id !== member.id) })} className="rounded-xl border border-rose-200 px-3 text-rose-600"><Trash2 className="h-4 w-4" /></button>
                  </div>
                ))}
              </section>
              <section className="space-y-3 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-700">
                <h3 className="text-sm font-extrabold">Chiết khấu & nhận thẻ cào</h3>
                <p className="text-[10px] leading-4 text-amber-700 dark:text-amber-300">Thiết lập chỉ hiển thị trong prototype. Không kết nối nhà mạng, không xác minh hoặc xử lý mã thẻ thật.</p>
                {(Object.keys(DEFAULT_CARD_TOPUP_DISCOUNTS) as CardTelco[]).map((telco) => {
                  const setting = settings.cardTopupDiscounts[telco] ?? DEFAULT_CARD_TOPUP_DISCOUNTS[telco];
                  return <div key={telco} className="grid items-center gap-2 rounded-xl bg-zinc-50 p-3 dark:bg-white/5 sm:grid-cols-[1fr_130px_auto]">
                    <strong className="text-xs">{telco}</strong>
                    <label className="text-[9px] font-bold">Chiết khấu %<input type="number" min={0} max={90} value={setting.discountPercent} onChange={(event) => updateSettings({ cardTopupDiscounts: { ...settings.cardTopupDiscounts, [telco]: { ...setting, discountPercent: Math.min(90, Math.max(0, Number(event.target.value) || 0)) } } })} className={`${inputClass} mt-1`} /></label>
                    <button onClick={() => updateSettings({ cardTopupDiscounts: { ...settings.cardTopupDiscounts, [telco]: { ...setting, enabled: !setting.enabled } } })} className={`rounded-full px-3 py-2 text-[10px] font-bold ${setting.enabled ? "bg-emerald-100 text-emerald-800" : "bg-zinc-200 text-zinc-600 dark:bg-white/10 dark:text-zinc-300"}`}>{setting.enabled ? "ĐANG NHẬN" : "TẠM NGƯNG"}</button>
                  </div>;
                })}
              </section>
              <section className="space-y-3 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-700">
                <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="text-sm font-extrabold">Nạp Game · danh mục & gói nạp</h3><p className="mt-1 text-[10px] text-zinc-500">Chỉnh tên game, CTV, giá gốc/CK và lượng coin; dữ liệu lưu ngay trên thiết bị.</p></div><button type="button" onClick={addGameTopupGame} className="kawaii-button-primary inline-flex items-center gap-2 px-4 py-2 text-[10px]"><Plus className="h-3.5 w-3.5" /> Thêm game</button></div>
                {settings.gameTopupGames.map((game) => {
                  const setting = settings.gameTopupSettings[game.id] ?? {
                    enabled: true,
                    discountPercent: 5,
                    affiliateUrl: "",
                  };
                  const updateGameTopup = (patch: Partial<GameTopupSetting>) => updateSettings({
                    gameTopupSettings: {
                      ...settings.gameTopupSettings,
                      [game.id]: { ...setting, ...patch },
                    },
                  });
                  return <details key={game.id} className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-700">
                    <summary className="cursor-pointer text-xs font-extrabold">{game.emoji} {game.name} · {game.packages.length} gói</summary>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      <Field label="Tên game"><input value={game.name} onChange={(event) => updateGameTopupGame(game.id, { name: event.target.value })} className={inputClass} /></Field>
                      <div className="grid grid-cols-[70px_1fr] gap-2"><Field label="Emoji"><input value={game.emoji} onChange={(event) => updateGameTopupGame(game.id, { emoji: event.target.value })} className={inputClass} /></Field><Field label="Tên coin"><input value={game.currencyName} onChange={(event) => updateGameTopupGame(game.id, { currencyName: event.target.value })} className={inputClass} /></Field></div>
                      <Field label="Link affiliate https://"><input type="url" value={setting.affiliateUrl} onChange={(event) => updateGameTopup({ affiliateUrl: event.target.value })} placeholder="https://..." className={inputClass} /></Field>
                      <Field label="Chiết khấu VietQR %"><input type="number" min={0} max={90} value={setting.discountPercent} onChange={(event) => updateGameTopup({ discountPercent: Math.min(90, Math.max(0, Number(event.target.value) || 0)) })} className={inputClass} /></Field>
                      <div className="flex flex-wrap items-center gap-2 sm:col-span-2"><button type="button" onClick={() => updateGameTopup({ enabled: !setting.enabled })} className={`rounded-full px-3 py-2 text-[10px] font-bold ${setting.enabled ? "bg-emerald-100 text-emerald-800" : "bg-zinc-200 text-zinc-600 dark:bg-white/10 dark:text-zinc-300"}`}>{setting.enabled ? "ĐANG MỞ" : "TẠM NGƯNG"}</button><button type="button" onClick={() => addGamePackage(game.id)} className="kawaii-button-secondary px-3 py-2 text-[10px]">+ Thêm gói coin</button><button type="button" onClick={() => removeGameTopupGame(game.id)} className="ml-auto rounded-full border border-rose-200 px-3 py-2 text-[10px] font-bold text-rose-600">Xóa game</button></div>
                    </div>
                    <div className="mt-3 space-y-2">
                      {game.packages.map((item) => <div key={item.id} className="grid gap-2 rounded-xl bg-zinc-50 p-3 dark:bg-white/5 sm:grid-cols-[1fr_100px_125px_125px_auto]">
                        <Field label="Tên gói / coin"><input value={item.name} onChange={(event) => updateGamePackage(game.id, item.id, { name: event.target.value })} className={inputClass} /></Field>
                        <Field label="Coin"><input type="number" min={0} value={item.coinAmount} onChange={(event) => updateGamePackage(game.id, item.id, { coinAmount: Math.max(0, Number(event.target.value) || 0) })} className={inputClass} /></Field>
                        <Field label="Giá gốc"><input type="number" min={0} value={item.originalPrice} onChange={(event) => updateGamePackage(game.id, item.id, { originalPrice: Math.max(0, Number(event.target.value) || 0) })} className={inputClass} /></Field>
                        <Field label="Giá CK"><input type="number" min={0} value={item.bankPrice} onChange={(event) => updateGamePackage(game.id, item.id, { bankPrice: Math.max(0, Number(event.target.value) || 0) })} className={inputClass} /></Field>
                        <button type="button" aria-label={`Xóa gói ${item.name}`} onClick={() => updateGameTopupGame(game.id, { packages: game.packages.filter((entry) => entry.id !== item.id) })} className="self-end rounded-xl border border-rose-200 p-2 text-rose-600"><Trash2 className="h-4 w-4" /></button>
                      </div>)}
                      {game.packages.length === 0 && <p className="text-[10px] text-zinc-500">Game chưa có gói nạp.</p>}
                    </div>
                  </details>;
                })}
              </section>
              <section className="space-y-3 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-700">
                <div className="flex items-center justify-between gap-2"><div><h3 className="text-sm font-extrabold">Mã thẻ game & điện thoại</h3><p className="mt-1 text-[10px] text-zinc-500">Quản lý thương hiệu, mệnh giá và % giảm trong prototype.</p></div><button type="button" onClick={addGameCardProduct} className="kawaii-button-primary px-4 py-2 text-[10px]"><Plus className="mr-1 inline h-3.5 w-3.5" />Thêm loại thẻ</button></div>
                {settings.gameCardProducts.map((product) => <details key={product.id} className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-700">
                  <summary className="cursor-pointer text-xs font-extrabold">{product.emoji} {product.name} · {product.packages.length} mệnh giá</summary>
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    <Field label="Tên loại thẻ"><input value={product.name} onChange={(event) => updateGameCardProduct(product.id, { name: event.target.value })} className={inputClass} /></Field>
                    <Field label="Emoji"><input value={product.emoji} onChange={(event) => updateGameCardProduct(product.id, { emoji: event.target.value })} className={inputClass} /></Field>
                    <Field label="Danh mục"><select value={product.category} onChange={(event) => updateGameCardProduct(product.id, { category: event.target.value as GameCardProduct["category"] })} className={inputClass}><option value="game">Game</option><option value="phone">Điện thoại</option><option value="app">Ứng dụng</option></select></Field>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={() => addGameCardPackage(product.id)} className="kawaii-button-secondary px-3 py-2 text-[10px]">+ Thêm mệnh giá</button><button type="button" onClick={() => updateSettings({ gameCardProducts: settings.gameCardProducts.filter((item) => item.id !== product.id) })} className="rounded-full border border-rose-200 px-3 py-2 text-[10px] font-bold text-rose-600">Xóa loại thẻ</button></div>
                  <div className="mt-3 space-y-2">{product.packages.map((item) => <div key={item.id} className="grid items-end gap-2 rounded-xl bg-zinc-50 p-3 dark:bg-white/5 sm:grid-cols-[1fr_1fr_auto_auto]">
                    <Field label="Mệnh giá"><input type="number" min={1000} max={10000000} step={1000} value={item.faceValue} onChange={(event) => updateGameCardPackage(product.id, item.id, { faceValue: Math.max(1000, Number(event.target.value) || 1000) })} className={inputClass} /></Field>
                    <Field label="Giảm giá %"><input type="number" min={0} max={90} value={item.discountPercent} onChange={(event) => updateGameCardPackage(product.id, item.id, { discountPercent: Math.min(90, Math.max(0, Number(event.target.value) || 0)) })} className={inputClass} /></Field>
                    <button type="button" onClick={() => updateGameCardPackage(product.id, item.id, { enabled: !item.enabled })} className={`rounded-full px-3 py-2 text-[9px] font-bold ${item.enabled ? "bg-emerald-100 text-emerald-800" : "bg-zinc-200 text-zinc-600"}`}>{item.enabled ? "ĐANG BÁN" : "TẠM ẨN"}</button>
                    <button type="button" aria-label={`Xóa mệnh giá ${item.faceValue}`} onClick={() => updateGameCardProduct(product.id, { packages: product.packages.filter((entry) => entry.id !== item.id) })} className="rounded-xl border border-rose-200 p-2 text-rose-600"><Trash2 className="h-4 w-4" /></button>
                  </div>)}</div>
                </details>)}
              </section>
              <section className="space-y-3 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-700">
                <h3 className="text-sm font-extrabold">Duyệt yêu cầu thẻ demo</h3>
                {safeCardTransactions.length === 0 ? <p className="text-xs text-zinc-500">Chưa có yêu cầu.</p> : safeCardTransactions.map((transaction) => <div key={transaction.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-zinc-50 p-3 dark:bg-white/5">
                  <p className="min-w-0 flex-1 text-[10px]"><strong>{transaction.id} · {transaction.telco} · {formatCurrency(transaction.amount)}</strong><span className="block text-zinc-500">{transaction.gameInfo ? `${transaction.gameInfo} · ` : `Discord ${transaction.discordId} · `}dự kiến {formatCurrency(transaction.realAmount)} · {transaction.status}</span></p>
                  {transaction.status === "Đang xử lý" && <><button onClick={() => onCardTransactionStatus?.(transaction.id, "Đã duyệt")} className="rounded-lg bg-emerald-100 px-3 py-2 text-[10px] font-bold text-emerald-800">Duyệt demo</button><button onClick={() => onCardTransactionStatus?.(transaction.id, "Từ chối")} className="rounded-lg bg-rose-100 px-3 py-2 text-[10px] font-bold text-rose-800">Từ chối</button></>}
                </div>)}
                <p className="text-[9px] text-zinc-500">Duyệt sẽ cộng số dư demo trong localStorage; không xác minh thẻ với nhà mạng. Không thu thập serial/PIN tại website.</p>
              </section>
              <section className="space-y-3 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-700">
                <h3 className="text-sm font-extrabold">Duyệt yêu cầu rút tiền demo</h3>
                <p className="text-[10px] leading-5 text-amber-700 dark:text-amber-300">Danh sách không chứa số tài khoản hoặc tên chủ tài khoản. Xác minh thông tin chi trả qua kênh riêng trước khi chuyển tiền.</p>
                {safeWithdrawalRequests.length === 0 ? <p className="text-xs text-zinc-500">Chưa có yêu cầu rút.</p> : safeWithdrawalRequests.map((request) => <div key={request.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-zinc-50 p-3 dark:bg-white/5">
                  <p className="min-w-0 flex-1 text-[10px]"><strong>{request.id} · {request.amount.toLocaleString("vi-VN")}đ</strong><span className="block text-zinc-500">{request.memberName} · {request.payoutMethod} · {request.status}</span></p>
                  {request.status === "Chờ duyệt" && <><button type="button" onClick={() => onWithdrawalStatus?.(request.id, "Đã chuyển khoản")} className="rounded-full bg-emerald-100 px-3 py-2 text-[10px] font-bold text-emerald-800">Đã chuyển khoản</button><button type="button" onClick={() => onWithdrawalStatus?.(request.id, "Từ chối")} className="rounded-full bg-rose-100 px-3 py-2 text-[10px] font-bold text-rose-800">Từ chối & hoàn số dư</button></>}
                </div>)}
              </section>
              <section className="space-y-3 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-700">
                <h3 className="text-sm font-extrabold">Feedback chờ duyệt</h3>
                {(settings.feedback ?? []).filter((item) => item.approvalStatus === "pending").length === 0 ? <p className="text-xs text-zinc-500">Không có Feedback đang chờ.</p> : (settings.feedback ?? []).filter((item) => item.approvalStatus === "pending").map((item) => <div key={item.id} className="flex flex-wrap items-start gap-3 rounded-xl bg-zinc-50 p-3 dark:bg-white/5">
                  <div className="min-w-0 flex-1"><p className="text-xs font-bold">{item.name} · đơn {item.orderId}</p><p className="mt-1 text-[10px] text-zinc-500">{item.service} · “{item.quote}”</p>{item.imageUrl && <img src={item.imageUrl} alt={`Feedback của ${item.name}`} className="mt-2 max-h-24 rounded-lg object-contain" />}</div>
                  <button onClick={() => item.id && onFeedbackStatus?.(item.id, "approved")} className="rounded-lg bg-emerald-100 px-3 py-2 text-[10px] font-bold text-emerald-800">Duyệt + 2.000 Xu</button><button onClick={() => item.id && onFeedbackStatus?.(item.id, "rejected")} className="rounded-lg bg-rose-100 px-3 py-2 text-[10px] font-bold text-rose-800">Từ chối</button>
                </div>)}
              </section>
              <section className="space-y-3 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-700">
                <h3 className="text-sm font-extrabold">Duyệt chợ CTV · tỷ lệ dự kiến 85/15</h3>
                {(settings.marketplace ?? []).length === 0 ? <p className="text-xs text-zinc-500">Chưa có yêu cầu ký gửi.</p> : (settings.marketplace ?? []).map((listing) => (
                  <div key={listing.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-zinc-50 p-3 dark:bg-white/5">
                    <p className="min-w-0 flex-1 text-xs"><strong>{listing.name}</strong><span className="block text-[10px] text-zinc-500">{listing.seller} · {formatCurrency(listing.price)}</span></p>
                    <select aria-label={`Trạng thái ${listing.name}`} value={listing.status} onChange={(event) => updateListing(listing.id, event.target.value as ShopSettings["marketplace"][number]["status"])} className={inputClass}>
                      <option value="pending">Chờ duyệt</option><option value="approved">Duyệt</option><option value="rejected">Từ chối</option>
                    </select>
                  </div>
                ))}
              </section>
              <section className="space-y-3 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-700">
                <h3 className="text-sm font-extrabold">Danh sách chặn demo</h3>
                <div className="flex gap-2"><input value={blacklistDraft} onChange={(event) => setBlacklistDraft(event.target.value)} placeholder="Tên hoặc ghi chú" className={inputClass} /><button onClick={addBlacklistEntry} className="rounded-xl bg-pink-600 px-4 text-xs font-bold text-white dark:bg-violet-600">Thêm</button></div>
                <ul className="space-y-1">{(settings.blacklist ?? []).map((entry) => <li key={entry} className="flex items-center justify-between rounded-lg bg-zinc-50 px-3 py-2 text-xs dark:bg-white/5"><span>{entry}</span><button onClick={() => updateSettings({ blacklist: (settings.blacklist ?? []).filter((item) => item !== entry) })} className="text-rose-600">Xóa</button></li>)}</ul>
              </section>
              <div className="flex flex-wrap gap-2">
                <button onClick={exportBackup} className="rounded-xl border border-pink-200 px-4 py-2.5 text-xs font-bold dark:border-violet-800">Xuất backup JSON</button>
                <button onClick={exportOrders} className="rounded-xl border border-pink-200 px-4 py-2.5 text-xs font-bold dark:border-violet-800">Xuất đơn hàng CSV</button>
              </div>
            </div>
          )}
        </div>

        <footer className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-pink-100 pt-4 dark:border-violet-900/50">
          <p className="text-[10px] text-zinc-500">Ảnh upload được lưu cục bộ · dùng URL/ảnh tối ưu để tránh đầy bộ nhớ.</p>
          <button onClick={() => notify("Đã lưu bản xem trước vào localStorage của trình duyệt.")} className="kawaii-button-primary inline-flex items-center gap-2 px-4 py-2.5 text-xs">
            <Save className="h-4 w-4" /> Lưu thay đổi
          </button>
        </footer>
      </section>
    </div>, document.body)}{productCrop && <ImageCropper source={productCrop.source} kind="product" onClose={() => setProductCrop(null)} onSave={(value) => { if (productCrop.id === "__new__") setNewProductImage(value); else updateProduct(productCrop.id, { imageUrl: value }); setProductCrop(null); notify("Đã cắt và cập nhật ảnh sản phẩm."); }} />}{pwaCrop && <ImageCropper source={pwaCrop.source} kind={pwaCrop.field === "pwaIconUrl" ? "avatar" : "splash"} onClose={() => setPwaCrop(null)} onSave={(value) => { void savePwaImage(value, pwaCrop.field); setPwaCrop(null); notify("Đã cắt và tải ảnh PWA lên."); }} />}{talentCrop && <ImageCropper source={talentCrop.source} kind={talentCrop.field === "avatarUrl" ? "avatar" : "banner"} onClose={() => setTalentCrop(null)} onSave={(value) => { updateTalent(talentCrop.talentId, { [talentCrop.field]: value }); setTalentCrop(null); notify("Đã cắt và cập nhật ảnh hồ sơ."); }} />}</>
  );
}

const inputClass =
  "w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-xs outline-none transition focus:border-pink-400 dark:border-zinc-700 dark:bg-[#12101c] dark:focus:border-violet-500";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5 text-[10px] font-bold text-zinc-600 dark:text-zinc-300">
      {label}
      {children}
    </label>
  );
}

function ImageUpload({
  label,
  onChange,
}: {
  label: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-pink-300 px-3 py-2.5 text-xs font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200">
      <FileImage className="h-4 w-4" />
      {label}
      <input type="file" accept="image/*" className="sr-only" onChange={onChange} />
    </label>
  );
}

function JsonEditor({
  title,
  value,
  onApply,
}: {
  title: string;
  value: unknown;
  onApply: (value: string) => void;
}) {
  const initial = useMemo(() => JSON.stringify(value, null, 2), [value]);
  const [draft, setDraft] = useState(initial);
  return (
    <div className="space-y-2 rounded-2xl border border-zinc-200 p-3 dark:border-zinc-700">
      <h3 className="text-xs font-extrabold">{title} · JSON</h3>
      <textarea rows={13} value={draft} onChange={(event) => setDraft(event.target.value)} className={`${inputClass} font-mono text-[10px]`} />
      <button onClick={() => onApply(draft)} className="w-full rounded-xl bg-pink-100 px-3 py-2 text-xs font-bold text-pink-800 dark:bg-violet-400/15 dark:text-violet-200">
        Áp dụng {title}
      </button>
    </div>
  );
}

function isStoreFaq(value: unknown): value is StoreFaq {
  if (typeof value !== "object" || value === null) return false;
  const faq = value as Partial<StoreFaq>;
  return typeof faq.question === "string" && typeof faq.answer === "string";
}

function isProductVariant(value: unknown): value is ProductVariant {
  if (typeof value !== "object" || value === null) return false;
  const variant = value as Partial<ProductVariant>;
  return (
    typeof variant.id === "string" &&
    typeof variant.name === "string" &&
    typeof variant.price === "number" &&
    Number.isFinite(variant.price) &&
    typeof variant.originalPrice === "number" &&
    Number.isFinite(variant.originalPrice) &&
    (variant.status === undefined || typeof variant.status === "string")
  );
}

function isDecorOption(value: unknown): value is NonNullable<CatalogProduct["decorOptions"]>[number] {
  if (typeof value !== "object" || value === null) return false;
  const option = value as Record<string, unknown>;
  return (
    (option.id === "no-nitro" || option.id === "with-nitro" || option.id === "gift") &&
    typeof option.label === "string" &&
    typeof option.price === "number" &&
    Number.isFinite(option.price) &&
    typeof option.originalPrice === "number" &&
    Number.isFinite(option.originalPrice) &&
    typeof option.originalUsd === "number" &&
    Number.isFinite(option.originalUsd)
  );
}

function isServicePackage(value: unknown): value is ServicePackage {
  if (typeof value !== "object" || value === null) return false;
  const servicePackage = value as Partial<ServicePackage>;
  return (
    typeof servicePackage.name === "string" &&
    typeof servicePackage.price === "number" &&
    Number.isFinite(servicePackage.price) &&
    (servicePackage.originalPrice === undefined ||
      (typeof servicePackage.originalPrice === "number" &&
        Number.isFinite(servicePackage.originalPrice))) &&
    typeof servicePackage.description === "string" &&
    typeof servicePackage.unit === "string"
  );
}

function csvCell(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

function downloadFile(filename: string, contents: string, mimeType: string) {
  const blob = new Blob([contents], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function createLocalId(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`;
}


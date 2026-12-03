export interface DecorProduct {
  id: string;
  name: string;
  tag: string;
  emoji: string;
  price: number;
  originalPrice: number;
  imageUrl?: string;
  sku?: string;
  decorType?: "avatar-frame" | "profile-effect" | "nameplate";
  collectionCategory?: string;
  discordShopUrl?: string;
  decorOptions?: DecorPriceOption[];
}

export type CatalogCategory =
  | "discord"
  | "nitro"
  | "premium"
  | "accounts"
  | "booking"
  | "buff"
  | "events";

export interface CatalogProduct {
  id: string;
  name: string;
  category: CatalogCategory;
  tag: string;
  emoji: string;
  price: number;
  originalPrice: number;
  stock: number;
  warranty: string;
  description: string;
  imageUrl?: string;
  autoDeliveryData?: string[];
  sku?: string;
  decorType?: "avatar-frame" | "profile-effect" | "nameplate";
  collectionCategory?: string;
  discordShopUrl?: string;
  decorOptions?: DecorPriceOption[];
  staffId?: string;
  inventoryId?: string;
  reviewProductId?: string;
  detailKind?: "buff" | "rank" | "event";
  longDescription?: string;
  overview?: string;
  updatedAt?: string;
  syncSource?: "discord-shop";
  usageNotes?: string;
  faqs?: StoreFaq[];
  variants?: ProductVariant[];
  soldCount?: number;
}

export interface DecorPriceOption {
  id: "no-nitro" | "with-nitro" | "gift";
  label: string;
  price: number;
  originalPrice: number;
  originalUsd: number;
}

export interface ServicePackage {
  name: string;
  price: number;
  originalPrice?: number;
  description: string;
  unit: string;
}

export interface ProductVariant {
  id: string;
  name: string;
  price: number;
  originalPrice: number;
  status?: string;
}

export interface CustomerFeedback {
  name: string;
  rank: string;
  quote: string;
  service: string;
  category: "tarot" | "design" | "rank" | "digital";
  stars?: number;
  imageUrl?: string;
  id?: string;
  orderId?: string;
  approvalStatus?: "pending" | "approved" | "rejected";
  productId?: string;
  staffId?: string;
  productGroup?: "discord" | "accounts" | "premium" | "buff" | "ssm" | "other";
}

export interface ShopPostComment {
  id: string;
  name: string;
  text: string;
  createdAt: string;
}

export interface ShopSocialPost {
  id: string;
  text: string;
  imageUrls: string[];
  createdAt: string;
  likes: number;
  likedBy: string[];
  comments: ShopPostComment[];
}

export interface StoreFaq {
  question: string;
  answer: string;
}

export interface LeaderboardEntry {
  name: string;
  title: string;
  spend: number;
  avatar: string;
  anonymous?: boolean;
}

export interface BuffService {
  id: string;
  name: string;
  icon: string;
  pricePer1k: number;
  originalPricePer1k?: number;
  variants?: ProductVariant[];
}

export interface BookingTalent {
  id: string;
  staffId?: string;
  type: "game" | "tarot" | "design" | "chill";
  name: string;
  avatarEmoji: string;
  avatarUrl?: string;
  online: boolean;
  presenceStatus?: "online" | "busy" | "offline";
  customStatus?: string;
  rating: number;
  reviewsCount: number;
  voiceTag: string;
  badges: string[];
  price: number;
  unit: string;
  bio: string;
  decks?: string[];
  sampleReview: string;
  packages?: ServicePackage[];
  portfolio?: string[];
  portfolioImages?: string[];
  bannerUrl?: string;
  about?: string;
  achievements?: string[];
  socialLinks?: { label: string; url: string }[];
  accessKey?: string;
  assignedSections?: string[];
  posts?: ShopSocialPost[];
}

export interface ChatStaff {
  id: string;
  name: string;
  title: string;
  avatar: string;
  online: boolean;
  bankId?: string;
  accountNo?: string;
  accountName?: string;
  qrImage?: string;
}

export interface RankService {
  id: string;
  name: string;
  game: string;
  price: number;
  duration: string;
  booster: string;
  progress: number;
  talentId?: string;
}

export interface EventService {
  id: string;
  name: string;
  category: "ssm" | "event";
  price: number;
  detail: string;
  talentId?: string;
}

export interface MarketplaceListing {
  id: string;
  seller: string;
  name: string;
  description: string;
  price: number;
  status: "pending" | "approved" | "rejected";
}

export const GAME_TOPUP_GAMES = [
  { id: "lien-quan", name: "Liên Quân Mobile", emoji: "⚔️", currencyName: "Quân Huy", packageAmounts: [40, 90, 200, 400, 1000] },
  { id: "toc-chien", name: "Tốc Chiến", emoji: "🌪️", currencyName: "Wild Cores", packageAmounts: [125, 350, 700, 1400, 3500] },
  { id: "valorant", name: "Valorant", emoji: "🎯", currencyName: "VP", packageAmounts: [125, 350, 700, 1375, 3500] },
  { id: "genshin-impact", name: "Genshin Impact", emoji: "✨", currencyName: "Nguyên Thạch", packageAmounts: [60, 300, 980, 1980, 6480] },
  { id: "free-fire", name: "Free Fire", emoji: "🔥", currencyName: "Kim Cương", packageAmounts: [100, 310, 520, 1060, 2180] },
  { id: "roblox", name: "Roblox", emoji: "🧱", currencyName: "Robux", packageAmounts: [80, 400, 800, 1700, 4500] },
] as const;

export type GameTopupId = (typeof GAME_TOPUP_GAMES)[number]["id"];
export const GAME_TOPUP_FACE_VALUES = [20000, 50000, 100000, 200000, 500000] as const;

export const GAME_CARD_VALUES = [10000, 20000, 50000, 100000, 200000, 300000, 500000, 1000000] as const;
export const GAME_CARD_BRANDS = [
  { id: "zing", name: "Zing", emoji: "🎵", category: "game", discountPercent: 5 },
  { id: "garena", name: "Garena", emoji: "🛡️", category: "game", discountPercent: 5 },
  { id: "gate", name: "Gate", emoji: "🎮", category: "game", discountPercent: 4 },
  { id: "vcoin", name: "Vcoin", emoji: "🪙", category: "game", discountPercent: 4 },
  { id: "funcard", name: "Funcard", emoji: "🎫", category: "game", discountPercent: 6 },
  { id: "app-store", name: "App Store", emoji: "🍎", category: "app", discountPercent: 4 },
  { id: "viettel", name: "Viettel", emoji: "📱", category: "phone", discountPercent: 5 },
  { id: "mobifone", name: "Mobifone", emoji: "📱", category: "phone", discountPercent: 5 },
  { id: "vinaphone", name: "Vinaphone", emoji: "📱", category: "phone", discountPercent: 5 },
] as const;

export const DISCORD_PRODUCTS: DecorProduct[] = [
  {
    id: "dieu-van-buom",
    name: "Lunar Butterfly · Avatar Frame",
    tag: "Avatar Frame",
    emoji: "🦋",
    price: 66000,
    originalPrice: 92000,
    sku: "DF-1001",
    decorType: "avatar-frame",
    discordShopUrl: "https://discord.com/shop",
    decorOptions: [
      { id: "no-nitro", label: "Không Nitro", price: 66000, originalPrice: 79000, originalUsd: 2.99 },
      { id: "with-nitro", label: "Có Nitro", price: 66000, originalPrice: 79000, originalUsd: 2.99 },
      { id: "gift", label: "Gift (Link tặng)", price: 79000, originalPrice: 92000, originalUsd: 3.49 },
    ],
  },
  {
    id: "tho-con-gam",
    name: "Cinnamoroll Cloud · Profile Effect",
    tag: "Profile Effect",
    emoji: "🐰",
    price: 79000,
    originalPrice: 105000,
    sku: "DE-2042",
    decorType: "profile-effect",
    discordShopUrl: "https://discord.com/shop",
    decorOptions: [
      { id: "no-nitro", label: "Không Nitro", price: 79000, originalPrice: 105000, originalUsd: 3.99 },
      { id: "with-nitro", label: "Có Nitro", price: 66000, originalPrice: 92000, originalUsd: 3.49 },
      { id: "gift", label: "Gift (Link tặng)", price: 92000, originalPrice: 118000, originalUsd: 4.49 },
    ],
  },
  {
    id: "om-toi-di",
    name: "Ribbon Dream · Nameplate",
    tag: "Nameplate",
    emoji: "🎀",
    price: 79000,
    originalPrice: 105000,
    sku: "DN-3088",
    decorType: "nameplate",
    discordShopUrl: "https://discord.com/shop",
    decorOptions: [
      { id: "no-nitro", label: "Không Nitro", price: 79000, originalPrice: 105000, originalUsd: 3.99 },
      { id: "with-nitro", label: "Có Nitro", price: 66000, originalPrice: 92000, originalUsd: 3.49 },
      { id: "gift", label: "Gift (Link tặng)", price: 92000, originalPrice: 118000, originalUsd: 4.49 },
    ],
  },
];

export const NITRO_PRODUCTS: CatalogProduct[] = [
  {
    id: "nitro-boost-month",
    name: "Discord Nitro Boost · 1 tháng",
    category: "nitro",
    tag: "Nitro Boost",
    emoji: "💎",
    price: 110000,
    originalPrice: 159000,
    stock: 7,
    warranty: "Hỗ trợ kích hoạt",
    description: "Gói Nitro Boost một tháng · chọn hình thức login hoặc gift.",
  },
  {
    id: "nitro-basic-month",
    name: "Discord Nitro Basic · 1 tháng",
    category: "nitro",
    tag: "Nitro Basic",
    emoji: "✨",
    price: 59000,
    originalPrice: 79000,
    stock: 12,
    warranty: "Hỗ trợ kích hoạt",
    description: "Gói Nitro Basic một tháng · login hoặc gift.",
  },
  {
    id: "nitro-basic-year",
    name: "Discord Nitro Basic · 1 năm",
    category: "nitro",
    tag: "Nitro Basic",
    emoji: "🌟",
    price: 590000,
    originalPrice: 790000,
    stock: 5,
    warranty: "Hỗ trợ kích hoạt",
    description: "Gói Nitro Basic một năm · xác nhận tương thích trước khi đặt.",
  },
  {
    id: "nitro-boost-gift",
    name: "Discord Nitro Boost · Gift Link",
    category: "nitro",
    tag: "Gift",
    emoji: "🎁",
    price: 125000,
    originalPrice: 169000,
    stock: 8,
    warranty: "Hỗ trợ gửi gift",
    description: "Gói Nitro Boost gửi tặng qua link quà demo.",
  },
];

export const PREMIUM_PRODUCTS: CatalogProduct[] = [
  {
    id: "spotify-premium",
    name: "Spotify Premium",
    category: "premium",
    tag: "Nghe nhạc",
    emoji: "🎧",
    price: 35000,
    originalPrice: 59000,
    stock: 18,
    warranty: "Hỗ trợ trong thời hạn gói",
    description: "Gói Premium 1 tháng · giao tài khoản sau khi xác nhận đơn.",
  },
  {
    id: "youtube-premium",
    name: "YouTube Premium",
    category: "premium",
    tag: "Không quảng cáo",
    emoji: "▶️",
    price: 45000,
    originalPrice: 79000,
    stock: 12,
    warranty: "Hỗ trợ trong thời hạn gói",
    description: "Trải nghiệm xem video không quảng cáo theo thời hạn gói.",
  },
  {
    id: "netflix-premium",
    name: "Netflix Premium",
    category: "premium",
    tag: "Giải trí",
    emoji: "🍿",
    price: 49000,
    originalPrice: 79000,
    stock: 9,
    warranty: "Hỗ trợ đăng nhập",
    description: "Tài khoản xem chung hồ sơ riêng · vui lòng đọc hướng dẫn.",
  },
  {
    id: "canva-pro",
    name: "Canva Pro",
    category: "premium",
    tag: "Sáng tạo",
    emoji: "🎨",
    price: 39000,
    originalPrice: 69000,
    stock: 15,
    warranty: "Hỗ trợ trong thời hạn gói",
    description: "Quyền truy cập công cụ thiết kế nâng cao trong 1 tháng.",
  },
  {
    id: "discord-nitro-month",
    name: "Discord Nitro · 1 tháng",
    category: "premium",
    tag: "Discord",
    emoji: "💎",
    price: 110000,
    originalPrice: 159000,
    stock: 7,
    warranty: "Hỗ trợ kích hoạt",
    description: "Gói Nitro một tháng · kiểm tra điều kiện tài khoản trước khi đặt.",
  },
];

export const ACCOUNT_PRODUCTS: CatalogProduct[] = [
  {
    id: "gmail-fullmail",
    name: "Gmail · Full mail gốc",
    category: "accounts",
    tag: "Full mail gốc",
    emoji: "📩",
    price: 18000,
    originalPrice: 25000,
    stock: 2,
    warranty: "Bảo hành 1 đổi 1 trong 24h",
    description: "Thông tin bàn giao đầy đủ theo mô tả của shop.",
    autoDeliveryData: [
      "demo-user-001.invalid|DEMO-NOT-A-PASSWORD|DEMO-2FA-0001",
      "demo-user-002.invalid|DEMO-NOT-A-PASSWORD|DEMO-2FA-0002",
    ],
  },
  {
    id: "gmail-aged",
    name: "Gmail · Tài khoản lâu năm",
    category: "accounts",
    tag: "Tài khoản số",
    emoji: "✉️",
    price: 35000,
    originalPrice: 49000,
    stock: 2,
    warranty: "Bảo hành 1 đổi 1 trong 24h",
    description: "Tài khoản cá nhân · vui lòng đổi thông tin bảo mật sau khi nhận.",
    autoDeliveryData: [
      "aged-demo-001.invalid|DEMO-NOT-A-PASSWORD|DEMO-2FA-1001",
      "aged-demo-002.invalid|DEMO-NOT-A-PASSWORD|DEMO-2FA-1002",
    ],
  },
  {
    id: "streaming-profile",
    name: "Tài khoản giải trí · Profile riêng",
    category: "accounts",
    tag: "Profile riêng",
    emoji: "🌙",
    price: 25000,
    originalPrice: 39000,
    stock: 0,
    warranty: "Bảo hành theo đơn hàng",
    description: "Tài khoản số có hồ sơ sử dụng riêng.",
  },
];

export const CUSTOMER_FEEDBACK: CustomerFeedback[] = [
  {
    name: "NaNa",
    rank: "Khoai tây",
    service: "Gói Discord Decor",
    category: "digital",
    productId: "tho-con-gam",
    stars: 5,
    id: "feedback-001",
    approvalStatus: "approved",
    quote: "Shop rep nhanh, gói decor nhận đủ và hướng dẫn cài rất dễ hiểu. Mình gửi bill là được hỗ trợ từng bước.",
  },
  {
    name: "Mochi",
    rank: "Cơm trắng",
    service: "Duo Liên Quân",
    category: "rank",
    staffId: "be-mochi-game",
    stars: 5,
    id: "feedback-002",
    approvalStatus: "approved",
    quote: "Đặt lịch chơi game vui, bạn đồng hành đúng mô tả và cực kỳ nhiệt tình. Đơn SSM cũng được cập nhật tiến độ rõ ràng.",
  },
  {
    name: "Khách ẩn danh",
    rank: "Khách thân quen",
    service: "Tarot & Bài Tây",
    category: "tarot",
    staffId: "miu-bai-tay",
    stars: 5,
    id: "feedback-003",
    approvalStatus: "approved",
    quote: "Buổi trải bài nhẹ nhàng, giải thích có tâm và không phán xét. Mình thấy bình tĩnh hơn sau khi trò chuyện.",
  },
  {
    name: "Lime",
    rank: "Tân binh",
    service: "Des Banner/Card",
    category: "design",
    staffId: "linh-design",
    stars: 5,
    id: "feedback-004",
    approvalStatus: "approved",
    quote: "Banner lên màu đúng brief, nhận file đúng hẹn. Bạn designer còn gửi thêm bản crop để dùng làm avatar.",
  },
  {
    name: "Mây Nhỏ",
    rank: "Khoai tây",
    service: "Clone & Gmail",
    category: "digital",
    productId: "gmail-fullmail",
    stars: 5,
    id: "feedback-005",
    approvalStatus: "approved",
    quote: "Mô tả bảo hành rõ ràng, shop hướng dẫn nhận hàng và lưu ý đổi thông tin bảo mật sau khi giao.",
  },
];

export const STORE_FAQ: StoreFaq[] = [
  {
    question: "Sau khi thanh toán, mình nhận hàng ở đâu?",
    answer:
      "Đơn demo được lưu trong mục Đơn hàng. Với cửa hàng thật, thông tin nhận hàng cần được gửi qua kênh hỗ trợ sau khi hệ thống đối soát giao dịch.",
  },
  {
    question: "Mã QR VietQR có tự xác nhận giao dịch không?",
    answer:
      "QR chỉ điền sẵn thông tin chuyển khoản. Bản prototype không kết nối ngân hàng nên không thể tự xác minh hoặc cộng tiền từ giao dịch thật.",
  },
  {
    question: "Mua nhiều tài khoản có được giảm giá không?",
    answer:
      "Có. Trong prototype, tài khoản số giảm 5% từ 5 sản phẩm và 10% từ 10 sản phẩm cùng loại.",
  },
  {
    question: "Làm sao liên hệ nhân viên?",
    answer:
      "Mở Live Chat ở góc màn hình và chọn đúng nhân viên. Hội thoại trong bản prototype chỉ lưu trên trình duyệt hiện tại.",
  },
];

export const LEADERBOARD_ENTRIES: LeaderboardEntry[] = [
  { name: "NaNa", title: "Cơm trắng", spend: 2680000, avatar: "🐰" },
  { name: "Mochi", title: "Khoai tây", spend: 1940000, avatar: "🍓" },
  { name: "Mèo Mun", title: "Đại gia Sachi", spend: 1520000, avatar: "🐈‍⬛" },
  { name: "Khách ẩn danh", title: "Tân binh", spend: 980000, avatar: "🌙", anonymous: true },
  { name: "Bắp Rang", title: "Khoai tây", spend: 760000, avatar: "🍿" },
  { name: "Luna", title: "Tân binh", spend: 520000, avatar: "🔮" },
  { name: "Sữa Dâu", title: "Tân binh", spend: 310000, avatar: "🍓" },
];

export const CHAT_STAFF: ChatStaff[] = [
  { id: "support", name: "Sachi Support", title: "Hỗ trợ chung", avatar: "💌", online: true },
  { id: "nana", name: "NaNa", title: "Tư vấn viên", avatar: "🐰", online: true, bankId: "TIMO", accountNo: "", accountName: "", qrImage: "" },
  { id: "tich", name: "Tích", title: "Hỗ trợ đơn hàng", avatar: "🐱", online: false, bankId: "TIMO", accountNo: "", accountName: "", qrImage: "" },
];

export const RANK_SERVICES: RankService[] = [
  { id: "rank-val", name: "Kéo rank an toàn", game: "Valorant", price: 80000, duration: "Theo bậc rank", booster: "Booster Hana", progress: 35, talentId: "hana-valorant" },
  { id: "rank-lq", name: "Cày sao Liên Quân", game: "Liên Quân", price: 45000, duration: "Theo số sao", booster: "Booster Mochi", progress: 0, talentId: "be-mochi-game" },
  { id: "rank-tft", name: "Leo rank TFT", game: "Teamfight Tactics", price: 65000, duration: "Theo hạng", booster: "Booster Kuro", progress: 72, talentId: "kuro-gaming" },
];

export const EVENT_SERVICES: EventService[] = [
  { id: "ssm-basic", name: "Sổ Sứ Mệnh Thường", category: "ssm", price: 90000, detail: "Cày nhiệm vụ theo tuần", talentId: "be-mochi-game" },
  { id: "ssm-plus", name: "Sổ Sứ Mệnh Vượt Cấp", category: "ssm", price: 180000, detail: "Ưu tiên hoàn thành mốc cấp", talentId: "hana-valorant" },
  { id: "ssm-weekly", name: "Cày tuần SSM", category: "ssm", price: 35000, detail: "Gói theo tuần", talentId: "kuro-gaming" },
  { id: "event-skin", name: "Nhiệm vụ sự kiện", category: "event", price: 50000, detail: "Hỗ trợ nhiệm vụ sự kiện game", talentId: "hana-valorant" },
  { id: "event-token", name: "Cày token sự kiện", category: "event", price: 40000, detail: "Gói tích token theo yêu cầu", talentId: "be-mochi-game" },
];

export const INITIAL_MARKETPLACE_LISTINGS: MarketplaceListing[] = [
  { id: "market-01", seller: "CTV NaNa", name: "Gói review profile", description: "Tư vấn setup Discord cá nhân", price: 30000, status: "pending" },
];

export const FLASH_SALE = {
  title: "Cloudy Deal · Ưu đãi trong ngày",
  description: "Giảm giá một số gói decor và premium được chọn.",
  productIds: ["dieu-van-buom", "spotify-premium", "canva-pro"],
  endsInHours: 5,
};

export const BUFF_SERVICES: BuffService[] = [
  {
    id: "tiktok-follow",
    name: "Tăng Follow TikTok Việt (Bảo hành)",
    icon: "🎵",
    pricePer1k: 35000,
    originalPricePer1k: 42000,
    variants: [
      { id: "tiktok-vn-standard", name: "Server Việt · Tiêu chuẩn", price: 35000, originalPrice: 42000, status: "Giao nhanh" },
      { id: "tiktok-vn-refill", name: "Server Việt · Bảo hành", price: 42000, originalPrice: 50000, status: "Có bảo hành" },
      { id: "tiktok-global", name: "Server Quốc tế", price: 30000, originalPrice: 36000, status: "Giao nhanh" },
    ],
  },
  {
    id: "ig-follow",
    name: "Tăng Follow Instagram Quốc Tế",
    icon: "📸",
    pricePer1k: 28000,
    originalPricePer1k: 34000,
    variants: [
      { id: "instagram-global", name: "Server Quốc tế · Tiêu chuẩn", price: 28000, originalPrice: 34000, status: "Giao nhanh" },
      { id: "instagram-premium", name: "Server Quốc tế · Chất lượng cao", price: 42000, originalPrice: 50000, status: "Ưu tiên" },
    ],
  },
  {
    id: "fb-follow",
    name: "Tăng Theo Dõi Cá Nhân / Fanpage FB",
    icon: "👍",
    pricePer1k: 32000,
    originalPricePer1k: 39000,
    variants: [
      { id: "facebook-profile", name: "Server Profile cá nhân", price: 32000, originalPrice: 39000, status: "Giao nhanh" },
      { id: "facebook-page", name: "Server Fanpage", price: 35000, originalPrice: 42000, status: "Giao nhanh" },
    ],
  },
];

export const BOOKING_TALENTS: BookingTalent[] = [
  {
    id: "be-mochi-game",
    staffId: "nana",
    accessKey: "STAFF-NANA",
    assignedSections: ["profile", "packages", "portfolio", "tip"],
    type: "game",
    name: "Bé Mochi · Duo Liên Quân",
    avatarEmoji: "🐱🎧",
    about: "Booster thân thiện, chuyên duo Liên Quân và phối hợp theo mục tiêu của bạn.",
    achievements: ["Cao Thủ nhiều mùa", "148 lượt đánh giá", "Ưu tiên chơi vui, không toxic"],
    online: true,
    rating: 5.0,
    reviewsCount: 148,
    voiceTag: "Giọng ngọt cute • Call team vui",
    badges: ["Duo Liên Quân", "Cao Thủ", "Call vui vẻ"],
    price: 35000,
    unit: "giờ",
    bio: "Duo Liên Quân vui vẻ, giao tiếp dễ thương và phối hợp theo nhịp chơi của bạn. Kinh nghiệm nhiều mùa rank, ưu tiên trận đấu thoải mái và không toxic.",
    sampleReview: "Giọng siêu dễ thương, bắn Valorant cover cực có tâm!",
    packages: [
      { name: "Duo chill 1 giờ", price: 35000, description: "Chơi vui, chọn mode tùy thích", unit: "1 giờ" },
      { name: "Duo rank 3 giờ", price: 95000, description: "Phối hợp theo mục tiêu rank", unit: "3 giờ" },
    ],
  },
  {
    id: "luna-tarot",
    staffId: "nana",
    accessKey: "STAFF-LUNA",
    assignedSections: ["profile", "packages", "portfolio", "tip"],
    type: "tarot",
    name: "Luna Tarot Chữa Lành",
    avatarEmoji: "🐰🔮",
    about: "Reader Tarot đồng hành nhẹ nhàng, tôn trọng lựa chọn và cảm xúc cá nhân.",
    achievements: ["Tarot tình cảm", "Tarot công việc", "215 lượt đánh giá"],
    online: true,
    rating: 4.9,
    reviewsCount: 215,
    voiceTag: "Giọng trầm ấm • Lắng nghe sâu",
    badges: ["Tình cảm", "Công việc", "Thông điệp vũ trụ"],
    price: 60000,
    unit: "30 phút",
    bio: "Reader chuyên Tarot chữa lành và định hướng câu hỏi tình cảm/công việc. Trải bài 1-1 qua Discord call hoặc nhắn tin, lắng nghe nhẹ nhàng và tôn trọng lựa chọn cá nhân.",
    decks: ["Rider Waite", "Moonology Oracle", "Pastel Kitty Tarot"],
    sampleReview: "Reader nói đúng tâm lý mình dã man, nghe xong nhẹ lòng hẳn.",
    packages: [
      { name: "Hỏi lẻ 1 câu", price: 15000, description: "Một câu hỏi, trả lời ngắn gọn", unit: "1 câu" },
      { name: "Trải bài tình duyên", price: 35000, description: "Trải bài Tây / Tarot theo chủ đề", unit: "buổi" },
      { name: "Trải bài chi tiết", price: 60000, description: "Phiên trao đổi riêng khoảng 30 phút", unit: "30 phút" },
    ],
  },
  {
    id: "kuro-gaming",
    staffId: "tich",
    accessKey: "STAFF-TICH",
    assignedSections: ["profile", "packages", "portfolio", "tip"],
    type: "game",
    name: "Kuro · Duo Valorant / TFT",
    avatarEmoji: "🐺🎮",
    about: "Duo chiến thuật, call rõ ràng và hỗ trợ người chơi theo rank.",
    achievements: ["Thách Đấu TFT", "Duo Valorant", "92 lượt đánh giá"],
    online: false,
    rating: 4.9,
    reviewsCount: 92,
    voiceTag: "Trầm ấm • Chiến thuật",
    badges: ["Thách Đấu TFT", "Duo Rank", "Mic Xịn"],
    price: 40000,
    unit: "giờ",
    bio: "Duo Valorant và TFT theo mục tiêu rank, call chiến thuật rõ ràng, không toxic. Có thể hướng dẫn cơ bản về setup và cách phối hợp trong trận.",
    sampleReview: "Kéo 3 trận top 1 liên tiếp, nhiệt tình lắm ạ.",
    packages: [
      { name: "Duo thường", price: 40000, description: "Unrated / TFT thường", unit: "giờ" },
      { name: "Duo rank", price: 55000, description: "Chơi theo mục tiêu rank đã thống nhất", unit: "giờ" },
    ],
  },
  {
    id: "miu-bai-tay",
    staffId: "nana",
    accessKey: "STAFF-MIU",
    assignedSections: ["profile", "packages", "portfolio", "tip"],
    type: "tarot",
    name: "Miu · Tarot & Bài Tây",
    avatarEmoji: "🃏🌙",
    about: "Reader chuyên Bài Tây và Tarot, diễn giải rõ ràng theo câu hỏi.",
    achievements: ["Bài Tây & Tarot", "Trải bài tình duyên", "84 lượt đánh giá"],
    online: true,
    rating: 4.9,
    reviewsCount: 84,
    voiceTag: "Bài Tây · trải bài theo câu hỏi",
    badges: ["Bài Tây & Tarot", "Tình cảm", "Lắng nghe"],
    price: 45000,
    unit: "buổi",
    bio: "Nhận xem bài Tây và Tarot theo câu hỏi cụ thể, giải thích từng lá dễ hiểu. Phong cách trò chuyện thân thiện, không phán xét hay đưa ra cam kết chắc chắn về tương lai.",
    decks: ["Bài Tây cơ bản", "Rider Waite", "Moonology Oracle"],
    sampleReview: "Miu giải thích rõ ràng, mình hiểu thêm cảm xúc và hướng đi của bản thân.",
    packages: [
      { name: "Hỏi lẻ 1 câu", price: 15000, description: "Giải đáp một câu hỏi ngắn", unit: "1 câu" },
      { name: "Trải bài Tây tình duyên", price: 35000, description: "Trải bài theo câu hỏi tình cảm", unit: "buổi" },
      { name: "Tarot tổng quan", price: 55000, description: "Phiên giải bài nhiều chủ đề", unit: "buổi" },
    ],
  },
  {
    id: "linh-design",
    staffId: "tich",
    accessKey: "STAFF-LINH",
    assignedSections: ["profile", "packages", "portfolio", "tip"],
    type: "design",
    name: "Linh · Designer pastel",
    avatarEmoji: "🎨🧸",
    about: "Designer phong cách pastel/kawaii, nhận brief Banner, Avatar, Card QR và Poster.",
    achievements: ["Banner Discord", "Card QR", "Poster & Avatar"],
    online: true,
    rating: 5.0,
    reviewsCount: 57,
    voiceTag: "Des Banner · Avatar · Card QR",
    badges: ["Des Banner/Card", "Avatar", "Poster"],
    price: 70000,
    unit: "sản phẩm",
    bio: "Nhận thiết kế banner shop, avatar, card QR và poster sự kiện theo brief. Tông pastel/kawaii, gửi bản nháp để duyệt trước khi hoàn thiện.",
    sampleReview: "Card QR xinh và chữ rõ, sửa đúng góp ý rất nhanh.",
    packages: [
      { name: "Des Card QR", price: 30000, description: "Thiết kế card QR gọn, dễ đọc", unit: "card" },
      { name: "Des Avatar", price: 35000, description: "Avatar theo màu sắc và moodboard", unit: "avatar" },
      { name: "Des Banner Discord", price: 50000, description: "Banner theo kích thước Discord", unit: "banner" },
      { name: "Des Poster", price: 70000, description: "Poster sự kiện / thông báo shop", unit: "poster" },
    ],
    portfolio: ["Banner Pastel", "Avatar Cloud", "Card QR Kawaii", "Poster Sakura"],
    portfolioImages: [],
  },
  {
    id: "bo-tam-su",
    staffId: "nana",
    accessKey: "STAFF-BO",
    assignedSections: ["profile", "packages", "portfolio", "tip"],
    type: "chill",
    name: "Bơ · Tâm sự & Chill",
    avatarEmoji: "☕🐻",
    about: "Bạn đồng hành trò chuyện nhẹ nhàng, nghe nhạc và chill cuối ngày.",
    achievements: ["Tâm sự & Chill", "Lắng nghe", "Không phán xét"],
    online: false,
    rating: 4.9,
    reviewsCount: 63,
    voiceTag: "Trò chuyện nhẹ nhàng · nghe nhạc",
    badges: ["Tâm sự & Chill", "Lắng nghe", "Không phán xét"],
    price: 30000,
    unit: "30 phút",
    bio: "Một người bạn để trò chuyện, nghe nhạc hoặc chia sẻ chuyện thường ngày. Tôn trọng riêng tư trong phiên demo; đây không phải dịch vụ tư vấn y tế hay tâm lý chuyên môn.",
    sampleReview: "Nói chuyện một lúc thấy vui hơn, đúng kiểu chill cuối ngày.",
    packages: [
      { name: "Tâm sự nhẹ nhàng", price: 30000, description: "Trò chuyện và lắng nghe", unit: "30 phút" },
      { name: "Chill cùng playlist", price: 50000, description: "Nghe nhạc và trò chuyện", unit: "60 phút" },
    ],
  },
  {
    id: "hana-valorant",
    staffId: "tich",
    accessKey: "STAFF-HANA",
    assignedSections: ["profile", "packages", "portfolio", "tip"],
    type: "game",
    name: "Hana · Duo Valorant",
    avatarEmoji: "🎧🦊",
    about: "Booster Valorant vui vẻ, call chiến thuật và phối hợp theo mục tiêu rank.",
    achievements: ["Duo Valorant", "Giao tiếp tốt", "Không toxic"],
    online: true,
    rating: 4.8,
    reviewsCount: 101,
    voiceTag: "Duo Valorant · call chiến thuật",
    badges: ["Duo Valorant", "Giao tiếp tốt", "Không toxic"],
    price: 40000,
    unit: "giờ",
    bio: "Chơi duo Valorant từ unrated đến rank, call vị trí rõ ràng và giữ không khí vui vẻ. Có thể chơi cùng bạn mới hoặc hỗ trợ warm-up.",
    sampleReview: "Call dễ nghe, chơi vui mà vẫn phối hợp tốt.",
    packages: [
      { name: "Duo warm-up", price: 35000, description: "Unrated / warm-up vui vẻ", unit: "giờ" },
      { name: "Duo Valorant rank", price: 50000, description: "Duo theo rank hiện tại", unit: "giờ" },
    ],
  },
];


import {
  GAME_CARD_BRANDS,
  GAME_CARD_VALUES,
  GAME_TOPUP_FACE_VALUES,
  GAME_TOPUP_GAMES,
} from "@/data/sachiData";
import type {
  CatalogProduct,
  BookingTalent,
  ChatStaff,
  CustomerFeedback,
  LeaderboardEntry,
  MarketplaceListing,
  StoreFaq,
  ShopSocialPost,
} from "@/data/sachiData";

export interface GameTopupSetting {
  enabled: boolean;
  discountPercent: number;
  affiliateUrl: string;
}

export interface GameTopupPackage {
  id: string;
  name: string;
  coinAmount: number;
  originalPrice: number;
  bankPrice: number;
}

export interface GameTopupGame {
  id: string;
  name: string;
  emoji: string;
  currencyName: string;
  packages: GameTopupPackage[];
}

export interface GameCardPackage {
  id: string;
  faceValue: number;
  discountPercent: number;
  enabled: boolean;
}

export interface GameCardProduct {
  id: string;
  name: string;
  emoji: string;
  category: "game" | "phone" | "app";
  packages: GameCardPackage[];
}

export interface WithdrawalRequest {
  id: string;
  memberName: string;
  discordId?: string;
  amount: number;
  payoutMethod: string;
  status: "Chờ duyệt" | "Đã chuyển khoản" | "Từ chối";
  createdAt: string;
}

export const DEFAULT_GAME_CARD_PRODUCTS: GameCardProduct[] = GAME_CARD_BRANDS.map((brand) => ({
  ...brand,
  packages: GAME_CARD_VALUES.map((faceValue) => ({
    id: `${brand.id}-${faceValue}`,
    faceValue,
    discountPercent: brand.discountPercent,
    enabled: true,
  })),
}));

export const DEFAULT_GAME_TOPUP_GAMES: GameTopupGame[] = GAME_TOPUP_GAMES.map((game) => ({
  id: game.id,
  name: game.name,
  emoji: game.emoji,
  currencyName: game.currencyName,
  packages: game.packageAmounts.map((coinAmount, index) => {
    const originalPrice = GAME_TOPUP_FACE_VALUES[index];
    return {
      id: `${game.id}-${originalPrice}`,
      name: `${coinAmount.toLocaleString("vi-VN")} ${game.currencyName}`,
      coinAmount,
      originalPrice,
      bankPrice: Math.round(originalPrice * 0.95),
    };
  }),
}));

export const DEFAULT_GAME_TOPUP_SETTINGS: Record<string, GameTopupSetting> = Object.fromEntries(
  GAME_TOPUP_GAMES.map((game) => [
    game.id,
    { enabled: true, discountPercent: 5, affiliateUrl: "" },
  ]),
);

export const DEFAULT_MASCOT_GREETINGS = {
  morning: "Chào buổi sáng nè! Bé Sachi sẵn sàng giúp bạn chọn món thật xinh 🌸",
  afternoon: "Chào buổi chiều! Cần Sachi tìm món quà hay hỗ trợ gì không? 🎀",
  night: "Khuya rồi, Sachi vẫn ở đây nếu bạn cần hỗ trợ nha 🌙",
};

export interface ShopSettings {
  shopTitle: string;
  heroSlogan: string;
  marquee: string;
  heroImageUrl: string;
  characterImageUrl: string;
  backgroundImageUrl: string;
  backgroundSize: number;
  backgroundOpacity: number;
  bank: {
    bankId: string;
    bankName: string;
    accountNumber: string;
    accountName: string;
    transferPrefix: string;
  };
  products: CatalogProduct[];
  faqs: StoreFaq[];
  feedback: CustomerFeedback[];
  leaderboard: LeaderboardEntry[];
  staff: ChatStaff[];
  talents: BookingTalent[];
  marketplace: MarketplaceListing[];
  blacklist: string[];
  hiringOpen: boolean;
  language: "VI" | "EN";
  lofiEnabled: boolean;
  cursorEffects: boolean;
  maintenanceMode: boolean;
  cardTopupDiscounts: Record<CardTelco, { discountPercent: number; enabled: boolean }>;
  gameTopupSettings: Record<string, GameTopupSetting>;
  gameTopupGames: GameTopupGame[];
  gameCardProducts: GameCardProduct[];
  ownerBio?: string;
  ownerBannerUrl?: string;
  ownerAvatarUrl?: string;
  socialPosts?: ShopSocialPost[];
  mascotEnabled?: boolean;
  mascotImageUrl?: string;
  mascotGreetings?: {
    morning: string;
    afternoon: string;
    night: string;
  };
  ambientStickers?: AmbientSticker[];
  maintenanceMessage?: string;
  pwaIconUrl?: string;
  pwaSplashBackgroundUrl?: string;
  pwaSplashColor?: string;
  ownerPresenceStatus?: "online" | "busy" | "offline";
  ownerNote?: string;
  rankOwnerTitle?: string;
  rankOwnerBio?: string;
  rankOwnerBannerUrl?: string;
  rankOwnerAvatarUrl?: string;
  rankOwnerPresenceStatus?: "online" | "busy" | "offline";
  rankOwnerNote?: string;
  rankSocialPosts?: ShopSocialPost[];
  rankFeedback?: CustomerFeedback[];
  rewardUnlockSpend?: number;
}

export interface AmbientSticker {
  id: string;
  url: string;
  enabled: boolean;
  size: number;
  opacity: number;
}

export const DEFAULT_CARD_TOPUP_DISCOUNTS: Record<
  CardTelco,
  { discountPercent: number; enabled: boolean }
> = {
  Viettel: { discountPercent: 20, enabled: true },
  Mobifone: { discountPercent: 20, enabled: true },
  Vinaphone: { discountPercent: 20, enabled: true },
  Vietnamobile: { discountPercent: 25, enabled: true },
  Zing: { discountPercent: 20, enabled: true },
  Garena: { discountPercent: 20, enabled: true },
};

export type CardTelco =
  | "Viettel"
  | "Mobifone"
  | "Vinaphone"
  | "Vietnamobile"
  | "Zing"
  | "Garena";

export interface CardTopupTransaction {
  id: string;
  discordId: string;
  gameInfo?: string;
  telco: CardTelco;
  amount: number;
  realAmount: number;
  status: "Đang xử lý" | "Đã duyệt" | "Từ chối";
  createdAt: string;
}

export interface CartLine {
  product: CatalogProduct;
  quantity: number;
}

export interface StoreOrder {
  id: string;
  createdAt: string;
  status:
    | "Chờ duyệt"
    | "Đang xử lý"
    | "Hoàn thành"
    | "Chờ thanh toán"
    | "Chờ xử lý"
    | "Đã giao demo"
    | "Đã hoàn thành";
  items: string[];
  total: number;
  voucher: string;
  coinsEarned: number;
  deliveryNote: string;
  deliveredCredentials: string[];
  discordName: string;
  discordId: string;
  progress?: number;
  booster?: string;
  productIds?: string[];
  staffIds?: string[];
  customerUserId?: string;
  pointsAwarded?: boolean;
  deliveryCredentials?: {
    gmail?: string;
    password?: string;
    twoFactorKey?: string;
    activationKey?: string;
  };
}

export interface RewardVoucher {
  id: string;
  code: string;
  title: string;
  discountPercent?: number;
  discountFlat?: number;
  used: boolean;
  createdAt: string;
}

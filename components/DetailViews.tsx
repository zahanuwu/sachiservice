"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  ChevronDown,
  Clock3,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  Settings2,
  ShieldCheck,
  ShoppingCart,
  Star,
  Upload,
  X,
} from "lucide-react";
import type {
  BookingTalent,
  CatalogProduct,
  ChatStaff,
  CustomerFeedback,
  RankService,
  ServicePackage,
  ShopPostComment,
  ShopSocialPost,
  StoreFaq,
} from "@/data/sachiData";
import type { StoreOrder } from "@/components/storefrontTypes";
import { getOrderStage } from "@/components/OrderTrackingCard";
import {
  getPresenceLabel,
  getPresenceStatus,
  PresenceIndicator,
  type PresenceStatus,
} from "@/components/PresenceStatus";
import { EmptyState } from "@/components/StoreSections";

const fieldClass =
  "w-full rounded-xl border border-pink-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-pink-500 dark:border-violet-900 dark:bg-[#12101c] dark:focus:border-violet-500";

function StarRating({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-amber-400" aria-label={`${rating.toFixed(1)} trên 5 sao`}>
      <Star className="h-4 w-4 fill-current" />
      <strong className="text-sm text-zinc-800 dark:text-zinc-100">{rating.toFixed(1)}</strong>
    </span>
  );
}

function FeedbackCard({
  item,
  onImage,
}: {
  item: CustomerFeedback;
  onImage: (url: string) => void;
}) {
  return (
    <article className="rounded-2xl border border-pink-100 bg-white p-4 dark:border-violet-900/50 dark:bg-white/[0.03]">
      <div className="flex items-start justify-between gap-2">
        <div><h4 className="text-xs font-extrabold">{item.name}</h4><p className="mt-1 text-[9px] text-zinc-500">{item.service}</p></div>
        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-500">{item.stars ?? 5}<Star className="h-3 w-3 fill-current" /></span>
      </div>
      <p className="mt-3 text-xs leading-5 text-zinc-600 dark:text-zinc-300">“{item.quote}”</p>
      {item.imageUrl && <button type="button" onClick={() => onImage(item.imageUrl ?? "")} className="mt-3 block w-full overflow-hidden rounded-xl"><img src={item.imageUrl} alt={`Bill/kết quả của ${item.name}`} className="max-h-52 w-full object-cover" loading="lazy" /></button>}
    </article>
  );
}

export function StaffProfileView({
  talent,
  staffFeedback = [],
  orders = [],
  onBack,
  onAdd,
  onMessage,
  onTip,
  onFeedback,
  canEditSections = [],
  onStaffLogin,
  onStaffLogout,
  onUpdateTalent,
  onUpdateTipAccount,
  onUpdatePresence,
  canPost = false,
  onOfflineAction,
  staffTipAccount,
  rankServices = [],
  onRankOrder,
  isAdmin = false,
  isStaffAuthenticated = false,
  memberName = "Khách Sachi",
  onPostsChange,
}: {
  talent: BookingTalent;
  staffFeedback?: CustomerFeedback[];
  orders?: StoreOrder[];
  onBack: () => void;
  onAdd: (talent: BookingTalent, servicePackage: ServicePackage, slot: string, note: string) => void;
  onMessage: (talent: BookingTalent) => void;
  onTip: (staffId: string) => void;
  onFeedback: (entry: Omit<CustomerFeedback, "id" | "approvalStatus"> & { orderId: string }) => void;
  canEditSections?: string[];
  onStaffLogin?: (talent: BookingTalent, accessKey: string) => boolean;
  onStaffLogout?: () => void;
  onUpdateTalent?: (talentId: string, patch: Partial<BookingTalent>) => void;
  onUpdateTipAccount?: (talentId: string, patch: Pick<ChatStaff, "bankId" | "accountNo" | "accountName">) => void;
  onUpdatePresence?: (talentId: string, status: PresenceStatus, customStatus: string) => void;
  canPost?: boolean;
  onOfflineAction?: (talent: BookingTalent) => void;
  staffTipAccount?: Pick<ChatStaff, "bankId" | "accountNo" | "accountName">;
  rankServices?: RankService[];
  onRankOrder?: (service: RankService) => void;
  isAdmin?: boolean;
  isStaffAuthenticated?: boolean;
  memberName?: string;
  onPostsChange?: (talentId: string, posts: ShopSocialPost[]) => void;
}) {
  const [selectedPackageId, setSelectedPackageId] = useState("");
  const [slot, setSlot] = useState("Tối 20h-23h");
  const [note, setNote] = useState("");
  const [filter, setFilter] = useState<"all" | "5" | "4" | "photo">("all");
  const [orderId, setOrderId] = useState("");
  const [reviewText, setReviewText] = useState("");
  const [reviewImage, setReviewImage] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [lightbox, setLightbox] = useState("");
  const [accessKeyInput, setAccessKeyInput] = useState("");
  const [accessError, setAccessError] = useState("");
  const [editing, setEditing] = useState(false);
  const [presenceMenuOpen, setPresenceMenuOpen] = useState(false);
  const [customStatusEditing, setCustomStatusEditing] = useState(false);
  const [draftAvatar, setDraftAvatar] = useState(talent.avatarUrl ?? "");
  const [draftBanner, setDraftBanner] = useState(talent.bannerUrl ?? "");
  const [draftAbout, setDraftAbout] = useState(talent.about ?? talent.bio);
  const [draftCustomStatus, setDraftCustomStatus] = useState(talent.customStatus ?? "");
  const [draftPackages, setDraftPackages] = useState(JSON.stringify(talent.packages ?? [], null, 2));
  const [draftPortfolioImages, setDraftPortfolioImages] = useState((talent.portfolioImages ?? []).join("\n"));
  const [draftPortfolioTitles, setDraftPortfolioTitles] = useState((talent.portfolio ?? []).join("\n"));
  const [draftBankId, setDraftBankId] = useState(staffTipAccount?.bankId ?? "");
  const [draftAccountNo, setDraftAccountNo] = useState(staffTipAccount?.accountNo ?? "");
  const [draftAccountName, setDraftAccountName] = useState(staffTipAccount?.accountName ?? "");
  const [rankFrom, setRankFrom] = useState("Bạc");
  const [rankTo, setRankTo] = useState("Vàng");
  const [selectedRankServiceId, setSelectedRankServiceId] = useState(rankServices[0]?.id ?? "");
  const [postText, setPostText] = useState("");
  const [postImageUrl, setPostImageUrl] = useState("");
  const [postError, setPostError] = useState("");
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const staffPosts = talent.posts ?? [];
  const presenceStatus = getPresenceStatus(talent);
  const canUpdatePresence = isAdmin || isStaffAuthenticated;
  const packages = talent.packages ?? [];
  const selectedPackage = packages.find((item) => item.name === selectedPackageId) ?? packages[0];
  const safeFeedback = (staffFeedback ?? []).filter((item) => item.staffId === talent.id && item.approvalStatus === "approved");
  const safeOrders = orders ?? [];
  const average = safeFeedback.length
    ? safeFeedback.reduce((sum, item) => sum + (item.stars ?? 5), 0) / safeFeedback.length
    : 0;
  const filteredFeedback = safeFeedback.filter((item) => {
    if (filter === "photo") return Boolean(item.imageUrl);
    if (filter === "all") return true;
    return (item.stars ?? 5) === Number(filter);
  });
  const completedOrders = safeOrders.filter((order) => getOrderStage(order.status) === 2 && (order.staffIds ?? []).includes(talent.id));
  const portfolio = [
    ...(talent.portfolioImages ?? []).map((imageUrl) => ({ imageUrl, title: "Mẫu portfolio" })),
    ...(talent.portfolio ?? []).filter((item) => !/^https?:\/\//i.test(item)).map((title) => ({ title, imageUrl: "" })),
  ];
  const uploadReviewImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 1_500_000) {
      setReviewError("Chọn ảnh hợp lệ có dung lượng tối đa 1.5 MB.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setReviewError("Không đọc được ảnh.");
        return;
      }
      setReviewImage(reader.result);
      setReviewError("");
    };
    reader.onerror = () => setReviewError("Không thể đọc tệp ảnh.");
    reader.readAsDataURL(file);
    event.target.value = "";
  };
  const uploadPostImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 700_000) {
      setPostError("Chọn ảnh hợp lệ có dung lượng tối đa 700 KB.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setPostError("Không đọc được ảnh.");
        return;
      }
      setPostImageUrl(reader.result);
      setPostError("");
    };
    reader.onerror = () => setPostError("Không thể đọc ảnh đã chọn.");
    reader.readAsDataURL(file);
    event.target.value = "";
  };
  const publishTalentPost = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isAdmin && !canPost) return;
    if (!postText.trim() && !postImageUrl.trim()) {
      setPostError("Nhập nội dung hoặc thêm ảnh trước khi đăng.");
      return;
    }
    const post: ShopSocialPost = {
      id: `talent-post-${Date.now().toString(36)}`,
      text: postText.trim(),
      imageUrls: postImageUrl.trim() ? [postImageUrl.trim()] : [],
      createdAt: new Date().toISOString(),
      likes: 0,
      likedBy: [],
      comments: [],
    };
    onPostsChange?.(talent.id, [post, ...staffPosts].slice(0, 30));
    setPostText("");
    setPostImageUrl("");
    setPostError("");
  };
  const updateTalentPosts = (
    postId: string,
    update: (post: ShopSocialPost) => ShopSocialPost,
  ) => onPostsChange?.(
    talent.id,
    staffPosts.map((post) => post.id === postId ? update(post) : post),
  );
  const toggleTalentPostLike = (post: ShopSocialPost) => {
    const viewer = `local-visitor-${talent.id}`;
    const liked = (post.likedBy ?? []).includes(viewer);
    updateTalentPosts(post.id, (current) => ({
      ...current,
      likes: Math.max(0, current.likes + (liked ? -1 : 1)),
      likedBy: liked
        ? (current.likedBy ?? []).filter((id) => id !== viewer)
        : [...(current.likedBy ?? []), viewer],
    }));
  };
  const addTalentPostComment = (post: ShopSocialPost) => {
    const text = (commentDrafts[post.id] ?? "").trim();
    if (!text) return;
    const comment: ShopPostComment = {
      id: `talent-comment-${Date.now().toString(36)}`,
      name: memberName.trim() || "Khách Sachi",
      text,
      createdAt: new Date().toISOString(),
    };
    updateTalentPosts(post.id, (current) => ({
      ...current,
      comments: [...(current.comments ?? []), comment],
    }));
    setCommentDrafts((current) => ({ ...current, [post.id]: "" }));
  };
  const submitReview = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const order = completedOrders.find((item) => item.id.toLowerCase() === orderId.trim().toLowerCase());
    if (!order) {
      setReviewError("Mã đơn không hợp lệ hoặc chưa hoàn thành với nhân viên này.");
      return;
    }
    if (safeFeedback.some((item) => item.orderId === order.id)) {
      setReviewError("Feedback cho mã đơn này đã được gửi.");
      return;
    }
    onFeedback({
      orderId: order.id,
      staffId: talent.id,
      name: order.discordName || "Khách Sachi",
      rank: "Khách hàng",
      service: order.items.join(", "),
      category: talent.type === "tarot" ? "tarot" : talent.type === "design" ? "design" : talent.type === "game" ? "rank" : "tarot",
      quote: reviewText.trim(),
      stars: 5,
      ...(reviewImage ? { imageUrl: reviewImage } : {}),
    });
    setOrderId("");
    setReviewText("");
    setReviewImage("");
    setReviewError("");
  };
  const achievements = (talent.achievements ?? talent.badges ?? []).filter(
    (item) => !/\b\d+\s+lượt đánh giá\b/i.test(item),
  );
  const editableSections = canEditSections ?? [];
  const rankSteps = Math.max(0, ["Đồng", "Bạc", "Vàng", "Bạch Kim", "Kim Cương", "Cao Thủ"].indexOf(rankTo) - ["Đồng", "Bạc", "Vàng", "Bạch Kim", "Kim Cương", "Cao Thủ"].indexOf(rankFrom));
  const selectedRankService = rankServices.find((service) => service.id === selectedRankServiceId) ?? rankServices[0];
  const submitProfileEdit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const assigned = new Set(editableSections);
    const patch: Partial<BookingTalent> = {};
    if (assigned.has("profile")) {
      patch.avatarUrl = draftAvatar.trim();
      patch.bannerUrl = draftBanner.trim();
      patch.about = draftAbout.trim();
      patch.bio = draftAbout.trim();
    }
    if (assigned.has("packages")) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(draftPackages);
      } catch {
        setAccessError("Bảng giá cần là JSON hợp lệ.");
        return;
      }
      if (!Array.isArray(parsed) || !parsed.every(isServicePackage)) {
        setAccessError("Mỗi gói cần tên, giá, mô tả và đơn vị hợp lệ.");
        return;
      }
      patch.packages = parsed;
    }
    if (assigned.has("portfolio")) {
      patch.portfolioImages = draftPortfolioImages.split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
      patch.portfolio = draftPortfolioTitles.split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
    }
    onUpdateTalent?.(talent.id, patch);
    if (assigned.has("tip")) {
      onUpdateTipAccount?.(talent.id, {
        bankId: draftBankId.trim(),
        accountNo: draftAccountNo.trim(),
        accountName: draftAccountName.trim(),
      });
    }
    setAccessError("");
    setEditing(false);
  };
  const savePresenceStatus = (status: PresenceStatus) => {
    onUpdatePresence?.(talent.id, status, talent.customStatus ?? "");
    setPresenceMenuOpen(false);
  };
  const saveCustomStatus = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onUpdatePresence?.(talent.id, presenceStatus, draftCustomStatus.trim());
    setCustomStatusEditing(false);
    setPresenceMenuOpen(false);
  };
  const notifyIfOffline = () => {
    if (presenceStatus === "offline") onOfflineAction?.(talent);
  };

  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto bg-[#fff9fc] text-zinc-900 dark:bg-[#131126] dark:text-zinc-100">
      <div className="mx-auto max-w-6xl px-3 pb-12 pt-4 sm:px-6 sm:pt-7">
        <button onClick={onBack} className="mb-4 inline-flex items-center gap-2 rounded-full border border-pink-200 bg-white px-4 py-2 text-xs font-bold text-pink-700 dark:border-violet-900 dark:bg-[#1a1725] dark:text-violet-200"><ArrowLeft className="h-4 w-4" /> Quay lại danh sách</button>
        <header className="relative overflow-hidden rounded-[2rem] border border-pink-200 bg-gradient-to-br from-pink-100 via-rose-50 to-violet-100 shadow-xl dark:border-violet-900/70 dark:from-[#30203e] dark:via-[#211a35] dark:to-[#19182d]">
          <div className="relative h-44 overflow-hidden bg-gradient-to-r from-pink-300 via-violet-300 to-sky-200 dark:from-violet-900 dark:via-purple-900 dark:to-indigo-950 sm:h-64">
            {talent.bannerUrl && <img src={talent.bannerUrl} alt={`Banner ${talent.name}`} className="h-full w-full object-cover" />}
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/5" />
            <span className="absolute right-4 top-4 rounded-full border border-white/40 bg-black/20 px-3 py-1 text-[10px] font-black text-white backdrop-blur">{talent.type.toUpperCase()} · SACHI CREATOR</span>
          </div>
          <div className="relative px-5 pb-6 sm:px-8">
            <div className="-mt-14 flex flex-wrap items-end gap-4 sm:-mt-16">
              <div className="relative flex h-28 w-28 shrink-0 items-center justify-center overflow-visible rounded-full border-[6px] border-white bg-pink-100 text-5xl shadow-xl dark:border-[#211a35] dark:bg-violet-950 sm:h-32 sm:w-32">
                <span className="h-full w-full overflow-hidden rounded-full">{talent.avatarUrl ? <img src={talent.avatarUrl} alt={talent.name} className="h-full w-full object-cover" /> : talent.avatarEmoji}</span>
                {canUpdatePresence ? <button type="button" onClick={() => setPresenceMenuOpen((value) => !value)} aria-label="Thay đổi trạng thái trực tuyến" title="Thay đổi trạng thái trực tuyến" className="absolute -bottom-0.5 -right-0.5 z-20 rounded-full ring-[3px] ring-white dark:ring-[#211a35]"><PresenceIndicator status={presenceStatus} className="h-7 w-7 border-2 border-white dark:border-[#211a35]" /></button> : <PresenceIndicator status={presenceStatus} className="absolute -bottom-0.5 -right-0.5 z-20 h-7 w-7 border-2 border-white shadow ring-[3px] ring-white dark:border-[#211a35] dark:ring-[#211a35]" />}
              </div>
              <div className="profile-status-bubble-wrap relative mb-2">
                <button type="button" disabled={!canUpdatePresence} onClick={() => { setDraftCustomStatus(talent.customStatus ?? ""); setCustomStatusEditing((value) => !value); }} className="profile-status-bubble max-w-[16rem] rounded-2xl border border-pink-100 bg-white px-4 py-3 text-left text-[10px] font-semibold text-pink-800 shadow-md disabled:cursor-default dark:border-violet-800/60 dark:bg-[#211b38] dark:text-violet-100">
                  {talent.customStatus?.trim() || "Đang mở lịch nhận khách ✨"}
                  {canUpdatePresence && <span className="ml-2 text-[8px] font-bold text-pink-500 dark:text-violet-300">SỬA</span>}
                </button>
                {customStatusEditing && canUpdatePresence && <form onSubmit={saveCustomStatus} className="absolute left-0 top-full z-20 mt-2 flex w-64 gap-2 rounded-2xl border border-pink-100 bg-white p-2 shadow-xl dark:border-violet-800 dark:bg-[#211b38]"><input autoFocus maxLength={80} value={draftCustomStatus} onChange={(event) => setDraftCustomStatus(event.target.value)} placeholder="Đặt trạng thái tùy chỉnh" className={`${fieldClass} min-w-0 flex-1`} /><button className="kawaii-button-primary px-3 py-2 text-[9px]">Lưu</button></form>}
              </div>
              <div className="min-w-[12rem] flex-1 pb-1"><div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-black sm:text-3xl">{talent.name}</h1><span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-3 py-1 text-[10px] font-bold text-zinc-700 dark:bg-white/5 dark:text-zinc-200"><PresenceIndicator status={presenceStatus} className="h-4 w-4" />{getPresenceLabel(presenceStatus)}</span></div><div className="mt-2 flex flex-wrap items-center gap-2">{safeFeedback.length > 0 && <><StarRating rating={average} /><span className="text-[10px] text-zinc-500">{safeFeedback.length} đánh giá</span></>}{(talent.badges ?? []).map((badge) => <span key={badge} className="rounded-full border border-pink-200 bg-white/70 px-2.5 py-1 text-[9px] font-bold text-pink-700 dark:border-violet-800 dark:bg-white/5 dark:text-violet-200">{badge}</span>)}</div></div>
            </div>
            <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_auto]">
              <div><h2 className="text-xs font-black uppercase tracking-widest text-pink-600 dark:text-violet-300">About me</h2><p className="mt-2 max-w-3xl text-sm leading-7 text-zinc-600 dark:text-zinc-300">{talent.about || talent.bio}</p><div className="mt-4 flex flex-wrap gap-2">{achievements.map((item) => <span key={item} className="inline-flex items-center gap-1 rounded-xl bg-white/75 px-3 py-2 text-[10px] font-bold dark:bg-white/5"><BadgeCheck className="h-3.5 w-3.5 text-pink-500" />{item}</span>)}</div>{(talent.socialLinks ?? []).length > 0 && <div className="mt-4 flex flex-wrap gap-2">{(talent.socialLinks ?? []).map((link) => <a key={`${link.label}-${link.url}`} href={link.url}  className="rounded-full border border-pink-200 bg-white/70 px-3 py-1.5 text-[10px] font-bold text-pink-700 dark:border-violet-800 dark:bg-white/5 dark:text-violet-200">{link.label}</a>)}</div>}</div>
              <div className="flex flex-wrap gap-2 lg:items-start"><button onClick={() => { notifyIfOffline(); onMessage(talent); }} className="inline-flex items-center gap-2 rounded-xl border border-pink-200 bg-white px-4 py-3 text-xs font-bold text-pink-700 dark:border-violet-800 dark:bg-white/5 dark:text-violet-200"><MessageCircle className="h-4 w-4" /> Nhắn riêng</button><button onClick={() => onTip(talent.staffId ?? "support")} className="inline-flex items-center gap-2 rounded-xl bg-rose-500 px-4 py-3 text-xs font-bold text-white"><Heart className="h-4 w-4" /> Gửi Tip</button></div>
            </div>
            {presenceMenuOpen && canUpdatePresence && <section aria-label="Thay đổi trạng thái trực tuyến" className="mt-4 max-w-md rounded-2xl border border-zinc-200 bg-white p-4 shadow-lg dark:border-zinc-700 dark:bg-[#171420]"><h2 className="text-xs font-extrabold">Thay đổi trạng thái trực tuyến</h2><div className="mt-3 space-y-2">{([["online", "Trực tuyến · Có thể nhận đơn"], ["busy", "Đang bận · Có kèo chạy khách"], ["offline", "Đang Off · Tạm nghỉ"]] as const).map(([status, label]) => <button key={status} type="button" onClick={() => savePresenceStatus(status)} className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-[10px] font-bold ${presenceStatus === status ? "border-pink-400 bg-pink-50 dark:border-violet-500 dark:bg-violet-950/20" : "border-zinc-100 dark:border-zinc-800"}`}><PresenceIndicator status={status} className="h-5 w-5" />{label}</button>)}</div><form onSubmit={saveCustomStatus} className="mt-3 flex gap-2"><input maxLength={80} value={draftCustomStatus} onChange={(event) => setDraftCustomStatus(event.target.value)} placeholder="Đặt trạng thái tùy chỉnh" className={`${fieldClass} min-w-0 flex-1`} /><button className="kawaii-button-primary px-3 py-2 text-[10px]">Lưu</button></form></section>}
            {onStaffLogin && !isStaffAuthenticated && talent.accessKey && <form onSubmit={(event) => { event.preventDefault(); if (onStaffLogin(talent, accessKeyInput)) { setAccessError(""); setAccessKeyInput(""); } else setAccessError("AccessKey sai."); }} className="mt-5 flex flex-wrap gap-2 rounded-2xl border border-dashed border-pink-200 bg-white/70 p-3 dark:border-violet-900 dark:bg-black/10"><input type="password" autoComplete="off" value={accessKeyInput} onChange={(event) => setAccessKeyInput(event.target.value)} placeholder="AccessKey nhân viên" className={`${fieldClass} min-w-[12rem] flex-1`} /><button className="rounded-xl bg-zinc-900 px-4 py-2 text-[10px] font-bold text-white dark:bg-violet-700">Đăng nhập nhân viên</button>{accessError && <p role="alert" className="w-full text-[10px] text-rose-600">{accessError}</p>}</form>}
            {editableSections.length > 0 && <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/10"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[10px] font-bold text-emerald-800 dark:text-emerald-200">Đã đăng nhập · quyền chỉ áp dụng hồ sơ này</p><div className="flex gap-2"><button onClick={() => setEditing((value) => !value)} className="rounded-lg bg-white px-3 py-2 text-[10px] font-bold text-emerald-800 dark:bg-white/10 dark:text-emerald-200">{editing ? "Đóng chỉnh sửa" : "Chỉnh sửa hồ sơ & bảng giá của tôi"}</button><button onClick={onStaffLogout} className="rounded-lg border border-emerald-300 px-3 py-2 text-[10px] font-bold dark:border-emerald-800">Đăng xuất</button></div></div>{editing && <form onSubmit={submitProfileEdit} className="mt-3 grid gap-3 sm:grid-cols-2">{editableSections.includes("profile") && <><label className="text-[10px] font-bold">URL Avatar<input value={draftAvatar} onChange={(event) => setDraftAvatar(event.target.value)} className={`${fieldClass} mt-1`} /></label><label className="text-[10px] font-bold">URL Banner<input value={draftBanner} onChange={(event) => setDraftBanner(event.target.value)} className={`${fieldClass} mt-1`} /></label><label className="text-[10px] font-bold sm:col-span-2">About me<textarea value={draftAbout} onChange={(event) => setDraftAbout(event.target.value)} rows={3} className={`${fieldClass} mt-1`} /></label></>}
              {editableSections.includes("packages") && <label className="text-[10px] font-bold sm:col-span-2">Bảng giá (JSON)<textarea value={draftPackages} onChange={(event) => setDraftPackages(event.target.value)} rows={7} className={`${fieldClass} mt-1 font-mono`} /></label>}
              {editableSections.includes("portfolio") && <><label className="text-[10px] font-bold">Ảnh portfolio · URL mỗi dòng<textarea value={draftPortfolioImages} onChange={(event) => setDraftPortfolioImages(event.target.value)} rows={4} className={`${fieldClass} mt-1`} /></label><label className="text-[10px] font-bold">Nhãn portfolio · mỗi dòng một mục<textarea value={draftPortfolioTitles} onChange={(event) => setDraftPortfolioTitles(event.target.value)} rows={4} className={`${fieldClass} mt-1`} /></label></>}
              {editableSections.includes("tip") && <><label className="text-[10px] font-bold">Bank ID<input value={draftBankId} onChange={(event) => setDraftBankId(event.target.value)} className={`${fieldClass} mt-1`} /></label><label className="text-[10px] font-bold">Số tài khoản<input value={draftAccountNo} onChange={(event) => setDraftAccountNo(event.target.value)} className={`${fieldClass} mt-1`} /></label><label className="text-[10px] font-bold sm:col-span-2">Tên chủ tài khoản<input value={draftAccountName} onChange={(event) => setDraftAccountName(event.target.value)} className={`${fieldClass} mt-1`} /></label></>}
              {accessError && <p role="alert" className="text-xs text-rose-600 sm:col-span-2">{accessError}</p>}<button className="kawaii-button-primary px-4 py-2.5 text-xs sm:col-span-2">Lưu thay đổi của tôi</button></form>}</div>}
          </div>
        </header>

        <section className="mt-6 rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[9px] font-black tracking-widest text-pink-600 dark:text-violet-300">CREATOR SOCIAL FEED</p><h2 className="mt-1 text-lg font-black">Bài viết & cập nhật</h2></div>{isStaffAuthenticated && !editableSections.length && <button onClick={onStaffLogout} className="rounded-lg border border-emerald-300 px-3 py-2 text-[10px] font-bold text-emerald-800 dark:border-emerald-800 dark:text-emerald-200">Đăng xuất nhân viên</button>}</div>
          {(isAdmin || canPost) && <form onSubmit={publishTalentPost} className="mt-4 space-y-3 rounded-2xl border border-dashed border-pink-200 bg-pink-50/50 p-4 dark:border-violet-900 dark:bg-white/[0.03]">
            <p className="text-[10px] font-extrabold">{isAdmin ? "Đăng bài với quyền Admin" : "Đăng bài trên hồ sơ nhân viên được gán"}</p>
            <textarea value={postText} onChange={(event) => setPostText(event.target.value)} rows={3} maxLength={1500} placeholder="Cập nhật lịch rảnh, khoe bill hoặc chia sẻ mẫu mới..." className={fieldClass} />
            <div className="grid gap-2 sm:grid-cols-[1fr_auto]"><input value={postImageUrl.startsWith("data:") ? "" : postImageUrl} onChange={(event) => { setPostImageUrl(event.target.value); setPostError(""); }} placeholder="Dán link ảnh (tùy chọn)" className={fieldClass} /><label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-pink-200 px-3 py-2 text-[10px] font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200"><Upload className="h-4 w-4" />Tải ảnh<input type="file" accept="image/*" className="sr-only" onChange={uploadPostImage} /></label></div>
            {postImageUrl && <img src={postImageUrl} alt="Ảnh bài viết xem trước" className="max-h-40 rounded-xl object-contain" />}
            {postError && <p role="alert" className="text-[10px] text-rose-600">{postError}</p>}
            <button className="kawaii-button-primary px-4 py-2.5 text-[10px]">Đăng bài</button>
          </form>}
          {staffPosts.length ? <div className="mt-4 space-y-3">{staffPosts.map((post) => {
            const liked = (post.likedBy ?? []).includes(`local-visitor-${talent.id}`);
            return <article key={post.id} className="rounded-2xl border border-zinc-100 p-4 dark:border-zinc-800">
              <header className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-pink-100 text-lg">{talent.avatarUrl ? <img src={talent.avatarUrl} alt="" className="h-full w-full object-cover" /> : talent.avatarEmoji}</span><div><p className="text-[10px] font-extrabold">{talent.name}</p><time dateTime={post.createdAt} className="text-[9px] text-zinc-500">{new Date(post.createdAt).toLocaleString("vi-VN")}</time></div></header>
              {post.text && <p className="mt-3 whitespace-pre-wrap text-xs leading-5">{post.text}</p>}
              {(post.imageUrls ?? []).map((imageUrl, index) => <button key={`${post.id}-${index}`} onClick={() => setLightbox(imageUrl)} className="mt-3 block max-h-80 overflow-hidden rounded-xl"><img src={imageUrl} alt={`Bài viết của ${talent.name}`} className="max-h-80 max-w-full object-contain" loading="lazy" /></button>)}
              <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-3 text-[9px] text-zinc-500 dark:border-zinc-800"><button onClick={() => toggleTalentPostLike(post)} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 font-bold ${liked ? "bg-rose-100 text-rose-600" : "bg-pink-50 text-pink-700 dark:bg-white/5 dark:text-violet-200"}`}><Heart className={`h-3.5 w-3.5 ${liked ? "fill-current" : ""}`} />{liked ? "Bỏ thích" : "Thả tim"} · {post.likes}</button><span>{(post.comments ?? []).length} bình luận</span></div>
              {(post.comments ?? []).map((comment) => <p key={comment.id} className="mt-2 rounded-lg bg-zinc-50 px-3 py-2 text-[10px] dark:bg-white/5"><strong>{comment.name}</strong><span className="ml-2 text-zinc-600 dark:text-zinc-300">{comment.text}</span></p>)}
              <div className="mt-2 flex gap-2"><input value={commentDrafts[post.id] ?? ""} onChange={(event) => setCommentDrafts((current) => ({ ...current, [post.id]: event.target.value }))} maxLength={500} placeholder="Viết bình luận..." className={`${fieldClass} min-w-0 flex-1`} /><button onClick={() => addTalentPostComment(post)} aria-label="Gửi bình luận" className="rounded-xl bg-pink-100 px-3 text-pink-700 dark:bg-violet-950/50 dark:text-violet-200"><MessageCircle className="h-4 w-4" /></button></div>
            </article>;
          })}</div> : <p className="mt-4 rounded-xl border border-dashed border-pink-200 p-5 text-center text-xs text-zinc-500 dark:border-violet-900">Chưa có bài viết trên hồ sơ này.</p>}
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <section className="rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]">
            {talent.type === "game" && selectedRankService && onRankOrder && <div className="mb-5 rounded-2xl border border-violet-200 bg-violet-50/70 p-4 dark:border-violet-900/60 dark:bg-violet-950/20"><p className="text-[9px] font-black tracking-widest text-violet-700 dark:text-violet-300">RANK CALCULATOR</p><h2 className="mt-1 text-sm font-black">Ước tính gói cày rank</h2>{rankServices.length > 1 && <select value={selectedRankService.id} onChange={(event) => setSelectedRankServiceId(event.target.value)} className={`${fieldClass} mt-3`}>{rankServices.map((service) => <option key={service.id} value={service.id}>{service.game} · {service.name}</option>)}</select>}<div className="mt-3 grid grid-cols-2 gap-2"><label className="text-[9px] font-bold">Rank hiện tại<select value={rankFrom} onChange={(event) => setRankFrom(event.target.value)} className={`${fieldClass} mt-1`}>{["Đồng", "Bạc", "Vàng", "Bạch Kim", "Kim Cương", "Cao Thủ"].map((rank) => <option key={rank}>{rank}</option>)}</select></label><label className="text-[9px] font-bold">Rank mong muốn<select value={rankTo} onChange={(event) => setRankTo(event.target.value)} className={`${fieldClass} mt-1`}>{["Đồng", "Bạc", "Vàng", "Bạch Kim", "Kim Cương", "Cao Thủ"].map((rank) => <option key={rank}>{rank}</option>)}</select></label></div>            <div className="mt-3 flex items-center justify-between gap-3 text-[10px]"><span>{rankSteps} bậc · dự kiến {Math.max(1, rankSteps * 2)} ngày</span><strong className="text-sm text-violet-700 dark:text-violet-200">{(selectedRankService.price * rankSteps).toLocaleString("vi-VN")}đ</strong></div><p className="mt-1 text-[9px] text-zinc-500">Ước tính theo đơn giá mẫu của {selectedRankService.game}; shop xác nhận trước khi thực hiện.</p><button disabled={rankSteps < 1} onClick={() => { notifyIfOffline(); onRankOrder({ ...selectedRankService, name: `${selectedRankService.name} · ${rankSteps} bậc`, price: selectedRankService.price * rankSteps, duration: `Ước tính ${Math.max(1, rankSteps * 2)} ngày` }); }} className="mt-3 w-full rounded-xl bg-violet-700 px-3 py-2.5 text-[10px] font-bold text-white disabled:opacity-50">Thêm gói cày này vào giỏ</button></div>}
            <div className="flex items-start justify-between gap-3"><div><p className="text-[9px] font-black tracking-widest text-pink-600 dark:text-violet-300">BOOKING MENU</p><h2 className="mt-1 text-lg font-black">Bảng giá & chọn lịch</h2></div><span className="rounded-full bg-pink-50 px-3 py-1.5 text-[9px] font-bold text-pink-700 dark:bg-violet-950/40 dark:text-violet-200"><Clock3 className="mr-1 inline h-3 w-3" />{talent.unit}</span></div>
            <p className="mt-2 text-xs leading-5 text-zinc-500">{talent.bio}</p>
            <div className="mt-4 space-y-2">{packages.map((item) => <label key={item.name} className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3 ${selectedPackage?.name === item.name ? "border-pink-400 bg-pink-50 dark:border-violet-700 dark:bg-violet-950/20" : "border-zinc-200 dark:border-zinc-700"}`}><input type="radio" name={`staff-package-${talent.id}`} checked={selectedPackage?.name === item.name} onChange={() => setSelectedPackageId(item.name)} className="mt-1 accent-pink-600" /><span className="min-w-0 flex-1"><strong className="block text-xs">{item.name} · {item.unit}</strong><span className="mt-1 block text-[10px] leading-4 text-zinc-500">{item.description}</span></span><span className="text-right"><strong className="block text-xs text-pink-600 dark:text-violet-300">{item.price.toLocaleString("vi-VN")}đ</strong>{item.originalPrice && item.originalPrice > item.price && <del className="text-[9px] text-zinc-400">{item.originalPrice.toLocaleString("vi-VN")}đ</del>}</span></label>)}</div>
            {packages.length === 0 && <EmptyState message="Chưa có gói dịch vụ. Hãy nhắn nhân viên để được tư vấn." />}
            <label className="mt-4 block text-[10px] font-bold">Khung giờ hẹn<select value={slot} onChange={(event) => setSlot(event.target.value)} className={`${fieldClass} mt-1.5`}><option>Sáng 9h-12h</option><option>Chiều 14h-17h</option><option>Tối 20h-23h</option></select></label>
            <label className="mt-3 block text-[10px] font-bold">Ghi chú / yêu cầu<textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={400} rows={3} placeholder="Mô tả brief hoặc yêu cầu, không nhập mật khẩu hay mã xác thực." className={`${fieldClass} mt-1.5`} /></label>
            <p className="mt-2 text-[9px] text-zinc-500">Yêu cầu ghi chú không nên chứa mật khẩu, mã 2FA hay thông tin thanh toán.</p>
            <div className="mt-4 grid grid-cols-2 gap-2"><button disabled={!selectedPackage} onClick={() => { if (selectedPackage) { notifyIfOffline(); onAdd(talent, selectedPackage, slot, note.trim()); } }} className="kawaii-button-primary inline-flex items-center justify-center gap-1.5 px-3 py-3 text-[10px]"><ShoppingCart className="h-4 w-4" /> Thêm vào giỏ</button><button disabled={!selectedPackage} onClick={() => { if (selectedPackage) { notifyIfOffline(); onAdd(talent, selectedPackage, slot, note.trim()); } }} className="kawaii-button-secondary px-3 py-3 text-[10px]">Đặt gói ngay</button></div>
          </section>

          <section className="rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]">
            <div className="flex items-end justify-between"><div><p className="text-[9px] font-black tracking-widest text-pink-600 dark:text-violet-300">PORTFOLIO</p><h2 className="mt-1 text-lg font-black">Ảnh mẫu & kết quả</h2></div><span className="text-[10px] text-zinc-500">{portfolio.length} mẫu</span></div>
            {portfolio.length ? <div className="mt-4 grid grid-cols-2 gap-3">{portfolio.map((item, index) => <button key={`${item.title}-${index}`} onClick={() => item.imageUrl && setLightbox(item.imageUrl)} className="group relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-pink-200 via-violet-200 to-sky-200 text-center text-xs font-bold text-violet-950 dark:from-violet-950 dark:via-fuchsia-950 dark:to-indigo-950 dark:text-violet-100">{item.imageUrl ? <img src={item.imageUrl} alt={item.title} className="h-full w-full object-cover transition group-hover:scale-105" /> : <span className="p-3">{item.title}</span>}</button>)}</div> : <div className="mt-4 rounded-2xl border border-dashed border-pink-200 p-8 text-center text-xs text-zinc-500 dark:border-violet-900">Portfolio sẽ sớm được cập nhật.</div>}
          </section>
        </div>

        <section className="mt-6 rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[9px] font-black tracking-widest text-pink-600 dark:text-violet-300">VERIFIED CUSTOMER NOTES</p><h2 className="mt-1 text-lg font-black">Feedback riêng · {talent.name}</h2></div><StarRating rating={average} /></div>
          <div className="mt-4 flex flex-wrap gap-2">{([["all", "Tất cả"], ["5", "5 sao"], ["4", "4 sao"], ["photo", "Có ảnh"]] as const).map(([key, label]) => <button key={key} onClick={() => setFilter(key)} className={`rounded-full px-3 py-2 text-[10px] font-bold ${filter === key ? "bg-pink-600 text-white dark:bg-violet-600" : "bg-pink-50 text-pink-800 dark:bg-white/5 dark:text-violet-200"}`}>{label}</button>)}</div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">{filteredFeedback.map((item) => <FeedbackCard key={item.id ?? item.orderId ?? item.name} item={item} onImage={setLightbox} />)}</div>
          {filteredFeedback.length === 0 && <p className="mt-4 text-xs text-zinc-500">Chưa có đánh giá được duyệt cho hồ sơ này.</p>}
          <form onSubmit={submitReview} className="mt-5 grid gap-3 rounded-2xl border border-pink-100 bg-pink-50/50 p-4 dark:border-violet-900/50 dark:bg-white/[0.03] sm:grid-cols-2">
            <h3 className="text-sm font-extrabold sm:col-span-2">Gửi feedback sau đơn hoàn thành</h3>
            <select required value={orderId} onChange={(event) => setOrderId(event.target.value)} className={fieldClass}><option value="">Chọn đơn đã hoàn thành</option>{completedOrders.map((order) => <option key={order.id} value={order.id}>{order.id} · {order.items.join(", ")}</option>)}</select>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-pink-300 px-3 py-2 text-xs font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200"><Upload className="h-4 w-4" />{reviewImage ? "Đã chọn ảnh" : "Tải ảnh bill / kết quả"}<input type="file" accept="image/*" className="sr-only" onChange={uploadReviewImage} /></label>
            <textarea required minLength={8} value={reviewText} onChange={(event) => setReviewText(event.target.value)} rows={3} placeholder="Chia sẻ trải nghiệm" className={`${fieldClass} sm:col-span-2`} />
            {reviewError && <p role="alert" className="text-xs text-rose-600 sm:col-span-2">{reviewError}</p>}
            <button disabled={completedOrders.length === 0} className="rounded-xl bg-pink-600 px-4 py-3 text-xs font-bold text-white disabled:opacity-50 dark:bg-violet-600 sm:col-span-2">Gửi Admin duyệt</button>
            {completedOrders.length === 0 && <p className="text-[9px] text-zinc-500 sm:col-span-2">Chỉ đơn gắn với đúng hồ sơ này và đã hoàn thành mới được dùng.</p>}
          </form>
        </section>
      </div>
      {lightbox && <div role="dialog" aria-modal="true" aria-label="Xem ảnh phóng to" className="fixed inset-0 z-[140] flex items-center justify-center bg-black/85 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setLightbox(""); }}><button onClick={() => setLightbox("")} className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white" aria-label="Đóng ảnh"><X className="h-5 w-5" /></button><img src={lightbox} alt="Ảnh portfolio / feedback phóng to" className="max-h-[90vh] max-w-full rounded-xl object-contain" /></div>}
    </div>
  );
}

type DetailVariant = {
  id: string;
  name: string;
  price: number;
  originalPrice: number;
  status?: string;
  originalUsd?: number;
};

function toDetailVariants(product: CatalogProduct): DetailVariant[] {
  if (product.variants?.length) return product.variants;
  if (product.decorOptions?.length) {
    return product.decorOptions.map((option) => ({
      id: option.id,
      name: option.label,
      price: option.price,
      originalPrice: option.originalPrice,
      originalUsd: option.originalUsd,
    }));
  }
  return [{ id: product.id, name: product.tag || "Mặc định", price: product.price, originalPrice: product.originalPrice, status: product.stock > 0 ? "Giao ngay" : "Hết hàng" }];
}

function variantStatus(variant: DetailVariant, product: CatalogProduct) {
  return variant.status || (product.stock > 0 ? "Giao ngay" : "Hết hàng");
}

function isServicePackage(value: unknown): value is ServicePackage {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<ServicePackage>;
  return (
    typeof candidate.name === "string" &&
    typeof candidate.price === "number" &&
    Number.isFinite(candidate.price) &&
    typeof candidate.description === "string" &&
    typeof candidate.unit === "string" &&
    (candidate.originalPrice === undefined || (
      typeof candidate.originalPrice === "number" &&
      Number.isFinite(candidate.originalPrice)
    ))
  );
}

export function ProductDetailView({
  product,
  feedback = [],
  orders = [],
  faqs = [],
  relatedProducts = [],
  saleTime,
  onBack,
  onAdd,
  onBuyNow,
  onFeedback,
  onSelectRelated,
  adminUnlocked = false,
  onAdminEdit,
}: {
  product: CatalogProduct;
  feedback?: CustomerFeedback[];
  orders?: StoreOrder[];
  faqs?: StoreFaq[];
  relatedProducts?: CatalogProduct[];
  saleTime: string;
  onBack: () => void;
  onAdd: (product: CatalogProduct, quantity: number, note: string) => void;
  onBuyNow: (product: CatalogProduct, quantity: number, note: string) => void;
  onFeedback: (entry: Omit<CustomerFeedback, "id" | "approvalStatus"> & { orderId: string }) => void;
  onSelectRelated: (product: CatalogProduct) => void;
  adminUnlocked?: boolean;
  onAdminEdit?: () => void;
}) {
  const variants = toDetailVariants(product);
  const [variantId, setVariantId] = useState(variants[0]?.id ?? product.id);
  const [quantity, setQuantity] = useState(product.detailKind === "buff" ? 1000 : 1);
  const [note, setNote] = useState("");
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [detailTab, setDetailTab] = useState<"description" | "automation" | "faq" | "reviews">("description");
  const [reviewFilter, setReviewFilter] = useState<"all" | "5" | "4" | "photo">("all");
  const [reviewOrderId, setReviewOrderId] = useState("");
  const [reviewText, setReviewText] = useState("");
  const [reviewImage, setReviewImage] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [lightbox, setLightbox] = useState("");
  const [notice, setNotice] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [profileName, setProfileName] = useState("Sachi Member");
  const [profileBio, setProfileBio] = useState("☁️ collecting little moments");
  const [profileBadge, setProfileBadge] = useState("☁️");
  const [profileAvatar, setProfileAvatar] = useState("");
  const selectedVariant = variants.find((variant) => variant.id === variantId) ?? variants[0];
  const safeFeedback = (feedback ?? []).filter((item) => item.productId === product.id && item.approvalStatus === "approved");
  const safeOrders = orders ?? [];
  const related = (relatedProducts ?? []).filter((item) => item.id !== product.id && item.category === product.category).slice(0, 4);
  const reviewOrders = safeOrders.filter((order) => getOrderStage(order.status) === 2 && (order.productIds ?? []).includes(product.id));
  const average = safeFeedback.length ? safeFeedback.reduce((sum, item) => sum + (item.stars ?? 5), 0) / safeFeedback.length : 0;
  const counts = [5, 4, 3, 2, 1].map((stars) => safeFeedback.filter((item) => (item.stars ?? 5) === stars).length);
  const filteredFeedback = safeFeedback.filter((item) => {
    if (reviewFilter === "photo") return Boolean(item.imageUrl);
    return reviewFilter === "all" || (item.stars ?? 5) === Number(reviewFilter);
  });
  if (!selectedVariant) return null;
  const isBuff = product.detailKind === "buff";
  const cappedQuantity = isBuff ? Math.min(10000, Math.max(100, quantity)) : Math.min(Math.max(1, quantity), Math.max(product.stock, 1));
  const baseSubtotal = isBuff ? Math.round((selectedVariant.price * cappedQuantity) / 1000) : selectedVariant.price * cappedQuantity;
  const bulkRate = product.category === "accounts" ? (cappedQuantity >= 10 ? 0.1 : cappedQuantity >= 5 ? 0.05 : 0) : 0;
  const discount = Math.round(baseSubtotal * bulkRate);
  const total = Math.max(0, baseSubtotal - discount);
  const originalTotal = isBuff ? Math.round((selectedVariant.originalPrice * cappedQuantity) / 1000) : selectedVariant.originalPrice * cappedQuantity;
  const productFaqs = product.faqs?.length ? product.faqs : faqs ?? [];
  const description = product.longDescription || product.description;
  const prices = variants.map((variant) => variant.price);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const discountPercent = product.originalPrice > product.price
    ? Math.round((1 - product.price / product.originalPrice) * 100)
    : 0;
  const selectedDiscountPercent = selectedVariant.originalPrice > selectedVariant.price
    ? Math.round((1 - selectedVariant.price / selectedVariant.originalPrice) * 100)
    : discountPercent;
  const content = {
    product: {
      ...product,
      id: `${product.inventoryId ?? product.id}::${selectedVariant.id}`,
      inventoryId: product.inventoryId ?? product.id,
      reviewProductId: product.reviewProductId ?? product.id,
      price: isBuff ? total : selectedVariant.price,
      originalPrice: isBuff ? originalTotal : selectedVariant.originalPrice,
      name: isBuff
        ? `${product.name} · ${cappedQuantity.toLocaleString("vi-VN")} lượt`
        : product.name,
    },
    quantity: isBuff ? 1 : cappedQuantity,
    note: note.trim(),
  };
  const sendReview = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const order = reviewOrders.find((item) => item.id.toLowerCase() === reviewOrderId.trim().toLowerCase());
    if (!order) {
      setReviewError("Mã đơn không hợp lệ hoặc chưa hoàn thành cho sản phẩm này.");
      return;
    }
    if (safeFeedback.some((item) => item.orderId === order.id)) {
      setReviewError("Bạn đã gửi Feedback cho đơn này.");
      return;
    }
    onFeedback({
      orderId: order.id,
      productId: product.id,
      name: order.discordName || "Khách Sachi",
      rank: "Khách hàng",
      service: product.name,
      category: product.category === "accounts" || product.category === "discord" || product.category === "nitro" || product.category === "premium" ? "digital" : product.category === "events" ? "rank" : "digital",
      quote: reviewText.trim(),
      stars: 5,
      ...(reviewImage ? { imageUrl: reviewImage } : {}),
    });
    setReviewOrderId("");
    setReviewText("");
    setReviewImage("");
    setReviewError("");
  };
  const uploadReviewImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 1_500_000) {
      setReviewError("Chọn ảnh hợp lệ có dung lượng tối đa 1.5 MB.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setReviewError("Không đọc được ảnh.");
        return;
      }
      setReviewImage(reader.result);
      setReviewError("");
    };
    reader.onerror = () => setReviewError("Không thể đọc tệp ảnh.");
    reader.readAsDataURL(file);
    event.target.value = "";
  };
  const handleOrder = (buyNow: boolean) => {
    if (product.stock <= 0) {
      setNotice("Sản phẩm hiện hết hàng.");
      return;
    }
    if (isBuff && !note.trim()) {
      setNotice("Vui lòng nhập đường dẫn nội dung công khai cần tăng tương tác.");
      return;
    }
    if (note.length > 400) {
      setNotice("Ghi chú tối đa 400 ký tự.");
      return;
    }
    const callback = buyNow ? onBuyNow : onAdd;
    callback(content.product, content.quantity, content.note);
    setNotice("");
  };
  const purchaseDecorOption = (variant: DetailVariant) => {
    onAdd({
      ...product,
      id: `${product.id}::${variant.id}`,
      inventoryId: product.id,
      reviewProductId: product.id,
      price: variant.price,
      originalPrice: variant.originalPrice,
      name: `${product.name} · ${variant.name}`,
    }, 1, "");
    setPreviewOpen(false);
  };

  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto bg-[#fff9fc] text-zinc-900 dark:bg-[#131126] dark:text-zinc-100">
      <div className="mx-auto max-w-6xl px-3 pb-12 pt-4 sm:px-6 sm:pt-7">
        <button onClick={onBack} className="mb-4 inline-flex items-center gap-2 rounded-full border border-pink-200 bg-white px-4 py-2 text-xs font-bold text-pink-700 dark:border-violet-900 dark:bg-[#1a1725] dark:text-violet-200"><ArrowLeft className="h-4 w-4" /> Quay lại cửa hàng</button>
        <section className="relative flex min-h-64 items-center justify-center overflow-hidden rounded-3xl bg-gradient-to-br from-pink-100 via-violet-100 to-sky-100 shadow-xl dark:from-violet-950/60 dark:via-[#20172f] dark:to-indigo-950">
            {product.imageUrl ? <img src={product.imageUrl} alt={product.name} className="absolute inset-0 h-full w-full object-cover" /> : <span className="text-8xl">{product.emoji}</span>}
            <span className="absolute left-3 top-3 rounded-full bg-black/50 px-3 py-1.5 text-[9px] font-black text-white">{product.tag}</span>
            <span className="absolute right-3 top-3 rounded-full bg-emerald-500 px-3 py-1.5 text-[9px] font-black text-white">{product.stock > 0 ? "Giao ngay" : "Hết hàng"}</span>
            <span className="absolute right-3 top-14 flex h-16 w-16 rotate-6 items-center justify-center rounded-full border-2 border-white bg-rose-500 text-center text-[10px] font-black leading-4 text-white shadow-lg">{selectedDiscountPercent || 35}%<br />OFF</span>
            {product.decorType && <button onClick={() => setPreviewOpen(true)} className="absolute bottom-3 right-3 rounded-xl bg-white/90 px-3 py-2 text-[10px] font-bold text-violet-800 shadow">Ướm thử Discord profile</button>}
        </section>

        <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725] lg:col-span-7">
            <div className="flex flex-wrap gap-2">
              {["Chính hãng", "Tự động 24/7", "Bán chạy", "VIP Premium"].map((badge) => <span key={badge} className="rounded-full border border-pink-100 bg-pink-50 px-2.5 py-1 text-[9px] font-bold text-pink-700 dark:border-violet-800 dark:bg-violet-950/30 dark:text-violet-200">{badge}</span>)}
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[9px] font-bold text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-200"><Check className="mr-1 inline h-3 w-3" />{product.stock > 0 ? `${product.stock} còn hàng` : "Hết hàng"}</span>
            </div>
            <div className="mt-3 flex flex-wrap items-start justify-between gap-2"><h1 className="text-2xl font-black uppercase leading-tight sm:text-3xl">{product.name}</h1>{adminUnlocked && onAdminEdit && <button onClick={onAdminEdit} className="kawaii-button-secondary inline-flex shrink-0 items-center gap-1.5 px-3 py-2 text-[9px]"><Settings2 className="h-3.5 w-3.5" /> Sửa thông tin</button>}</div>
            <p className="mt-1 text-[10px] text-zinc-500">{product.description} · Cập nhật {product.updatedAt || "chưa ghi ngày"}</p>
            <p className="mt-2 text-sm font-extrabold text-pink-700 dark:text-violet-200">Giá từ {minPrice.toLocaleString("vi-VN")}đ{maxPrice !== minPrice ? ` - ${maxPrice.toLocaleString("vi-VN")}đ` : ""}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3"><StarRating rating={average} /><span className="text-[10px] text-zinc-500">5.0 · {safeFeedback.length} đánh giá · {(product.soldCount ?? 0).toLocaleString("vi-VN")} đã bán · 6 đang xem · ⚡ 99.8% thành công</span></div>
            <div className="mt-4 rounded-2xl bg-gradient-to-r from-rose-500 to-pink-500 p-3 text-white shadow-md shadow-pink-300/30"><p className="text-[10px] font-black tracking-widest">⚡ FLASH SALE ĐANG DIỄN RA</p><div className="mt-2 flex items-center gap-2"><span className="rounded-lg bg-white/20 px-3 py-2 text-lg font-black">{saleTime.split(":")[0] ?? "00"}</span><span className="text-lg font-black">:</span><span className="rounded-lg bg-white/20 px-3 py-2 text-lg font-black">{saleTime.split(":")[1] ?? "00"}</span><span className="text-lg font-black">:</span><span className="rounded-lg bg-white/20 px-3 py-2 text-lg font-black">{saleTime.split(":")[2] ?? "00"}</span></div></div>
            <nav aria-label="Thông tin sản phẩm" className="mt-5 grid grid-cols-2 gap-1 rounded-2xl bg-pink-50 p-1 dark:bg-white/5 sm:grid-cols-4">
              {([["description", "Mô tả chi tiết"], ["automation", "Hệ thống tự động"], ["faq", "Câu hỏi FAQ"], ["reviews", "Đánh giá"]] as const).map(([id, label]) => <button key={id} type="button" aria-pressed={detailTab === id} onClick={() => { setDetailTab(id); document.getElementById(`detail-tab-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }); }} className={`rounded-xl px-2 py-2 text-[9px] font-extrabold ${detailTab === id ? "bg-white text-pink-700 shadow dark:bg-[#29213c] dark:text-violet-200" : "text-zinc-500"}`}>{label}</button>)}
            </nav>
            <div className="mt-3 min-h-24 rounded-2xl border border-pink-100 p-4 text-xs leading-6 dark:border-violet-900/50">
              {detailTab === "description" && <p className="whitespace-pre-line text-zinc-600 dark:text-zinc-300">{product.overview || product.description}</p>}
              {detailTab === "automation" && <div><p className="font-bold">Quy trình xử lý đơn</p><p className="mt-1 text-zinc-600 dark:text-zinc-300">Đơn được ghi nhận sau khi thanh toán, shop kiểm tra thông tin và xác nhận trạng thái trước khi giao. Không nhập mật khẩu hoặc mã OTP.</p></div>}
              {detailTab === "faq" && <div>{productFaqs.length ? productFaqs.slice(0, 2).map((faq) => <p key={faq.question}><strong>{faq.question}</strong><span className="ml-1 text-zinc-500">{faq.answer}</span></p>) : <p className="text-zinc-500">Chưa có câu hỏi thường gặp.</p>}</div>}
              {detailTab === "reviews" && <div><p className="font-bold">★★★★★ {average.toFixed(1)} · {safeFeedback.length} đánh giá</p><p className="mt-1 text-zinc-500">Xem feedback đã duyệt và gửi đánh giá ở phần bên dưới.</p></div>}
            </div>
          </div>

          <aside className="rounded-3xl border border-pink-200 bg-white p-5 shadow-lg shadow-pink-100/50 dark:border-violet-900/50 dark:bg-[#1a1725] lg:col-span-5">
            <h2 className="text-center text-xs font-black tracking-widest text-pink-700 dark:text-violet-200">✦ CHỌN GÓI DỊCH VỤ / SELECT PACKAGE ✧</h2>
            <div className="mt-4 space-y-2">{variants.map((variant, index) => {
              const saving = variant.originalPrice > variant.price ? Math.round((1 - variant.price / variant.originalPrice) * 100) : 0;
              const badge = variant.id === selectedVariant.id ? "VIP SELECTED" : index === variants.length - 1 ? "Ultra VIP" : saving >= 25 ? "Best Value" : saving > 0 ? "Tiết kiệm" : variant.name;
              return <button key={variant.id} type="button" role="radio" aria-checked={selectedVariant.id === variant.id} onClick={() => setVariantId(variant.id)} className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left ${selectedVariant.id === variant.id ? "border-pink-500 bg-pink-50 dark:border-violet-500 dark:bg-violet-950/20" : "border-zinc-200 dark:border-zinc-700"}`}>
                <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${selectedVariant.id === variant.id ? "border-pink-500" : "border-zinc-400"}`}>{selectedVariant.id === variant.id && <span className="h-2 w-2 rounded-full bg-pink-500" />}</span>
                <span className="min-w-0 flex-1"><strong className="block text-[10px]">{variant.name}</strong><span className="mt-1 flex items-center gap-2"><strong className="text-xs text-pink-600 dark:text-violet-300">{variant.price.toLocaleString("vi-VN")}đ</strong><del className="text-[9px] text-zinc-400">{variant.originalPrice.toLocaleString("vi-VN")}đ</del></span></span>
                <span className="rounded-full bg-rose-100 px-2 py-1 text-[8px] font-black text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">{badge}</span>
              </button>;
            })}</div>
            {product.decorOptions?.length === 3 && <div className="mt-2 flex flex-wrap gap-1">{product.decorOptions.map((option) => <span key={option.id} className="rounded-full bg-violet-50 px-2 py-1 text-[8px] font-bold text-violet-700 dark:bg-violet-950/30 dark:text-violet-200">{option.label}</span>)}</div>}
            <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/80 p-3 dark:border-amber-900/50 dark:bg-amber-950/20"><p className="text-[10px] font-extrabold"><ShieldCheck className="mr-1 inline h-3.5 w-3.5" />Lưu ý khi sử dụng</p><p className="mt-1 text-[10px] leading-5 text-amber-900 dark:text-amber-200">{product.usageNotes || product.warranty}. Không chia sẻ mật khẩu hoặc mã xác thực qua biểu mẫu.</p></div>
            <label className="mt-3 block text-[10px] font-bold">{isBuff ? "Link bài viết công khai" : "Link bài viết / UID Game / ID Discord nhận"}<textarea required={isBuff} value={note} onChange={(event) => { setNote(event.target.value); setNotice(""); }} maxLength={400} rows={2} placeholder={isBuff ? "Dán link công khai cần tăng tương tác" : "Nhập thông tin nhận hàng, không nhập mật khẩu/OTP"} className={`${fieldClass} mt-1.5`} /></label>
            <div className="mt-3 flex items-center justify-between gap-2"><span className="text-[9px] font-bold">Số lượng</span><div className="flex items-center gap-3 rounded-full border border-pink-200 px-3 py-1.5"><button aria-label="Giảm số lượng" onClick={() => setQuantity((value) => Math.max(isBuff ? 100 : 1, value - (isBuff ? 100 : 1)))}><Minus className="h-3.5 w-3.5" /></button><input type="number" min={isBuff ? 100 : 1} max={isBuff ? 10000 : Math.max(product.stock, 1)} step={isBuff ? 100 : 1} value={cappedQuantity} onChange={(event) => setQuantity(Number(event.target.value) || (isBuff ? 100 : 1))} className="w-12 bg-transparent text-center text-xs font-bold outline-none" /><button aria-label="Tăng số lượng" onClick={() => setQuantity((value) => Math.min(isBuff ? 10000 : Math.max(product.stock, 1), value + (isBuff ? 100 : 1)))}><Plus className="h-3.5 w-3.5" /></button></div><strong className="text-sm font-black text-pink-600 dark:text-violet-300">{total.toLocaleString("vi-VN")}đ</strong></div>
            {discount > 0 && <p className="text-right text-[9px] text-emerald-600">Tiết kiệm {discount.toLocaleString("vi-VN")}đ</p>}
            <div className="mt-3 grid gap-2 sm:grid-cols-2"><button disabled={product.stock <= 0} onClick={() => handleOrder(true)} className="kawaii-button-primary px-3 py-3 text-[10px]">MUA NGAY ⚡</button><button disabled={product.stock <= 0} onClick={() => handleOrder(false)} className="kawaii-button-secondary px-3 py-3 text-[10px]">THÊM VÀO GIỎ 🛒</button></div>
            {notice && <p role="alert" className="mt-2 text-[10px] font-bold text-rose-600">{notice}</p>}
            <p className="mt-3 text-center text-[8px] font-semibold text-zinc-500">1. Chọn gói → 2. Nhập thông tin → 3. Thanh toán → 4. Nhận ngay ⚡</p>
          </aside>
        </section>

        <section className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div id="detail-tab-description" className="space-y-5 scroll-mt-6">
            <article className="rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]"><h2 className="text-base font-black">Giới thiệu tổng quan</h2><p className="mt-3 whitespace-pre-line text-xs leading-6 text-zinc-600 dark:text-zinc-300">{product.overview || product.description}</p></article>
            <article className="rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]"><div className="flex items-center justify-between"><h2 className="text-base font-black">Mô tả chi tiết</h2><button onClick={() => setDescriptionExpanded((value) => !value)} className="text-[10px] font-bold text-pink-600 dark:text-violet-300">{descriptionExpanded ? "Thu gọn" : "Xem thêm"}</button></div><p className={`mt-3 whitespace-pre-line text-xs leading-6 text-zinc-600 dark:text-zinc-300 ${descriptionExpanded ? "" : "line-clamp-4"}`}>{description}</p></article>
            <article id="detail-tab-faq" className="scroll-mt-6 rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]"><h2 className="text-base font-black">Câu hỏi thường gặp</h2>{productFaqs.length ? <div className="mt-3 space-y-2">{productFaqs.map((faq, index) => <details key={`${faq.question}-${index}`} className="rounded-xl border border-zinc-100 p-3 dark:border-zinc-800"><summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-bold">{faq.question}<ChevronDown className="h-4 w-4" /></summary><p className="mt-2 text-[10px] leading-5 text-zinc-500">{faq.answer}</p></details>)}</div> : <p className="mt-2 text-xs text-zinc-500">Chưa có câu hỏi thường gặp.</p>}</article>
            <article className="rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]"><h2 className="text-base font-black">Hướng dẫn nhận hàng</h2><ol className="mt-4 grid gap-3 sm:grid-cols-2">{["Đặt hàng & thanh toán", "Shop xử lý đơn", "Nhận sản phẩm", "Bảo hành & hỗ trợ"].map((item, index) => <li key={item} className="flex items-center gap-3 rounded-xl bg-pink-50/70 p-3 dark:bg-white/5"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-pink-600 text-xs font-black text-white dark:bg-violet-600">{index + 1}</span><span className="text-xs font-bold">{item}</span></li>)}</ol><p className="mt-3 text-[9px] text-zinc-500">Các bước trong prototype chỉ mô phỏng; xác nhận đơn thật cần hệ thống phía máy chủ.</p></article>
            <article id="detail-tab-automation" className="scroll-mt-6 rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]"><h2 className="text-base font-black">Hệ thống tự động</h2><p className="mt-3 text-xs leading-6 text-zinc-600 dark:text-zinc-300">Đơn hàng được ghi nhận, kiểm tra thông tin và cập nhật trạng thái trong trang đơn hàng. Việc giao dịch thật cần xác minh thủ công; không có thông tin đăng nhập hay OTP nào được yêu cầu ở đây.</p></article>
          </div>
          <article id="detail-tab-reviews" className="scroll-mt-6 rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]">
            <div className="flex items-start justify-between gap-3"><div><p className="text-[9px] font-black tracking-widest text-pink-600 dark:text-violet-300">PRODUCT REVIEWS</p><h2 className="mt-1 text-base font-black">Đánh giá sản phẩm</h2></div><StarRating rating={average} /></div>
            <p className="mt-1 text-[9px] text-zinc-500">{safeFeedback.length} đánh giá đã duyệt</p>
            <div className="mt-4 space-y-1.5">{counts.map((count, index) => { const stars = 5 - index; const width = safeFeedback.length ? `${(count / safeFeedback.length) * 100}%` : "0%"; return <div key={stars} className="flex items-center gap-2 text-[9px]"><span className="w-8">{stars} sao</span><div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-100 dark:bg-white/10"><div className="h-full rounded-full bg-amber-400" style={{ width }} /></div><span className="w-5 text-right text-zinc-500">{count}</span></div>; })}</div>
            <div className="mt-4 flex flex-wrap gap-1.5">{([["all", "Tất cả"], ["5", "5 sao"], ["4", "4 sao"], ["photo", "Có ảnh"]] as const).map(([key, label]) => <button key={key} onClick={() => setReviewFilter(key)} className={`rounded-full px-2.5 py-1.5 text-[9px] font-bold ${reviewFilter === key ? "bg-pink-600 text-white dark:bg-violet-600" : "bg-pink-50 text-pink-800 dark:bg-white/5 dark:text-violet-200"}`}>{label}</button>)}</div>
            <div className="mt-3 space-y-2">{filteredFeedback.map((item) => <FeedbackCard key={item.id ?? item.orderId ?? item.name} item={item} onImage={setLightbox} />)}</div>
            {filteredFeedback.length === 0 && <p className="mt-3 text-[10px] text-zinc-500">Chưa có đánh giá trong bộ lọc này.</p>}
            <form onSubmit={sendReview} className="mt-4 space-y-2 rounded-2xl border border-pink-100 bg-pink-50/50 p-3 dark:border-violet-900/50 dark:bg-white/[0.03]">
              <h3 className="text-xs font-extrabold">Viết đánh giá</h3>
              <select required value={reviewOrderId} onChange={(event) => setReviewOrderId(event.target.value)} className={fieldClass}><option value="">Chọn đơn hoàn thành có sản phẩm này</option>{reviewOrders.map((order) => <option key={order.id} value={order.id}>{order.id}</option>)}</select>
              <textarea required minLength={8} value={reviewText} onChange={(event) => setReviewText(event.target.value)} rows={3} placeholder="Chia sẻ nhận xét" className={fieldClass} />
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-pink-300 p-2 text-[10px] font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200"><Upload className="h-4 w-4" />{reviewImage ? "Đã chọn ảnh" : "Ảnh bill / kết quả tùy chọn"}<input type="file" accept="image/*" className="sr-only" onChange={uploadReviewImage} /></label>
              {reviewError && <p role="alert" className="text-[10px] text-rose-600">{reviewError}</p>}
              <button disabled={reviewOrders.length === 0} className="w-full rounded-xl bg-pink-600 py-2.5 text-[10px] font-bold text-white disabled:opacity-50 dark:bg-violet-600">Gửi Admin duyệt</button>
              {reviewOrders.length === 0 && <p className="text-[9px] text-zinc-500">Chỉ đơn đã hoàn thành có đúng sản phẩm này mới được gửi đánh giá.</p>}
            </form>
          </article>
        </section>
        {related.length > 0 && <section className="mt-6 rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]"><h2 className="text-base font-black">Sản phẩm liên quan</h2><div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{related.map((item) => <button key={item.id} onClick={() => onSelectRelated(item)} className="rounded-2xl border border-zinc-100 p-3 text-left dark:border-zinc-800"><span className="text-2xl">{item.emoji}</span><span className="mt-2 block text-[10px] font-bold">{item.name}</span><span className="mt-1 block text-xs font-black text-pink-600 dark:text-violet-300">{item.price.toLocaleString("vi-VN")}đ</span></button>)}</div></section>}
      </div>
      {lightbox && <div role="dialog" aria-modal="true" aria-label="Ảnh đánh giá phóng to" className="fixed inset-0 z-[140] flex items-center justify-center bg-black/85 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setLightbox(""); }}><button onClick={() => setLightbox("")} className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white" aria-label="Đóng ảnh"><X className="h-5 w-5" /></button><img src={lightbox} alt="Ảnh đánh giá phóng to" className="max-h-[90vh] max-w-full rounded-xl object-contain" /></div>}
      {previewOpen && <DecorPreviewModal product={product} variants={variants} name={profileName} bio={profileBio} badge={profileBadge} avatar={profileAvatar} onNameChange={setProfileName} onBioChange={setProfileBio} onBadgeChange={setProfileBadge} onAvatarChange={setProfileAvatar} onPurchase={purchaseDecorOption} onClose={() => setPreviewOpen(false)} />}
    </div>
  );
}

function DecorPreviewModal({
  product,
  variants,
  name,
  bio,
  badge,
  avatar,
  onNameChange,
  onBioChange,
  onBadgeChange,
  onAvatarChange,
  onPurchase,
  onClose,
}: {
  product: CatalogProduct;
  variants: DetailVariant[];
  name: string;
  bio: string;
  badge: string;
  avatar: string;
  onNameChange: (value: string) => void;
  onBioChange: (value: string) => void;
  onBadgeChange: (value: string) => void;
  onAvatarChange: (value: string) => void;
  onPurchase: (variant: DetailVariant) => void;
  onClose: () => void;
}) {
  const field =
    "w-full rounded-xl border border-white/10 bg-[#18191c] px-3 py-2 text-xs text-white outline-none focus:border-violet-400";
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ướm thử Discord profile"
      className="fixed inset-0 z-[130] flex items-center justify-center overflow-y-auto bg-black/70 p-3 sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="my-auto w-full max-w-2xl rounded-3xl bg-[#313338] p-4 text-white shadow-2xl sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-black">Ướm thử trên Discord Profile</h2>
            <p className="mt-1 text-[10px] text-white/60">Chỉnh hồ sơ mẫu để xem cách decor hiển thị.</p>
          </div>
          <button onClick={onClose} aria-label="Đóng preview" className="rounded-full p-2 hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-[1fr_0.9fr]">
          <div className={`overflow-hidden rounded-2xl border border-white/10 ${product.decorType === "profile-effect" ? "bg-gradient-to-br from-pink-500 via-violet-600 to-sky-500" : "bg-[#232428]"}`}>
            <div className="h-24 bg-gradient-to-r from-pink-400 via-violet-400 to-sky-300" />
            <div className="px-4 pb-4">
              <div className={`-mt-9 flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-pink-200 text-3xl ${product.decorType === "avatar-frame" ? "border-[5px] border-amber-300 ring-2 ring-pink-300" : "border-4 border-[#232428]"}`}>
                {avatar ? <img src={avatar} alt="Avatar xem trước" className="h-full w-full object-cover" /> : badge}
              </div>
              <h3 className="mt-2 font-black">{name || "Tên hiển thị"}</h3>
              <p className="text-[10px] text-white/70">{bio || "Tiểu sử Discord"}</p>
              {product.decorType === "nameplate" && <div className="mt-3 rounded-lg bg-gradient-to-r from-pink-300 to-violet-300 p-2 text-center text-xs font-black text-zinc-900">{product.name}</div>}
              <p className="mt-3 text-xs">{product.name} · {product.tag}</p>
            </div>
          </div>
          <div className="space-y-2">
            <input value={name} onChange={(event) => onNameChange(event.target.value)} maxLength={32} placeholder="Tên hiển thị" className={field} />
            <input value={avatar} onChange={(event) => onAvatarChange(event.target.value)} placeholder="URL ảnh đại diện (tùy chọn)" className={field} />
            <input value={badge} onChange={(event) => onBadgeChange(event.target.value)} maxLength={12} placeholder="Huy hiệu / emoji" className={field} />
            <textarea value={bio} onChange={(event) => onBioChange(event.target.value)} maxLength={120} rows={2} placeholder="Bio Discord" className={field} />
            <p className="pt-1 text-[9px] leading-4 text-white/60">Đây là hồ sơ Discord của bạn — decor sẽ hiển thị đúng như vậy. Mô phỏng giao diện, không kết nối tài khoản Discord.</p>
          </div>
        </div>
        <div className="mt-4 space-y-2">
          <p className="text-[10px] font-black uppercase tracking-wider text-white/60">Chọn gói</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {variants.map((variant) => {
              const saved = variant.originalPrice > variant.price
                ? Math.round((1 - variant.price / variant.originalPrice) * 100)
                : 0;
              return (
                <button key={variant.id} onClick={() => onPurchase(variant)} className="rounded-xl border border-white/10 bg-white/5 p-3 text-left hover:border-pink-300">
                  <span className="block text-[10px] font-bold">{variant.name}</span>
                  <strong className="mt-1 block text-sm text-pink-200">{variant.price.toLocaleString("vi-VN")}đ</strong>
                  <span className="flex flex-wrap items-center gap-1 text-[9px] text-white/50"><del>{variant.originalPrice.toLocaleString("vi-VN")}đ</del>{saved > 0 && <span>· Tiết kiệm {saved}%</span>}</span>
                </button>
              );
            })}
          </div>
        </div>
        {product.discordShopUrl && <a href={product.discordShopUrl}  className="mt-3 inline-block text-[9px] text-violet-200 underline">Tham chiếu Discord Shop</a>}
      </section>
    </div>
  );
}

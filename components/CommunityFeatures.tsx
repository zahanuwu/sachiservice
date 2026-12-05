"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  Copy,
  Eye,
  EyeOff,
  Heart,
  MessageCircle,
  Search,
  Upload,
  X,
} from "lucide-react";
import type {
  BookingTalent,
  EventService,
  MarketplaceListing,
  RankService,
  ChatStaff,
  CustomerFeedback,
  ShopSocialPost,
} from "@/data/sachiData";
import type { StoreOrder } from "@/components/storefrontTypes";
import { getOrderStage } from "@/components/OrderTrackingCard";
import {
  getPresenceLabel,
  getPresenceStatus,
  PresenceIndicator,
} from "@/components/PresenceStatus";
import { AdminSachiCard, EmptyState, SectionHeading } from "@/components/StoreSections";
import type { PresenceStatus } from "@/components/PresenceStatus";

const fieldClass =
  "w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-pink-400 dark:border-zinc-700 dark:bg-[#12101c] dark:focus:border-violet-500";

export function BoostingView({
  services = [],
  talents = [],
  orders = [],
  onOrder,
  onOpenProfile,
  onOfflineNotice,
  onConsult,
  ownerBannerUrl = "",
  ownerTitle = "Sachi Rank Support",
  ownerAvatarUrl = "",
  ownerBio = "",
  ownerPresenceStatus = "online",
  ownerNote = "Đang online · Sẵn sàng tư vấn gói của bạn",
  onOwnerChange,
  isAdmin = false,
  rankPosts = [],
  onRankPostsChange,
  rankFeedback = [],
}: {
  services?: RankService[];
  talents?: BookingTalent[];
  orders?: StoreOrder[];
  onOrder: (service: RankService) => void;
  onOpenProfile?: (talentId: string) => void;
  onOfflineNotice?: (talent: BookingTalent) => void;
  onConsult?: (message: string) => void;
  ownerBannerUrl?: string;
  ownerTitle?: string;
  ownerAvatarUrl?: string;
  ownerBio?: string;
  ownerPresenceStatus?: PresenceStatus;
  ownerNote?: string;
  onOwnerChange?: (patch: { title?: string; bio?: string; bannerUrl?: string; avatarUrl?: string; status?: PresenceStatus; note?: string }) => void;
  isAdmin?: boolean;
  rankPosts?: ShopSocialPost[];
  onRankPostsChange?: (posts: ShopSocialPost[]) => void;
  rankFeedback?: CustomerFeedback[];
}) {
  const safeServices = services ?? [];
  const safeOrders = orders ?? [];
  const [serviceId, setServiceId] = useState(safeServices[0]?.id ?? "");
  const [player, setPlayer] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [server, setServer] = useState("");
  const [notes, setNotes] = useState("");
  const [game, setGame] = useState("Liên Quân");
  const [currentRank, setCurrentRank] = useState("Bạc");
  const [targetRank, setTargetRank] = useState("Vàng");
  const [trackingCode, setTrackingCode] = useState("");
  const [rankPostText, setRankPostText] = useState("");
  const [rankPostImages, setRankPostImages] = useState<string[]>([]);
  const selected = safeServices.find((service) => service.id === serviceId);
  const rankSteps = ["Đồng", "Bạc", "Vàng", "Bạch Kim", "Kim Cương", "Cao Thủ", "Thách Đấu"];
  const rankDistance = Math.abs(rankSteps.indexOf(targetRank) - rankSteps.indexOf(currentRank));
  const estimatedStars = rankDistance * 5;
  const estimatedPrice = selected ? selected.price * rankDistance : 0;
  const estimatedDays = Math.max(1, Math.ceil(estimatedStars / 10));
  const tracked = safeOrders.find(
    (order) => order.id.toLowerCase() === trackingCode.trim().toLowerCase(),
  );
  const openBoosterProfile = (talentId: string) => {
    const talent = talents.find((item) => item.id === talentId);
    if (talent && getPresenceStatus(talent) === "offline") onOfflineNotice?.(talent);
    onOpenProfile?.(talentId);
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (selected && player.trim() && password.trim() && server.trim() && estimatedStars > 0) {
      const talent = talents.find((item) => item.id === selected.talentId);
      if (talent && getPresenceStatus(talent) === "offline") onOfflineNotice?.(talent);
      onOrder({
        ...selected,
        name: `${game}: ${currentRank} → ${targetRank}`,
        game,
        price: estimatedPrice,
        duration: `Ước tính ${estimatedDays} ngày`,
      });
      setPlayer("");
      setPassword("");
      setServer("");
      setNotes("");
    }
  };
  const submitRankPost = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!rankPostText.trim() || !onRankPostsChange) return;
    onRankPostsChange([{ id: `rank-${Date.now()}`, text: rankPostText.trim(), imageUrls: rankPostImages.slice(0, 5), createdAt: new Date().toISOString(), likes: 0, likedBy: [], comments: [] }, ...(rankPosts ?? [])]);
    setRankPostText("");
    setRankPostImages([]);
  };
  return (
    <div className="space-y-5">
      <SectionHeading eyebrow="RANK-UP SERVICE" title="Cày thuê & kéo rank" description="Chọn gói, gửi thông tin game và tra cứu tiến độ bằng mã đơn." icon={<span>🎮</span>} />
      <AdminSachiCard title={ownerTitle} bannerUrl={ownerBannerUrl} avatarUrl={ownerAvatarUrl} bio={ownerBio} status={ownerPresenceStatus} note={ownerNote} isAdmin={isAdmin} onChange={onOwnerChange} />
      <section className="overflow-hidden rounded-3xl border border-pink-200 bg-gradient-to-r from-pink-100 via-violet-100 to-sky-100 p-5 dark:border-violet-800 dark:from-violet-950/60 dark:via-indigo-950/50 dark:to-slate-900"><p className="text-[10px] font-black tracking-[0.2em] text-pink-700 dark:text-violet-200">SACHI RANK SUPPORT</p><h3 className="mt-1 text-lg font-black">Chọn bậc rank theo màu · tư vấn riêng</h3><p className="mt-1 max-w-xl text-xs text-zinc-700 dark:text-zinc-300">Chọn game và bậc mục tiêu, Sachi tự ước tính sao + giá rồi mở chat để nhân viên tư vấn trước khi chốt.</p></section>
      <div className="grid gap-5 lg:grid-cols-[1fr_0.85fr]">
        <form onSubmit={submit} className="stream-panel space-y-3 rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]">
          <h3 className="text-sm font-extrabold">Chọn gói kéo rank</h3>
          {(services ?? []).map((service) => {
            const talent = talents.find((item) => item.id === service.talentId);
            const presenceStatus = talent ? getPresenceStatus(talent) : null;
            return (
            <div key={service.id} className={`flex items-center gap-3 rounded-2xl border p-3 ${serviceId === service.id ? "border-pink-400 bg-pink-50 dark:border-violet-500 dark:bg-violet-950/25" : "border-zinc-200 dark:border-zinc-700"}`}>
              <input id={`rank-${service.id}`} aria-label={`Chọn ${service.name}`} type="radio" name="rank-service" checked={serviceId === service.id} onChange={() => setServiceId(service.id)} className="accent-pink-600" />
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg" style={{ backgroundColor: ["#86efac", "#93c5fd", "#fde68a", "#fca5a5"][safeServices.indexOf(service) % 4] }}>◆</span>
              <div className="min-w-0 flex-1"><span className="block text-xs font-extrabold">{service.name} · {service.game}</span><span className="mt-1 block text-[10px] text-zinc-500">{service.duration} · Gói theo bậc rank</span></div>
              <strong className="text-xs text-pink-600 dark:text-violet-300">{service.price.toLocaleString("vi-VN")}đ</strong>
            </div>
            );
          })}
          <div className="rounded-2xl border border-pink-100 bg-pink-50/60 p-3 dark:border-violet-900/50 dark:bg-white/5">
            <h4 className="text-xs font-extrabold">Tự tính gói cày theo bậc rank</h4>
            <select value={game} onChange={(event) => setGame(event.target.value)} className={`${fieldClass} mt-2`}><option>Liên Quân</option><option>Tốc Chiến</option><option>Valorant</option></select>
            <div className="mt-2 grid grid-cols-2 gap-2"><label className="text-[9px] font-bold">Rank hiện tại<select value={currentRank} onChange={(event) => setCurrentRank(event.target.value)} className={`${fieldClass} mt-1`}>{rankSteps.map((rank) => <option key={rank}>{rank}</option>)}</select></label><label className="text-[9px] font-bold">Rank mong muốn<select value={targetRank} onChange={(event) => setTargetRank(event.target.value)} className={`${fieldClass} mt-1`}>{rankSteps.map((rank) => <option key={rank}>{rank}</option>)}</select></label></div>
            <p className="mt-2 text-[10px]">Khoảng cách: <strong>{estimatedStars} sao/bậc</strong> · Ước tính <strong>{estimatedDays} ngày</strong> · <strong className="text-pink-600 dark:text-violet-300">{estimatedPrice.toLocaleString("vi-VN")}đ</strong></p>
            {estimatedStars === 0 && <p className="mt-1 text-[9px] text-rose-600">Chọn rank mục tiêu khác rank hiện tại để tiếp tục.</p>}
          </div>
          <input required value={player} onChange={(event) => setPlayer(event.target.value)} placeholder="Tài khoản / Game ID (dữ liệu demo)" className={fieldClass} />
          <div className="flex gap-2"><input required type={showPassword ? "text" : "password"} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Mật khẩu demo (không nhập mật khẩu thật)" className={fieldClass} /><button type="button" aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"} onClick={() => setShowPassword((value) => !value)} className="rounded-xl border border-zinc-200 px-3 dark:border-zinc-700">{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div>
          <input required value={server} onChange={(event) => setServer(event.target.value)} placeholder="Server / phương thức đăng nhập" className={fieldClass} />
          <textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Ghi chú tướng tủ / yêu cầu thêm" rows={2} className={fieldClass} />
          <p className="rounded-xl bg-amber-50 p-2 text-[9px] leading-4 text-amber-900 dark:bg-amber-950/20 dark:text-amber-200">Prototype: mật khẩu chỉ tồn tại tạm trong biểu mẫu, không được lưu/gửi. Chỉ nhập dữ liệu giả.</p>
          <button disabled={!selected || estimatedStars === 0} className="w-full rounded-xl bg-pink-600 py-3 text-xs font-bold text-white disabled:opacity-50 dark:bg-violet-600">Thêm gói cày vào giỏ · {estimatedPrice.toLocaleString("vi-VN")}đ</button>
          <button type="button" disabled={!selected || estimatedStars === 0} onClick={() => onConsult?.(`${game} · ${currentRank} → ${targetRank} · ${estimatedStars} sao · ${estimatedPrice.toLocaleString("vi-VN")}đ`)} className="w-full rounded-xl border border-pink-300 px-3 py-2.5 text-xs font-extrabold text-pink-700 disabled:opacity-50 dark:border-violet-700 dark:text-violet-200">Tư vấn gói này qua Chat</button>
        </form>

        <section className="stream-panel rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]">
          <h3 className="text-sm font-extrabold">Tra cứu tiến độ</h3>
          <p className="mt-1 text-[10px] text-zinc-500">Nhập mã đơn cày đã tạo trong trình duyệt này.</p>
          <div className="mt-3 flex gap-2"><input value={trackingCode} onChange={(event) => setTrackingCode(event.target.value)} placeholder="SACHI-12345678" className={fieldClass} /><button aria-label="Tra cứu đơn" className="rounded-xl bg-zinc-900 px-3 text-white dark:bg-violet-600"><Search className="h-4 w-4" /></button></div>
          {tracked ? (
            <div className="mt-5 space-y-3">
              <div className="flex justify-between text-xs"><strong>{tracked.id}</strong><span className="text-emerald-600 dark:text-emerald-300">{tracked.status}</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-pink-500 to-violet-500" style={{ width: `${getOrderStage(tracked.status) === 0 ? 5 : getOrderStage(tracked.status) === 1 ? 50 : 100}%` }} /></div>
              <ol className="space-y-2 text-[10px] text-zinc-500"><li>✓ Đã nhận đơn</li><li>{getOrderStage(tracked.status) >= 1 ? "✓ Đang xử lý · Booster đã cập nhật" : "◌ Chờ xử lý"}</li><li>{getOrderStage(tracked.status) === 2 ? "✓ Hoàn thành" : "◌ Chờ hoàn thành"}</li></ol>
              <p className="rounded-xl bg-amber-50 p-2 text-[9px] text-amber-800 dark:bg-amber-950/20 dark:text-amber-200">Tiến độ và trạng thái chỉ là mô phỏng, chưa đồng bộ với Booster thật.</p>
            </div>
          ) : <p className="mt-6 text-center text-xs text-zinc-400">{trackingCode ? "Chưa tìm thấy mã đơn này." : "Tiến độ đơn sẽ hiển thị tại đây."}</p>}
        </section>
      </div>
      <section className="space-y-4">
        {isAdmin && <form onSubmit={submitRankPost} className="stream-panel space-y-3 rounded-3xl bg-white p-5 dark:bg-[#1a1725]">
          <h3 className="text-sm font-extrabold">Đăng bài với quyền Admin · Cày thuê</h3>
          <textarea required value={rankPostText} onChange={(event) => setRankPostText(event.target.value)} rows={3} placeholder="Chia sẻ bảng rank, tiến độ hoặc feedback..." className={fieldClass} />
          <label className="flex cursor-pointer items-center justify-center rounded-xl border border-dashed border-pink-300 px-3 py-2 text-xs font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200">📷 Đính kèm tối đa 5 ảnh<input type="file" accept="image/*" multiple className="sr-only" onChange={(event) => { const files = Array.from(event.target.files ?? []).slice(0, 5); void Promise.all(files.map((file) => new Promise<string>((resolve) => { const reader = new FileReader(); reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : ""); reader.readAsDataURL(file); }))).then((images) => setRankPostImages(images.filter(Boolean))); event.target.value = ""; }} /></label>
          <button className="w-full rounded-xl bg-pink-600 py-2.5 text-xs font-bold text-white dark:bg-violet-600">Đăng bài Cày thuê</button>
        </form>}
        {(rankPosts ?? []).map((post) => <article key={post.id} className="stream-panel rounded-3xl bg-white p-5 dark:bg-[#1a1725]"><p className="text-xs leading-5">{post.text}</p>{post.imageUrls.length > 0 && <div className="mt-3 grid grid-cols-2 gap-2">{post.imageUrls.map((url, index) => <img key={`${post.id}-${index}`} src={url} alt="Ảnh bài đăng Cày thuê" className="aspect-[4/3] w-full rounded-xl object-cover" />)}</div>}<p className="mt-3 text-[10px] text-zinc-500">Page Admin Sachi · Cày thuê & kéo rank</p></article>)}
        <section className="stream-panel rounded-3xl bg-white p-5 dark:bg-[#1a1725]"><h3 className="text-sm font-extrabold">Feedback đánh giá Cày thuê</h3>{(rankFeedback ?? []).length === 0 ? <p className="mt-3 text-xs text-zinc-500">Chưa có feedback riêng cho Cày thuê.</p> : <div className="mt-3 space-y-2">{rankFeedback.map((item, index) => <blockquote key={item.id ?? index} className="rounded-2xl bg-pink-50 p-3 text-xs dark:bg-violet-950/20">“{item.quote}”<span className="mt-1 block text-[10px] text-zinc-500">— {item.name} · {item.service}</span></blockquote>)}</div>}</section>
      </section>
    </div>
  );
}

export function EventServiceView({
  services = [],
  onOrder,
  onDetail,
}: {
  services?: EventService[];
  onOrder: (service: EventService) => void;
  onDetail?: (service: EventService) => void;
}) {
  const [filter, setFilter] = useState<"all" | "ssm" | "event">("all");
  const [account, setAccount] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [server, setServer] = useState("");
  const [notes, setNotes] = useState("");
  const results = (services ?? []).filter((service) => filter === "all" || service.category === filter);
  return (
    <div className="space-y-5">
      <SectionHeading eyebrow="SEASONAL GAME QUESTS" title="Cày SSM & Sự kiện" description="Chọn Sổ Sứ Mệnh hoặc nhiệm vụ sự kiện theo nhu cầu." icon={<span>🎟️</span>} action={<div className="flex gap-1 rounded-full bg-white p-1 dark:bg-[#1a1725]">{(["all", "ssm", "event"] as const).map((value) => <button key={value} onClick={() => setFilter(value)} className={`rounded-full px-3 py-1.5 text-[10px] font-bold ${filter === value ? "bg-pink-600 text-white dark:bg-violet-600" : "text-zinc-500"}`}>{value === "all" ? "Tất cả" : value === "ssm" ? "Sổ Sứ Mệnh" : "Sự kiện"}</button>)}</div>} />
      <div className="rounded-3xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/50 dark:bg-amber-950/20"><h3 className="text-xs font-extrabold">Thông tin tài khoản cày · chỉ dữ liệu demo</h3><div className="mt-3 grid gap-2 sm:grid-cols-2"><input value={account} onChange={(event) => setAccount(event.target.value)} placeholder="Tài khoản đăng nhập demo" className={fieldClass} /><div className="flex gap-2"><input type={showPassword ? "text" : "password"} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Mật khẩu demo (không nhập thật)" className={fieldClass} /><button type="button" aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"} onClick={() => setShowPassword((value) => !value)} className="rounded-xl border border-zinc-200 px-3 dark:border-zinc-700">{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div><input value={server} onChange={(event) => setServer(event.target.value)} placeholder="Server / phương thức đăng nhập" className={fieldClass} /><input value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Ghi chú / yêu cầu thêm" className={fieldClass} /></div><p className="mt-2 text-[9px] leading-4 text-amber-900 dark:text-amber-200">Mật khẩu chỉ ở bộ nhớ biểu mẫu và không được lưu hay gửi đi. Chỉ nhập dữ liệu giả trong prototype.</p></div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{results.map((service) => <article key={service.id} data-stream-label={service.category === "ssm" ? "SỔ SỨ MỆNH" : "EVENT QUEST"} className="stream-widget rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]"><button type="button" aria-label={`Mở chi tiết ${service.name}`} onClick={onDetail ? () => onDetail(service) : undefined} className="text-3xl">{service.category === "ssm" ? "📘" : "🌟"}</button><h3 className="mt-3 text-sm font-extrabold">{onDetail ? <button type="button" onClick={() => onDetail(service)} className="text-left">{service.name}</button> : service.name}</h3><p className="mt-1 text-[10px] text-zinc-500">{service.detail}</p><div className="mt-4 flex items-center justify-between"><strong className="text-sm text-pink-600 dark:text-violet-300">{onDetail ? <button type="button" onClick={() => onDetail(service)}>{service.price.toLocaleString("vi-VN")}đ</button> : `${service.price.toLocaleString("vi-VN")}đ`}</strong><div className="flex gap-2">{onDetail && <button type="button" onClick={() => onDetail(service)} className="rounded-xl border border-pink-200 px-2.5 py-2 text-[9px] font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200">Chi tiết</button>}<button disabled={!account.trim() || !password.trim() || !server.trim()} onClick={() => { onOrder(service); setAccount(""); setPassword(""); setServer(""); setNotes(""); }} className="rounded-xl bg-pink-600 px-3 py-2 text-[10px] font-bold text-white disabled:opacity-50 dark:bg-violet-600">Thêm vào giỏ</button></div></div></article>)}</div>
      <p className="text-[9px] leading-4 text-zinc-500">Thông tin tài khoản đăng nhập chỉ dùng để kiểm tra biểu mẫu, không được lưu trong đơn hoặc gửi đi. Chỉ nhập dữ liệu giả.</p>
    </div>
  );
}

export function MarketplaceView({
  listings = [],
  onSubmit,
}: {
  listings?: MarketplaceListing[];
  onSubmit: (listing: Omit<MarketplaceListing, "id" | "status">) => void;
}) {
  const safeListings = listings ?? [];
  const [seller, setSeller] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState(25000);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit({ seller: seller.trim(), name: name.trim(), description: description.trim(), price });
    setName("");
    setDescription("");
  };
  return (
    <div className="space-y-5">
      <SectionHeading eyebrow="CREATOR MARKET" title="Chợ CTV & ký gửi" description="CTV gửi yêu cầu đăng gói; shop duyệt thủ công. Chia sẻ doanh thu demo 85% CTV / 15% shop." icon={<span>🛍️</span>} />
      <form onSubmit={submit} className="stream-panel grid gap-3 rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725] md:grid-cols-2">
        <h3 className="text-sm font-extrabold md:col-span-2">Gửi yêu cầu đăng sản phẩm</h3>
        <input required value={seller} onChange={(event) => setSeller(event.target.value)} placeholder="Tên CTV" className={fieldClass} />
        <input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Tên gói dịch vụ" className={fieldClass} />
        <input required type="number" min={0} value={price} onChange={(event) => setPrice(Number(event.target.value))} placeholder="Giá" className={fieldClass} />
        <input required value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Mô tả dịch vụ" className={fieldClass} />
        <button className="rounded-xl bg-pink-600 px-4 py-3 text-xs font-bold text-white dark:bg-violet-600 md:col-span-2">Gửi Admin duyệt</button>
      </form>
      <section className="stream-panel rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]">
        <h3 className="text-sm font-extrabold">Kệ ký gửi</h3>
        {safeListings.length === 0 ? <EmptyState message="Chưa có gói dịch vụ trong chợ CTV." /> : <div className="mt-3 space-y-2">{safeListings.map((item) => <article key={item.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-zinc-50 p-3 dark:bg-white/5"><div className="min-w-0 flex-1"><p className="text-xs font-bold">{item.name}</p><p className="mt-1 text-[10px] text-zinc-500">{item.seller} · {item.description}</p></div><strong className="text-xs">{item.price.toLocaleString("vi-VN")}đ</strong><span className={`rounded-full px-2 py-1 text-[9px] font-bold ${item.status === "approved" ? "bg-emerald-100 text-emerald-700" : item.status === "rejected" ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-800"}`}>{item.status === "approved" ? "Đã duyệt" : item.status === "rejected" ? "Từ chối" : "Chờ duyệt"}</span></article>)}</div>}
        <div className="mt-4 rounded-xl border border-dashed border-pink-200 p-3 text-[10px] text-zinc-500 dark:border-violet-900">Tỷ lệ phân chia dự kiến: CTV nhận 85% · shop nhận 15%. Số dư trong bản này chỉ là số liệu demo, chưa phát sinh chi trả.</div>
      </section>
    </div>
  );
}

export function TipDialog({
  staff,
  open,
  onClose,
  onTip,
}: {
  staff: ChatStaff | null;
  open: boolean;
  onClose: () => void;
  onTip: (staff: ChatStaff, amount: number) => void;
}) {
  const [amount, setAmount] = useState(10000);
  const [customAmount, setCustomAmount] = useState("");
  if (!open || !staff) return null;
  const tipAmount = customAmount ? Number(customAmount) : amount;
  const transferCode = `SACHI TIP ${staff.id.toUpperCase()}`;
  const qrUrl =
    staff.accountNo && staff.bankId && staff.accountName
      ? `https://img.vietqr.io/image/${encodeURIComponent(staff.bankId)}-${encodeURIComponent(staff.accountNo)}-compact2.png?amount=${tipAmount}&addInfo=${encodeURIComponent(transferCode)}&accountName=${encodeURIComponent(staff.accountName)}`
      : "";
  return (
    <div className="fixed inset-0 z-[105] flex items-end justify-center bg-black/55 p-2 sm:items-center" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="tip-title" className="stream-panel w-full max-w-md rounded-3xl bg-white p-5 dark:bg-[#1a1725]">
        <header className="flex items-center justify-between"><div><p className="text-[10px] font-black tracking-widest text-pink-600 dark:text-violet-300">SEND A LITTLE LOVE</p><h2 id="tip-title" className="mt-1 font-black">Gửi Tip cho {staff.name} 💖</h2></div><button onClick={onClose} aria-label="Đóng"><X className="h-5 w-5" /></button></header>
        <div className="mt-4 flex flex-wrap gap-2">{[10000, 20000, 50000].map((value) => <button key={value} onClick={() => { setAmount(value); setCustomAmount(""); }} className={`rounded-full px-3 py-2 text-xs font-bold ${amount === value && !customAmount ? "bg-pink-600 text-white dark:bg-violet-600" : "bg-pink-50 dark:bg-white/5"}`}>{value / 1000}k</button>)}</div>
        <label className="mt-3 block text-[10px] font-bold">Hoặc nhập số tiền<input type="number" min="1000" value={customAmount} onChange={(event) => setCustomAmount(event.target.value)} placeholder="Tự nhập" className={`${fieldClass} mt-1.5`} /></label>
        {qrUrl ? <div className="mt-4 text-center"><img src={qrUrl} alt={`VietQR tip ${staff.name}`} className="mx-auto h-52 w-52 rounded-2xl bg-white object-contain" /><p className="mt-2 text-[10px]">Nội dung: {transferCode}</p><button onClick={() => onTip(staff, tipAmount)} className="mt-3 w-full rounded-xl bg-pink-600 py-3 text-xs font-bold text-white dark:bg-violet-600">Mô phỏng đã tip · {tipAmount.toLocaleString("vi-VN")}đ</button></div> : <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[10px] leading-5 text-amber-900 dark:border-amber-900 dark:bg-amber-950/20 dark:text-amber-200">Nhân viên chưa cấu hình tài khoản nhận tip. Chủ shop có thể nhập dữ liệu demo trong Admin Studio. Không gửi webhook thật từ trình duyệt.</div>}
        <p className="mt-3 text-[9px] text-zinc-500">Tip QR và cộng điểm chỉ mô phỏng; cần đối soát giao dịch phía máy chủ để triển khai thật.</p>
      </section>
    </div>
  );
}

export function GiftDialog({
  product,
  open,
  onClose,
  onCopy,
}: {
  product: { id: string; name: string; price: number } | null;
  open: boolean;
  onClose: () => void;
  onCopy: (value: string, label: string) => void;
}) {
  const [recipient, setRecipient] = useState("");
  const [message, setMessage] = useState("");
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  if (!open || !product) return null;
  const createGift = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const id = `gift-${Date.now().toString(36)}`;
    const gift = {
      id,
      productName: product.name,
      recipient: recipient.trim(),
      message: message.trim(),
      opened: false,
    };
    try {
      const current = JSON.parse(localStorage.getItem("sachi-gifts-demo") ?? "[]");
      const previous = Array.isArray(current) ? current : [];
      localStorage.setItem("sachi-gifts-demo", JSON.stringify([gift, ...previous]));
      setLink(`${window.location.origin}/?gift=${encodeURIComponent(id)}`);
      setError("");
    } catch (caught) {
      console.error("Không thể tạo hộp quà demo:", caught);
      setError("Không thể lưu hộp quà trong bộ nhớ trình duyệt.");
    }
  };
  return (
    <div className="fixed inset-0 z-[105] flex items-end justify-center bg-black/55 p-2 sm:items-center" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="gift-title" className="stream-panel w-full max-w-md rounded-3xl bg-white p-5 dark:bg-[#1a1725]">
        <header className="flex items-center justify-between"><div><p className="text-[10px] font-black tracking-widest text-pink-600 dark:text-violet-300">GIFT CLOUD</p><h2 id="gift-title" className="mt-1 font-black">Tặng {product.name}</h2></div><button onClick={onClose} aria-label="Đóng"><X className="h-5 w-5" /></button></header>
        {!link ? <form onSubmit={createGift} className="mt-4 space-y-3"><input required value={recipient} onChange={(event) => setRecipient(event.target.value)} placeholder="Tên người nhận" className={fieldClass} /><textarea required rows={3} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Lời chúc dễ thương..." className={fieldClass} />{error && <p role="alert" className="text-xs text-rose-600">{error}</p>}<button className="w-full rounded-xl bg-pink-600 py-3 text-xs font-bold text-white dark:bg-violet-600">Tạo hộp quà demo · {product.price.toLocaleString("vi-VN")}đ</button></form> : <div className="gift-reveal mt-4 rounded-2xl bg-gradient-to-br from-pink-100 to-amber-50 p-5 text-center dark:from-violet-950/40 dark:to-pink-950/20"><div className="text-5xl">💌</div><p className="mt-3 text-sm font-black">Một món quà đang chờ {recipient}!</p><p className="mt-2 text-xs italic">“{message}”</p><p className="mt-4 break-all rounded-xl bg-white/70 p-3 text-[10px] dark:bg-black/20">{link}</p><button onClick={() => void onCopy(link, "gift link")} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-pink-600 px-4 py-2.5 text-xs font-bold text-white dark:bg-violet-600"><Copy className="h-3.5 w-3.5" /> Copy link</button><p className="mt-2 text-[9px] text-zinc-500">Link chỉ mở được trên cùng trình duyệt đã tạo quà trong bản demo.</p></div>}
      </section>
    </div>
  );
}

export function GiftReveal({
  gift,
  onClose,
}: {
  gift: { id: string; productName: string; recipient: string; message: string } | null;
  onClose: () => void;
}) {
  if (!gift) return null;
  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center bg-[#211337]/75 p-4 " onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" className="gift-reveal stream-panel w-full max-w-sm rounded-[2rem] bg-white p-7 text-center dark:bg-[#1a1725]">
        <div className="text-6xl">🎊</div><p className="mt-3 text-[10px] font-black tracking-widest text-pink-600 dark:text-violet-300">YOU GOT A GIFT</p><h2 className="mt-2 text-xl font-black">{gift.recipient || "Bạn"} ơi, có quà nè!</h2><p className="mt-3 text-sm font-bold">{gift.productName}</p><p className="mt-2 text-xs italic text-zinc-500">“{gift.message}”</p><p className="mt-4 text-[9px] text-zinc-500">Hộp quà minh họa · sản phẩm chưa được thanh toán hoặc giao thật.</p><button onClick={onClose} className="mt-5 w-full rounded-xl bg-pink-600 py-3 text-xs font-bold text-white dark:bg-violet-600">Mở quà demo</button>
      </section>
    </div>
  );
}

export function CommunityPerks({
  onCopy,
  onAddPoints,
  onSevenDay,
}: {
  onCopy: (value: string, label: string) => void;
  onAddPoints: (points: number) => void;
  onSevenDay?: () => void;
}) {
  const [streak, setStreak] = useState(0);
  const [lastCheckin, setLastCheckin] = useState("");
  const [profileUrl, setProfileUrl] = useState("");
  const [profileName, setProfileName] = useState("Sachi member");
  const [frame, setFrame] = useState("Cloud Pearl");
  const [identity, setIdentity] = useState("");
  const [identityCheck, setIdentityCheck] = useState("");
  const [posts, setPosts] = useState<ProfilePost[]>([]);
  const [caption, setCaption] = useState("");
  const [commentDraft, setCommentDraft] = useState<Record<string, string>>({});
  const [refCode, setRefCode] = useState("sachi-member");
  const checkedToday = lastCheckin === new Date().toISOString().slice(0, 10);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const savedCheckin = JSON.parse(localStorage.getItem("sachi-checkin-demo") ?? "{}");
        const savedPosts = JSON.parse(localStorage.getItem("sachi-profile-wall-demo") ?? "[]");
        const params = new URLSearchParams(window.location.search);
        const referral = params.get("ref");
        if (referral) setRefCode(referral);
        if (typeof savedCheckin === "object" && savedCheckin !== null) {
          setStreak(Number(savedCheckin.streak) || 0);
          setLastCheckin(typeof savedCheckin.date === "string" ? savedCheckin.date : "");
        }
        if (Array.isArray(savedPosts) && savedPosts.every(isProfilePost)) setPosts(savedPosts);
      } catch (caught) {
        console.error("Không thể đọc nội dung cộng đồng demo:", caught);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const updatePosts = (next: ProfilePost[]) => {
    setPosts(next);
    try {
      localStorage.setItem("sachi-profile-wall-demo", JSON.stringify(next));
    } catch (caught) {
      console.error("Không thể lưu bài profile demo:", caught);
    }
  };

  const checkIn = () => {
    const today = new Date().toISOString().slice(0, 10);
    if (lastCheckin === today) return;
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const nextStreak = lastCheckin === yesterday ? streak + 1 : 1;
    setStreak(nextStreak);
    setLastCheckin(today);
    onAddPoints(nextStreak % 7 === 0 ? 50 : 10);
    if (nextStreak % 7 === 0) onSevenDay?.();
    try {
      localStorage.setItem("sachi-checkin-demo", JSON.stringify({ date: today, streak: nextStreak }));
    } catch (caught) {
      console.error("Không thể lưu điểm danh demo:", caught);
    }
  };

  const addProfilePost = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!profileUrl.trim()) return;
    const post: ProfilePost = {
      id: `profile-${Date.now()}`,
      name: profileName.trim() || "Khách ẩn danh",
      imageUrl: profileUrl.trim(),
      caption: caption.trim(),
      likes: 0,
      comments: [],
    };
    updatePosts([post, ...posts].slice(0, 12));
    setCaption("");
    setProfileUrl("");
  };

  const uploadProfile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 700_000) {
      setIdentityCheck("Chỉ nhận ảnh dưới 700 KB để tránh đầy localStorage.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setProfileUrl(reader.result);
    };
    reader.onerror = () => setIdentityCheck("Không thể đọc ảnh.");
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const checkIdentity = () => {
    const value = identity.trim();
    const validDiscord = /^\d{18}$/.test(value);
    const validEmail = /^[^\s@]+@[^\s@]+\.gmail\.com$/i.test(value);
    setIdentityCheck(
      validDiscord || validEmail
        ? "Định dạng hợp lệ; không kiểm tra tài khoản tồn tại hoặc trạng thái online."
        : "Nhập Discord ID 18 chữ số hoặc địa chỉ Gmail hợp lệ.",
    );
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-2">
        <section data-stream-label="DAILY CLOUD" className="stream-panel rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]">
          <h3 className="text-sm font-extrabold">Điểm danh mỗi ngày</h3>
          <p className="mt-1 text-[10px] text-zinc-500">Chuỗi {streak} ngày · mỗi ngày +10 coin · đủ 7 ngày +50 coin và một lượt gacha demo.</p>
          <div className="my-4 flex gap-1.5">{Array.from({ length: 7 }, (_, index) => <span key={index} className={`flex-1 rounded-lg py-2 text-center text-[9px] font-bold ${index < streak % 7 ? "bg-pink-500 text-white dark:bg-violet-600" : "bg-pink-50 text-pink-700 dark:bg-white/5 dark:text-violet-200"}`}>{index + 1}</span>)}</div>
          <button disabled={checkedToday} onClick={checkIn} className="w-full rounded-xl bg-pink-600 py-2.5 text-xs font-bold text-white disabled:opacity-50 dark:bg-violet-600">{checkedToday ? "Đã điểm danh hôm nay" : "Điểm danh nhận coin demo"}</button>
        </section>
        <section data-stream-label="INVITE A FRIEND" className="stream-panel rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725]">
          <h3 className="text-sm font-extrabold">Tiếp thị liên kết</h3>
          <p className="mt-1 text-[10px] text-zinc-500">Mã giới thiệu: {refCode} · thưởng 5% Sachi Coin (mô phỏng).</p>
          <div className="mt-4 flex gap-2"><input value={`${typeof window === "undefined" ? "" : window.location.origin}/?ref=${encodeURIComponent(refCode)}`} readOnly className={fieldClass} /><button onClick={() => onCopy(`${window.location.origin}/?ref=${encodeURIComponent(refCode)}`, "link giới thiệu")} aria-label="Sao chép link referral" className="rounded-xl border border-pink-200 px-3 dark:border-violet-800"><Copy className="h-4 w-4" /></button></div>
        </section>
      </div>

      <section className="stream-panel rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725] sm:p-6">
        <SectionHeading eyebrow="SHOW YOUR PROFILE" title="Góc khoe profile" description="Ảnh và bình luận mẫu chỉ lưu trên trình duyệt này." icon={<Heart className="h-5 w-5" />} />
        <form onSubmit={addProfilePost} className="mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <input value={profileName} onChange={(event) => setProfileName(event.target.value)} placeholder="Tên hiển thị" className={fieldClass} />
          <input value={profileUrl} onChange={(event) => setProfileUrl(event.target.value)} placeholder="Dán link ảnh profile" className={fieldClass} />
          <label className="flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-pink-200 px-3 text-[10px] font-bold dark:border-violet-800"><Upload className="h-3.5 w-3.5" /> Tải ảnh<input type="file" accept="image/*" className="sr-only" onChange={uploadProfile} /></label>
          <input value={caption} onChange={(event) => setCaption(event.target.value)} placeholder="Chú thích ảnh" className={`${fieldClass} sm:col-span-3`} />
          <button className="rounded-xl bg-pink-600 px-4 py-2.5 text-xs font-bold text-white dark:bg-violet-600 sm:col-span-3">Đăng profile demo</button>
        </form>
        <div className="mt-5 columns-1 gap-3 sm:columns-2 lg:columns-3">
          {posts.map((post) => (
            <ProfileCard
              key={post.id}
              post={post}
              comment={commentDraft[post.id] ?? ""}
              onCommentChange={(value) =>
                setCommentDraft((current) => ({ ...current, [post.id]: value }))
              }
              onLike={() =>
                updatePosts(
                  posts.map((item) =>
                    item.id === post.id ? { ...item, likes: item.likes + 1 } : item,
                  ),
                )
              }
              onComment={() => {
                const text = commentDraft[post.id]?.trim();
                if (!text) return;
                updatePosts(
                  posts.map((item) =>
                    item.id === post.id
                      ? { ...item, comments: [...item.comments, text] }
                      : item,
                  ),
                );
                setCommentDraft((current) => ({ ...current, [post.id]: "" }));
              }}
            />
          ))}
        </div>
        {posts.length === 0 && <p className="mt-5 text-center text-xs text-zinc-400">Chưa có ảnh. Hãy chia sẻ góc Discord của bạn.</p>}
      </section>

      <section data-stream-label="LIVE PREVIEW" className="stream-panel grid gap-5 rounded-3xl border border-pink-100 bg-white p-5 dark:border-violet-900/50 dark:bg-[#1a1725] sm:p-6 md:grid-cols-2">
        <div><h3 className="text-sm font-extrabold">Live Preview khung avatar</h3><p className="mt-1 text-[10px] text-zinc-500">Xem thử khung trực tiếp trên ảnh avatar; không kết nối hay truy vấn Discord/Gmail.</p><input value={profileUrl} onChange={(event) => setProfileUrl(event.target.value)} placeholder="URL ảnh avatar" className={`${fieldClass} mt-3`} /><select value={frame} onChange={(event) => setFrame(event.target.value)} className={`${fieldClass} mt-2`}><option>Cloud Pearl</option><option>Midnight Sakura</option><option>Pink Ribbon</option></select><input value={identity} onChange={(event) => setIdentity(event.target.value)} placeholder="Discord ID hoặc Gmail để kiểm tra định dạng" className={`${fieldClass} mt-2`} /><button onClick={checkIdentity} className="mt-2 rounded-xl border border-pink-200 px-3 py-2 text-[10px] font-bold dark:border-violet-800">Kiểm tra định dạng (demo)</button>{identityCheck && <p role="status" className="mt-2 text-[10px] text-zinc-500">{identityCheck}</p>}</div>
        <div className={`flex min-h-52 items-center justify-center rounded-3xl ${frame === "Midnight Sakura" ? "bg-gradient-to-br from-[#17142b] to-[#332449]" : frame === "Pink Ribbon" ? "bg-gradient-to-br from-pink-100 to-rose-200" : "bg-gradient-to-br from-sky-100 to-white dark:from-violet-950 dark:to-[#211a35]"}`}><div className={`h-32 w-32 overflow-hidden rounded-full border-[7px] ${frame === "Midnight Sakura" ? "border-violet-300 shadow-[0_0_24px_rgba(177,145,255,.55)]" : frame === "Pink Ribbon" ? "border-pink-400 shadow-[0_0_22px_rgba(244,114,182,.45)]" : "border-white shadow-[0_0_20px_rgba(150,207,255,.6)]"}`}>{profileUrl ? <img src={profileUrl} alt="Xem trước avatar" className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center text-5xl">🐰</span>}</div></div>
      </section>
    </div>
  );
}

export function TipCards({
  talents = [],
  staff = [],
  onTip,
}: {
  talents?: BookingTalent[];
  staff?: ChatStaff[];
  onTip: (member: ChatStaff) => void;
}) {
  const safeTalents = talents ?? [];
  const safeStaff = staff ?? [];
  return (
    <div className="mt-3 grid gap-2 sm:grid-cols-2">{safeTalents.map((talent) => {
      const member = safeStaff.find((item) => item.id === talent.staffId);
      if (!member) return null;
      return <button key={talent.id} onClick={() => onTip(member)} className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-pink-200 px-3 py-2 text-[10px] font-bold text-pink-700 dark:border-violet-800 dark:text-violet-200"><Heart className="h-3.5 w-3.5" /> Gửi Tip cho {member.name}</button>;
    })}</div>
  );
}

interface ProfilePost {
  id: string;
  name: string;
  imageUrl: string;
  caption: string;
  likes: number;
  comments: string[];
}

function isProfilePost(value: unknown): value is ProfilePost {
  if (typeof value !== "object" || value === null) return false;
  const post = value as Partial<ProfilePost>;
  return typeof post.id === "string" && typeof post.name === "string" && typeof post.imageUrl === "string" && typeof post.caption === "string" && typeof post.likes === "number" && Array.isArray(post.comments) && post.comments.every((item) => typeof item === "string");
}

function ProfileCard({
  post,
  comment,
  onLike,
  onCommentChange,
  onComment,
}: {
  post: ProfilePost;
  comment: string;
  onLike: () => void;
  onCommentChange: (value: string) => void;
  onComment: () => void;
}) {
  return (
    <article className="mb-3 break-inside-avoid overflow-hidden rounded-2xl border border-pink-100 bg-white dark:border-violet-900/50 dark:bg-[#201b31]">
      <img src={post.imageUrl} alt={`Profile của ${post.name}`} className="max-h-80 w-full object-cover" />
      <div className="p-3"><div className="flex items-center justify-between"><p className="text-xs font-extrabold">{post.name}</p><button onClick={onLike} aria-label="Thả tim" className="inline-flex items-center gap-1 text-[10px] text-rose-500"><Heart className="h-3.5 w-3.5" /> {post.likes}</button></div>{post.caption && <p className="mt-2 text-[10px] leading-4 text-zinc-500">{post.caption}</p>}<div className="mt-2 space-y-1">{(post.comments ?? []).map((item, index) => <p key={`${item}-${index}`} className="text-[9px] text-zinc-500"><MessageCircle className="mr-1 inline h-3 w-3" />{item}</p>)}</div><div className="mt-2 flex gap-1"><input value={comment} onChange={(event) => onCommentChange(event.target.value)} placeholder="Bình luận..." className="min-w-0 flex-1 rounded-lg border border-zinc-200 px-2 py-1.5 text-[9px] dark:border-zinc-700 dark:bg-black/10" /><button onClick={onComment} aria-label="Gửi bình luận" className="rounded-lg bg-pink-100 px-2 text-pink-700 dark:bg-violet-950/50 dark:text-violet-200"><ArrowUpRight className="h-3.5 w-3.5" /></button></div></div>
    </article>
  );
}

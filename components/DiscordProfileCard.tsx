"use client";
import React, { useEffect, useState } from "react";
const h = React.createElement;
const STORAGE_KEY = "sachi_linked_discord_v1";

export function getDecorKind(product: any): string {
  const raw = [product?.decorType || "", product?.name || "", product?.tag || ""].join(" ").toLowerCase();
  if (raw.includes("pr5") || raw.includes("banner") || raw.includes("profile-banner") || raw.includes("đầu profile")) return "profile-banner";
  if (raw.includes("nameplate") || raw.includes("bảng tên") || raw.includes("yule")) return "nameplate";
  if (raw.includes("profile-effect") || raw.includes("hiệu ứng hồ sơ") || raw.includes("snowed")) return "profile-effect";
  return "avatar-frame";
}

export function DiscordProfileCard(props: any) {
  const { product, profileName, profileBio, profileBadge, avatarUrl, bannerUrl } = props;
  const [linked, setLinked] = useState<any>(null);
  const [showLinkBox, setShowLinkBox] = useState(false);
  const [discordIdInput, setDiscordIdInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setLinked(JSON.parse(saved));
    } catch {}
  }, []);

  const handleLinkDiscord = async () => {
    const clean = discordIdInput.trim();
    if (!clean) return;
    setLoading(true);
    setErr("");
    try {
      const r = await fetch(`/api/discord-profile?id=${encodeURIComponent(clean)}`);
      const d = await r.json();
      if (!r.ok) {
        setErr(d.error || "Không tìm thấy ID Discord");
      } else {
        setLinked(d);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
        setShowLinkBox(false);
      }
    } catch {
      setErr("Lỗi kết nối, thử lại nhé!");
    } finally {
      setLoading(false);
    }
  };

  const handleUnlink = () => {
    setLinked(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  const kind = product ? getDecorKind(product) : "avatar-frame";
  const isFrame = kind === "avatar-frame";
  const isEffect = kind === "profile-effect";
  const isNameplate = kind === "nameplate";
  const isBanner = kind === "profile-banner";
  const img = product && product.imageUrl ? product.imageUrl : "";

  const activeName = linked?.globalName || profileName || "nhớ em? thì nhắn cho em đi.";
  const activeUsername = linked?.username || "sarangbadaneun";
  const activeAvatar = linked?.avatarUrl || avatarUrl || "";
  const activeBanner = linked?.bannerUrl || bannerUrl || "";

  return h("div", { className: "relative mx-auto w-full max-w-[345px] overflow-visible text-left text-white select-none" },
    // Thanh trang thai lien ket acc Discord nho gon ngay tren dau the Profile
    h("div", { className: "mb-2 flex items-center justify-between gap-2 rounded-2xl bg-[#1e1f22]/90 px-3 py-1.5 text-[11px] backdrop-blur-md" },
      linked
        ? h("span", { className: "truncate font-bold text-emerald-300" }, "✓ Đã liên kết: " + linked.globalName + " (@" + linked.username + ")")
        : h("span", { className: "truncate text-zinc-300" }, "Chưa liên kết Discord cá nhân"),
      linked
        ? h("button", { type: "button", onClick: handleUnlink, className: "shrink-0 rounded-lg bg-white/10 px-2 py-0.5 text-[10px] font-bold text-rose-300" }, "Đổi acc")
        : h("button", { type: "button", onClick: () => setShowLinkBox(!showLinkBox), className: "shrink-0 rounded-lg bg-[#5865F2] px-2.5 py-1 text-[10px] font-extrabold text-white shadow" }, "Liên kết Discord")
    ),
    showLinkBox && !linked ? h("div", { className: "mb-2.5 rounded-2xl border border-indigo-400/40 bg-[#1e1f22]/95 p-2.5 text-xs shadow-xl" },
      h("p", { className: "mb-1.5 text-[10px] text-zinc-300" }, "Nhập Discord User ID (18 số) để lấy đúng Avatar, Banner & tên thật của bạn:"),
      h("div", { className: "flex gap-1.5" },
        h("input", {
          value: discordIdInput,
          onChange: (e: any) => setDiscordIdInput(e.target.value),
          placeholder: "VD: 987654321098765432",
          className: "min-w-0 flex-1 rounded-xl border border-zinc-700 bg-[#111214] px-2.5 py-1.5 text-xs text-white outline-none"
        }),
        h("button", {
          type: "button",
          onClick: handleLinkDiscord,
          disabled: loading,
          className: "rounded-xl bg-[#5865F2] px-3 py-1.5 text-[11px] font-extrabold text-white"
        }, loading ? "..." : "Lấy PR5")
      ),
      err ? h("p", { className: "mt-1 text-[10px] text-rose-400" }, err) : null
    ) : null,
    // Khung PR5 / Dau Profile om tron the Profile
    isBanner ? h("div", { className: "pointer-events-none absolute -inset-2 z-30 rounded-[32px] border-[7px] border-white shadow-[0_0_28px_rgba(186,230,253,0.9)]" },
      h("div", { className: "absolute -top-5 left-5 h-7 w-10 -rotate-12 rounded-t-full border-t-[7px] border-l-[7px] border-r-[7px] border-white bg-[#e0f2fe]/40" }),
      h("div", { className: "absolute -top-5 right-5 h-7 w-10 rotate-12 rounded-t-full border-t-[7px] border-l-[7px] border-r-[7px] border-white bg-[#e0f2fe]/40" }),
      h("span", { className: "absolute -top-4 right-3 text-2xl drop-shadow" }, "🎀")
    ) : null,
    // The Profile chinh mang dung du lieu Discord cua khach
    h("div", { className: "relative overflow-hidden rounded-[24px] border border-white/15 bg-[#1e1f22] shadow-2xl" },
      isEffect ? h("div", { className: "pointer-events-none absolute inset-0 z-20 overflow-hidden" },
        h("div", { className: "absolute inset-0 bg-[radial-gradient(circle_at_80%_25%,rgba(56,189,248,0.5),transparent_55%),radial-gradient(circle_at_25%_75%,rgba(37,99,235,0.55),transparent_60%)] animate-pulse" }),
        img ? h("img", { src: img, alt: "", className: "h-full w-full object-cover opacity-60 mix-blend-screen" }) : null,
        h("span", { className: "absolute right-6 top-16 animate-ping text-sm text-white" }, "✦"),
        h("span", { className: "absolute left-1/3 top-28 animate-pulse text-base text-sky-100" }, "✨"),
        h("span", { className: "absolute bottom-24 right-10 animate-bounce text-sm text-white" }, "✦")
      ) : null,
      h("div", { className: "relative h-24 w-full overflow-hidden", style: { backgroundColor: linked?.accentColor || "#eab8c8" } },
        activeBanner ? h("img", { src: activeBanner, alt: "", className: "h-full w-full object-cover" }) : null,
        isBanner && img ? h("img", { src: img, alt: "", className: "h-full w-full object-cover opacity-85" }) : null
      ),
      h("div", { className: "relative z-10 px-4 pb-4" },
        h("div", { className: "-mt-10 flex items-end justify-between" },
          h("div", { className: "relative flex h-20 w-20 items-center justify-center" },
            isFrame ? h("span", { className: "absolute -inset-1 animate-spin rounded-full bg-[conic-gradient(from_0deg,#f472b6,#c084fc,#38bdf8,#f472b6)]", style: { animationDuration: "5s" } }) : null,
            isFrame && img ? h("img", { src: img, alt: "", className: "pointer-events-none absolute -inset-2 z-20 h-24 w-24 object-contain" }) : null,
            h("div", { className: "relative z-10 flex h-[72px] w-[72px] items-center justify-center overflow-hidden rounded-full border-[4px] border-[#1e1f22] bg-[#2b2d31]" },
              activeAvatar ? h("img", { src: activeAvatar, alt: "", className: "h-full w-full object-cover" }) : h("span", { className: "text-3xl" }, "🐰")
            ),
 h("span", { className: "absolute bottom-0.5 right-0.5 z-30 h-4 w-4 rounded-full border-[3px] border-[#1e1f22] bg-emerald-400" })
 )
 ),
 h("h3", { className: "mt-2 text-lg font-black tracking-tight text-white" }, activeName),
 h("div", { className: "mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-zinc-300" },
 h("span", null, activeUsername),
 h("span", { className: "rounded bg-[#2b2d31] px-1.5 py-0.5 text-[10px] font-bold text-pink-300" }, "💗 " + (profileBadge || "ss"))
 ),
 h("div", { className: "mt-2 flex items-center gap-2 text-sm" },
 h("span", null, "🔺"), h("span", null, "🎁"), h("span", null, "🖥️"), h("span", null, "⚙️"), h("span", null, "💠")
 ),
 h("p", { className: "mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-200" },
 profileBio || "˚₊♡ 「美しいものをすべて理解する必要はない。ただ、沈黙の奥にある想いに気づける人がいればいい。」"
 ),
 isNameplate ? h("div", { className: "relative mt-2.5 flex items-center gap-2 overflow-hidden rounded-xl border border-pink-400/40 bg-gradient-to-r from-[#2c1e2e] via-[#3d233b] to-[#1e293b] px-2.5 py-2 shadow-lg" },
 img ? h("img", { src: img, alt: "", className: "pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55 mix-blend-screen" }) : null,
 h("div", { className: "relative z-10 h-7 w-7 shrink-0 overflow-hidden rounded-full bg-zinc-800" },
 activeAvatar ? h("img", { src: activeAvatar, alt: "", className: "h-full w-full object-cover" }) : h("span", { className: "flex h-full items-center justify-center text-xs" }, "🐱")
 ),
 h("p", { className: "relative z-10 truncate text-xs font-extrabold text-white" }, activeName),
 h("span", { className: "relative z-10 ml-auto rounded bg-black/50 px-1.5 py-0.5 text-[9px] font-bold text-pink-200" }, "💗 ss")
 ) : null,
 product ? h("div", { className: "mt-2 flex items-center gap-2 rounded-xl bg-[#111214]/90 px-3 py-1.5 text-[11px] font-bold text-zinc-200" },
 h("span", { className: "h-2 w-2 rounded-full bg-emerald-400" }),
 h("span", null, "Đang xem: " + product.name)
 ) : null
 )
 )
 );
}
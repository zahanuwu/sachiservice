"use client";
import React from "react";
import type { CatalogProduct, DecorPriceOption } from "./storefrontTypes";
const h = React.createElement;

export function getDecorKind(product: CatalogProduct): string {
  const raw = [product.decorType || "", product.name, product.tag].join(" ").toLowerCase();
  if (raw.includes("pr5") || raw.includes("banner") || raw.includes("profile-banner") || raw.includes("đầu profile")) return "profile-banner";
  if (raw.includes("nameplate") || raw.includes("bảng tên") || raw.includes("yule")) return "nameplate";
  if (raw.includes("profile-effect") || raw.includes("hiệu ứng hồ sơ") || raw.includes("snowed")) return "profile-effect";
  return "avatar-frame";
}

export function DiscordProfileCard({
  product,
  profileName,
  profileBio,
  profileBadge,
  avatarUrl,
  bannerUrl,
}: {
  product: CatalogProduct | null;
  profileName: string;
  profileBio: string;
  profileBadge: string;
  avatarUrl: string;
  bannerUrl: string;
}) {
  const kind = product ? getDecorKind(product) : "avatar-frame";
  const isFrame = kind === "avatar-frame";
  const isEffect = kind === "profile-effect";
  const isNameplate = kind === "nameplate";
  const isBanner = kind === "profile-banner";

  return h(
    "div",
    {
      className:
        "relative mx-auto w-full max-w-[360px] overflow-hidden rounded-[28px] bg-[#1e1f22] text-left text-white shadow-2xl transition-all " +
        (isBanner
          ? "border-[6px] border-white ring-4 ring-sky-200/80 shadow-[0_0_32px_rgba(186,230,253,0.75)]"
          : "border border-[#35373c]"),
    },
    // Tai meo trang tri cho Pr5 / Dau Profile giong tam cuoi
    isBanner &&
      h(
        "div",
        { className: "pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between px-4 pt-1" },
        h("span", { className: "rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-black text-sky-500 shadow" }, "✦ PR5 PROFILE DECOR"),
        h("span", { className: "text-xl drop-shadow" }, "🎀")
      ),
    // Hieu ung phu toan bo the Profile giong Snowed In (tam thu 6)
    isEffect &&
      h(
        "div",
        { className: "pointer-events-none absolute inset-0 z-20 overflow-hidden" },
        h("div", {
          className:
            "absolute inset-0 bg-[radial-gradient(circle_at_75%_25%,rgba(56,189,248,0.45),transparent_55%),radial-gradient(circle_at_25%_80%,rgba(99,102,241,0.48),transparent_60%)] animate-pulse",
        }),
        product &&
          product.imageUrl &&
          h("img", {
            src: product.imageUrl,
            alt: "",
            className: "h-full w-full object-cover opacity-55 mix-blend-screen",
          }),
        h("span", { className: "absolute left-8 top-14 animate-ping text-sm text-sky-200" }, "✦"),
        h("span", { className: "absolute right-10 top-24 animate-bounce text-base text-white" }, "✨"),
        h("span", { className: "absolute bottom-24 left-1/2 animate-pulse text-sm text-sky-100" }, "❄️"),
        h("span", { className: "absolute bottom-14 right-8 animate-ping text-xs text-blue-200" }, "✦")
      ),
    // Banner tren cung
    h(
      "div",
      { className: "relative h-28 w-full overflow-hidden bg-gradient-to-r from-[#eab8c8] via-[#d8a7ca] to-[#9fb8e3]" },
      bannerUrl && h("img", { src: bannerUrl, alt: "Banner", className: "h-full w-full object-cover" }),
      isBanner &&
        product &&
        product.imageUrl &&
        h("img", { src: product.imageUrl, alt: "", className: "h-full w-full object-cover opacity-85" })
    ),
    // Than Profile
    h(
      "div",
      { className: "relative z-10 px-5 pb-5" },
      h(
        "div",
        { className: "-mt-11 flex items-end justify-between" },
        h(
          "div",
          { className: "relative flex h-22 w-22 items-center justify-center" },
          isFrame &&
            h(
              React.Fragment,
              null,
              h("span", {
                className:
                  "absolute -inset-1.5 animate-spin rounded-full bg-[conic-gradient(from_0deg,#f472b6,#c084fc,#38bdf8,#f472b6)] opacity-95 blur-[1px]",
                style: { animationDuration: "5s" },
              }),
              product &&
                product.imageUrl &&
                h("img", {
                  src: product.imageUrl,
                  alt: "",
                  className: "pointer-events-none absolute -inset-2.5 z-20 h-26 w-26 object-contain",
                })
            ),
          h(
            "div",
            { className: "relative z-10 flex h-[76px] w-[76px] items-center justify-center overflow-hidden rounded-full border-[5px] border-[#1e1f22] bg-[#2b2d31]" },
            avatarUrl
              ? h("img", { src: avatarUrl, alt: "Avatar", className: "h-full w-full object-cover" })
              : h("span", { className: "text-3xl" }, "🐰")
          ),
          h("span", { className: "absolute bottom-1 right-1 z-30 h-4 w-4 rounded-full border-[3px] border-[#1e1f22] bg-emerald-400" })
        ),
        h(
          "div",
          { className: "flex items-center gap-1.5 rounded-xl bg-[#111214]/90 px-2.5 py-1 text-[10px] font-bold text-pink-300" },
          h("span", null, "💎"),
          h("span", null, profileBadge || "Sachi VIP")
        )
      ),
      h("h3", { className: "mt-3 text-lg font-black tracking-tight text-white" }, profileName || "nhớ em? thì nhắn cho em đi."),
      h("p", { className: "text-xs text-zinc-400" }, "sachi.service • " + (profileBadge || "VIP")),
      h(
        "div",
        { className: "mt-3 rounded-2xl bg-[#111214]/75 p-3 text-xs leading-relaxed text-zinc-200" },
        profileBio || "Ghé Sachi để tìm món decor thật xinh & dịch vụ số tiện lợi 24/7."
      ),
      // Thanh Nameplate giong het Yule Cat (tam thu 5)
      isNameplate &&
        h(
          "div",
          {
            className:
              "relative mt-3 flex items-center gap-2.5 overflow-hidden rounded-2xl border border-pink-400/50 bg-gradient-to-r from-[#2b1d2e] via-[#3b2138] to-[#1f2937] px-3 py-2.5 shadow-[0_0_20px_rgba(244,114,182,0.35)]",
          },
          product &&
            product.imageUrl &&
            h("img", {
              src: product.imageUrl,
              alt: "",
              className: "pointer-events-none absolute inset-0 h-full w-full object-cover opacity-60 mix-blend-screen",
            }),
          h(
            "div",
            { className: "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-zinc-800" },
            avatarUrl ? h("img", { src: avatarUrl, alt: "", className: "h-full w-full object-cover" }) : h("span", null, "🐱")
          ),
          h(
            "div",
            { className: "relative z-10 min-w-0 flex-1" },
            h("p", { className: "truncate text-xs font-extrabold text-white" }, profileName || "nhớ em? thì nhắn cho em đi."),
            h("p", { className: "text-[10px] text-pink-200" }, "Nameplate • " + (product ? product.name : "Hiệu ứng bảng tên"))
          ),
          h("span", { className: "relative z-10 rounded-lg bg-black/50 px-2 py-0.5 text-[9px] font-bold text-amber-300" }, "✨ LIVE")
        ),
      // Thanh trang thai Dang xem giong het 3 tam cuoi
      product &&
        h(
          "div",
          { className: "mt-3 flex items-center gap-2 rounded-xl bg-[#111214]/90 px-3 py-2 text-[11px] font-bold text-zinc-200" },
          h("span", { className: "h-2.5 w-2.5 rounded-full bg-emerald-400" }),
          h("span", null, "Đang xem: " + product.name)
        )
    )
  );
}

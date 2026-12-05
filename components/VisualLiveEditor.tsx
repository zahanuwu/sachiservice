"use client";

import React, { useState } from "react";
import { Check, Crop, ImagePlus, Move, Paintbrush, Sparkles, Type, X } from "lucide-react";
import type { ShopSettings } from "@/components/storefrontTypes";

interface VisualLiveEditorProps {
  settings: ShopSettings;
  onSave: (next: ShopSettings) => void;
  notify: (message: string) => void;
}

type VisualFieldKey =
  | "heroImageUrl"
  | "characterImageUrl"
  | "backgroundImageUrl"
  | "ownerAvatarUrl"
  | "ownerBannerUrl"
  | "mascotImageUrl";

const IMAGE_TARGETS: { key: VisualFieldKey; label: string; aspect: "square" | "wide" }[] = [
  { key: "ownerAvatarUrl", label: "Avatar Profile (pr5)", aspect: "square" },
  { key: "ownerBannerUrl", label: "Banner đầu Profile (pr5)", aspect: "wide" },
  { key: "heroImageUrl", label: "Ảnh Hero Trang chủ", aspect: "wide" },
  { key: "characterImageUrl", label: "Ảnh Nhân vật chính", aspect: "square" },
  { key: "backgroundImageUrl", label: "Hình nền toàn Web", aspect: "wide" },
  { key: "mascotImageUrl", label: "Ảnh Linh vật góc phải", aspect: "square" },
];

const h = React.createElement;

export default function VisualLiveEditor({ settings, onSave, notify }: VisualLiveEditorProps) {
  const [active, setActive] = useState(false);
  const [tab, setTab] = useState<"text" | "images" | "bg">("text");
  const [draft, setDraft] = useState<ShopSettings>(settings);

  const [cropKey, setCropKey] = useState<VisualFieldKey | null>(null);
  const [cropAspect, setCropAspect] = useState<"square" | "wide">("square");
  const [cropSrc, setCropSrc] = useState("");
  const [cropZoom, setCropZoom] = useState(1);
  const [cropOffset, setCropOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const openEditor = () => {
    setDraft(settings);
    setActive(true);
  };

  const handlePickImage = (key: VisualFieldKey, aspect: "square" | "wide", file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCropKey(key);
        setCropAspect(aspect);
        setCropSrc(reader.result);
        setCropZoom(1);
        setCropOffset({ x: 0, y: 0 });
      }
    };
    reader.readAsDataURL(file);
  };

  const confirmCrop = () => {
    if (!cropKey || !cropSrc) return;
    const img = new Image();
    img.onload = () => {
      const outW = cropAspect === "square" ? 400 : 960;
      const outH = cropAspect === "square" ? 400 : 320;
      const canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        const baseScale = Math.max(outW / img.width, outH / img.height);
        const finalScale = baseScale * cropZoom;
        const drawW = img.width * finalScale;
        const drawH = img.height * finalScale;
        const dx = (outW - drawW) / 2 + cropOffset.x * (outW / 240);
        const dy = (outH - drawH) / 2 + cropOffset.y * (outH / (cropAspect === "square" ? 240 : 110));
        ctx.drawImage(img, dx, dy, drawW, drawH);
        const dataUrl = canvas.toDataURL("image/webp", 0.9);
        const next = { ...draft, [cropKey]: dataUrl };
        setDraft(next);
        onSave(next);
        notify("Đã cắt và cập nhật ảnh trực tiếp!");
      }
      setCropKey(null);
      setCropSrc("");
    };
    img.src = cropSrc;
  };

  const handleSaveAll = () => {
    onSave(draft);
    notify("Đã lưu thay đổi Visual lên giao diện web!");
    setActive(false);
  };

  if (!active) {
    return h(
      "button",
      {
        type: "button",
        onClick: openEditor,
        title: "Bật chế độ chỉnh sửa trực quan trên web",
        className:
          "fixed bottom-24 left-24 z-30 inline-flex items-center gap-1.5 rounded-full border border-violet-300/90 bg-gradient-to-r from-pink-600 to-violet-600 px-3 py-1.5 text-[10px] font-extrabold text-white shadow-lg transition hover:scale-105 md:bottom-5 md:left-36",
      },
      h(Paintbrush, { className: "h-3 w-3" }),
      h("span", null, "Chỉnh Visual")
    );
  }

  return h(
    React.Fragment,
    null,
    h(
      "aside",
      {
        className:
          "fixed inset-x-2 bottom-24 z-[120] mx-auto max-w-xl rounded-3xl border border-pink-200 bg-white/95 p-4 shadow-2xl  dark:border-violet-800 dark:bg-[#1a1725]/95 md:bottom-4",
      },
      h(
        "div",
        { className: "flex items-center justify-between gap-2 border-b border-pink-100 pb-2.5 dark:border-violet-900/50" },
        h(
          "div",
          { className: "flex items-center gap-2" },
          h(
            "span",
            { className: "flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-br from-pink-500 to-violet-600 text-white" },
            h(Sparkles, { className: "h-3.5 w-3.5" })
          ),
          h(
            "div",
            null,
            h("p", { className: "text-xs font-black" }, "Visual Live Editor"),
            h("p", { className: "text-[9px] text-zinc-500" }, "Chỉnh chữ, cắt kéo ảnh & nền trực tiếp trên web")
          )
        ),
        h(
          "div",
          { className: "flex items-center gap-1.5" },
          h(
            "button",
            {
              type: "button",
              onClick: handleSaveAll,
              className: "inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-[10px] font-extrabold text-white shadow",
            },
            h(Check, { className: "h-3 w-3" }),
            " Lưu Web"
          ),
          h(
            "button",
            {
              type: "button",
              onClick: () => setActive(false),
              "aria-label": "Đóng Visual Editor",
              className: "rounded-xl border border-zinc-200 p-1.5 text-zinc-500 dark:border-zinc-700",
            },
            h(X, { className: "h-3.5 w-3.5" })
          )
        )
      ),
      h(
        "div",
        { className: "mt-2.5 flex gap-1.5" },
        h(
          "button",
          {
            type: "button",
            onClick: () => setTab("text"),
            className:
              "inline-flex flex-1 items-center justify-center gap-1 rounded-xl py-1.5 text-[10px] font-bold " +
              (tab === "text" ? "bg-pink-600 text-white dark:bg-violet-600" : "bg-zinc-100 text-zinc-600 dark:bg-white/5 dark:text-zinc-300"),
          },
          h(Type, { className: "h-3 w-3" }),
          " Chữ & Profile"
        ),
        h(
          "button",
          {
            type: "button",
            onClick: () => setTab("images"),
            className:
              "inline-flex flex-1 items-center justify-center gap-1 rounded-xl py-1.5 text-[10px] font-bold " +
              (tab === "images" ? "bg-pink-600 text-white dark:bg-violet-600" : "bg-zinc-100 text-zinc-600 dark:bg-white/5 dark:text-zinc-300"),
          },
          h(Crop, { className: "h-3 w-3" }),
          " Kéo & Cắt ảnh"
        ),
        h(
          "button",
          {
            type: "button",
            onClick: () => setTab("bg"),
            className:
              "inline-flex flex-1 items-center justify-center gap-1 rounded-xl py-1.5 text-[10px] font-bold " +
              (tab === "bg" ? "bg-pink-600 text-white dark:bg-violet-600" : "bg-zinc-100 text-zinc-600 dark:bg-white/5 dark:text-zinc-300"),
          },
          h(Move, { className: "h-3 w-3" }),
          " Nền & Hiệu ứng"
        )
      ),
      tab === "text" &&
        h(
          "div",
          { className: "mt-3 grid max-h-48 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2" },
          h(
            "label",
            { className: "text-[10px] font-bold" },
            "Tên Shop",
            h("input", {
              value: draft.shopTitle,
              onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                const next = { ...draft, shopTitle: e.target.value };
                setDraft(next);
                onSave(next);
              },
              className: "mt-1 w-full rounded-xl border border-pink-200 bg-transparent px-2.5 py-1.5 text-xs dark:border-violet-800",
            })
          ),
          h(
            "label",
            { className: "text-[10px] font-bold" },
            "Slogan Trang chủ",
            h("input", {
              value: draft.heroSlogan,
              onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                const next = { ...draft, heroSlogan: e.target.value };
                setDraft(next);
                onSave(next);
              },
              className: "mt-1 w-full rounded-xl border border-pink-200 bg-transparent px-2.5 py-1.5 text-xs dark:border-violet-800",
            })
          ),
          h(
            "label",
            { className: "text-[10px] font-bold sm:col-span-2" },
            "Dòng chữ chạy (Marquee)",
            h("input", {
              value: draft.marquee,
              onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                const next = { ...draft, marquee: e.target.value };
                setDraft(next);
                onSave(next);
              },
              className: "mt-1 w-full rounded-xl border border-pink-200 bg-transparent px-2.5 py-1.5 text-xs dark:border-violet-800",
            })
          ),
          h(
            "label",
            { className: "text-[10px] font-bold sm:col-span-2" },
            "Tiểu sử Profile (pr5)",
            h("input", {
              value: draft.ownerBio ?? "",
              onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                const next = { ...draft, ownerBio: e.target.value };
                setDraft(next);
                onSave(next);
              },
className: "mt-1 w-full rounded-xl border border-pink-200 bg-transparent px-2.5 py-1.5 text-xs dark:border-violet-800",
})
)
),
tab === "images" &&
h(
"div",
{ className: "mt-3 grid max-h-48 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3" },
IMAGE_TARGETS.map((item) =>
h(
"label",
{
key: item.key,
className:
"flex cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-pink-300 bg-pink-50/50 p-2.5 text-center transition hover:bg-pink-100/60 dark:border-violet-800 dark:bg-violet-950/30",
},
h(ImagePlus, { className: "h-4 w-4 text-pink-600 dark:text-violet-300" }),
h("span", { className: "text-[10px] font-extrabold leading-tight" }, item.label),
h("span", { className: "text-[8px] text-zinc-500" }, "Chạm để tải & cắt"),
h("input", {
type: "file",
accept: "image/*",
className: "hidden",
onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
const f = e.target.files?.[0];
if (f) handlePickImage(item.key, item.aspect, f);
e.target.value = "";
},
})
)
)
),
tab === "bg" &&
h(
"div",
{ className: "mt-3 space-y-2.5" },
h(
"label",
{ className: "block text-[10px] font-bold" },
"Độ phóng hình nền: " + (draft.backgroundSize ?? 100) + "%",
h("input", {
type: "range",
min: 50,
max: 200,
value: draft.backgroundSize ?? 100,
onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
const next = { ...draft, backgroundSize: Number(e.target.value) };
setDraft(next);
onSave(next);
},
className: "mt-1 w-full accent-pink-600",
})
),
h(
"label",
{ className: "block text-[10px] font-bold" },
"Độ đậm hình nền: " + (draft.backgroundOpacity ?? 24) + "%",
h("input", {
type: "range",
min: 0,
max: 100,
value: draft.backgroundOpacity ?? 24,
onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
const next = { ...draft, backgroundOpacity: Number(e.target.value) };
setDraft(next);
onSave(next);
},
className: "mt-1 w-full accent-pink-600",
})
)
)
),
cropKey &&
cropSrc &&
h(
"div",
{ className: "fixed inset-0 z-[150] flex items-center justify-center bg-black/80 p-4" },
h(
"section",
{
role: "dialog",
"aria-modal": "true",
className: "w-full max-w-sm space-y-4 rounded-3xl bg-white p-5 dark:bg-[#1a1725]",
},
h(
"div",
{ className: "flex items-center justify-between" },
h("h3", { className: "text-sm font-black" }, "Kéo & Cắt khung ảnh"),
h(
"button",
{
type: "button",
onClick: () => {
setCropKey(null);
setCropSrc("");
},
className: "text-zinc-400",
},
"✕"
)
),
h(
"p",
{ className: "text-[10px] text-zinc-500" },
"Chạm giữ kéo ảnh để căn chỉnh khung, dùng thanh trượt bên dưới để thu phóng."
),
h(
"div",
{
onPointerDown: (e: React.PointerEvent) => {
setDragging(true);
setDragStart({ x: e.clientX - cropOffset.x, y: e.clientY - cropOffset.y });
},
onPointerMove: (e: React.PointerEvent) => {
if (dragging) setCropOffset({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
},
onPointerUp: () => setDragging(false),
onPointerLeave: () => setDragging(false),
className:
"relative mx-auto flex cursor-grab touch-none items-center justify-center overflow-hidden border-2 border-pink-500 bg-zinc-900 active:cursor-grabbing " +
(cropAspect === "square" ? "h-60 w-60 rounded-full" : "h-28 w-full rounded-2xl"),
},
h("img", {
src: cropSrc,
alt: "Khung cắt",
draggable: false,
style: { transform: "translate(" + cropOffset.x + "px, " + cropOffset.y + "px) scale(" + cropZoom + ")" },
className: "max-h-none max-w-none select-none object-cover",
})
),
h(
"label",
{ className: "block text-[10px] font-bold" },
"Thu phóng: " + Math.round(cropZoom * 100) + "%",
h("input", {
type: "range",
min: 0.5,
max: 3,
step: 0.05,
value: cropZoom,
onChange: (e: React.ChangeEvent<HTMLInputElement>) => setCropZoom(Number(e.target.value)),
className: "mt-1 w-full accent-pink-600",
})
),
h(
"div",
{ className: "flex gap-2" },
h(
"button",
{
type: "button",
onClick: () => {
setCropKey(null);
setCropSrc("");
},
className: "flex-1 rounded-xl border border-zinc-200 py-2.5 text-xs font-bold dark:border-zinc-700",
},
"Hủy"
),
h(
"button",
{
type: "button",
onClick: confirmCrop,
className: "flex-1 rounded-xl bg-pink-600 py-2.5 text-xs font-bold text-white dark:bg-violet-600",
},
"Áp dụng ngay"
)
)
)
)
);
}

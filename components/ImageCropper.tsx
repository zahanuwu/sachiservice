"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

type CropKind = "avatar" | "banner" | "product" | "splash";

export default function ImageCropper({
  source,
  kind,
  onSave,
  onClose,
}: {
  source: string;
  kind: CropKind;
  onSave: (value: string) => void;
  onClose: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const ratio = kind === "banner" ? 3 : kind === "product" ? 4 / 3 : kind === "splash" ? 9 / 19.5 : 1;
  const out = kind === "banner" ? { width: 960, height: 320 } : kind === "product" ? { width: 800, height: 600 } : kind === "splash" ? { width: 540, height: 1170 } : { width: 600, height: 600 };
  const frameClass = kind === "avatar" ? "h-[min(340px,calc(100vw-2rem))] w-[min(340px,calc(100vw-2rem))]" : kind === "product" ? "aspect-[4/3] w-[min(100%,453px)]" : kind === "splash" ? "h-[340px] w-[157px]" : "aspect-[3/1] w-full";

  useEffect(() => {
    const image = new Image();
    image.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const context = canvas.getContext("2d");
      if (!context) return;
      const scale = Math.max(out.width / image.width, out.height / image.height) * zoom;
      context.clearRect(0, 0, out.width, out.height);
      context.drawImage(image, (out.width - image.width * scale) / 2 + offset.x, (out.height - image.height * scale) / 2 + offset.y, image.width * scale, image.height * scale);
    };
    image.src = source;
  }, [source, zoom, offset.x, offset.y, out.height, out.width]);

  const save = () => {
    const canvas = canvasRef.current;
    if (canvas) onSave(canvas.toDataURL("image/jpeg", 0.9));
  };

  return typeof document !== "undefined" ? createPortal(<div className="fixed inset-0 z-[400] flex items-center justify-center bg-black/60 p-4 backdrop-blur-md">
    <section role="dialog" aria-modal="true" className="w-full max-w-lg rounded-3xl bg-white p-5 shadow-2xl dark:bg-zinc-950">
      <div className="flex items-center justify-between"><h2 className="font-black">Cắt ảnh {kind === "avatar" ? "Avatar · 1:1" : kind === "banner" ? "Banner · 3:1" : kind === "splash" ? "Splash iPhone · 9:16" : "Sản phẩm · 4:3"}</h2><button type="button" onClick={onClose} className="rounded-full px-3 py-1 text-xl">×</button></div>
      <div className="relative mt-4 flex h-[340px] w-full items-center justify-center overflow-hidden rounded-2xl bg-black"><canvas ref={canvasRef} width={out.width} height={out.height} onPointerDown={(event) => setDrag({ x: event.clientX - offset.x, y: event.clientY - offset.y })} onPointerMove={(event) => { if (drag) setOffset({ x: event.clientX - drag.x, y: event.clientY - drag.y }); }} onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)} className={`touch-none object-contain ${frameClass}`} style={{ boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.72)" }} /><span aria-hidden="true" className={`pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 border-2 border-white ${frameClass} bg-[linear-gradient(to_right,transparent_32.9%,rgba(255,255,255,.75)_33%,transparent_33.5%,transparent_66.2%,rgba(255,255,255,.75)_66.5%,transparent_67%),linear-gradient(to_bottom,transparent_32.9%,rgba(255,255,255,.75)_33%,transparent_33.5%,transparent_66.2%,rgba(255,255,255,.75)_66.5%,transparent_67%)]`} /><span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 border-l-4 border-t-4 border-white" /><span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 border-r-4 border-t-4 border-white" /><span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 border-l-4 border-b-4 border-white" /><span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 border-r-4 border-b-4 border-white" /></div>
      <label className="mt-4 block text-xs font-bold">Zoom · {Math.round(zoom * 100)}%<input type="range" min="1" max="3" step="0.05" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} className="mt-2 w-full accent-pink-500" /></label>
      {kind === "avatar" && <p className="mt-2 text-[10px] text-zinc-500">Khung vuông 1:1, đặt mặt vào vòng tròn gợi ý khi căn ảnh.</p>}
      <div className="mt-4 flex gap-2"><button type="button" onClick={onClose} className="flex-1 rounded-xl border border-zinc-200 py-2.5 text-xs font-bold dark:border-zinc-700">Hủy</button><button type="button" onClick={save} className="flex-1 rounded-xl bg-pink-600 py-2.5 text-xs font-bold text-white dark:bg-violet-600">Cắt & Lưu</button></div>
    </section>
  </div>, document.body) : null;
}

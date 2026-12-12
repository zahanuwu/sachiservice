"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import type { DiscordEffectLayerInput } from "@/data/sachiData";

function normalizeLayer(layer: DiscordEffectLayerInput) {
  return typeof layer === "string" ? { src: layer } : layer;
}

export function DiscordEffectLayers({
  layers,
  className,
  style,
}: {
  layers: DiscordEffectLayerInput[];
  className: string;
  style?: CSSProperties;
}) {
  const normalizedLayers = layers.map(normalizeLayer);
  const timelineKey = JSON.stringify(normalizedLayers);
  const [playback, setPlayback] = useState<{ key: string; cycles: Record<number, number> }>({
    key: "",
    cycles: {},
  });

  useEffect(() => {
    const timeline = JSON.parse(timelineKey) as ReturnType<typeof normalizeLayer>[];
    let disposed = false;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const updateCycles = (update: (current: Record<number, number>) => Record<number, number>) => {
      setPlayback((current) => ({
        key: timelineKey,
        cycles: update(current.key === timelineKey ? current.cycles : {}),
      }));
    };
    const schedule = (callback: () => void, delay: number) => {
      const timer = setTimeout(() => {
        timers.delete(timer);
        if (!disposed) callback();
      }, Math.max(0, delay));
      timers.add(timer);
    };

    const scheduleLayer = (
      layer: ReturnType<typeof normalizeLayer>,
      index: number,
      cycle: number,
      delay: number,
    ) => {
      schedule(() => {
        updateCycles((current) => ({ ...current, [index]: cycle }));
        const duration = Math.max(0, Number(layer.duration) || 0);
        const loopDelay = Math.max(0, Number(layer.loopDelay) || 0);
        if (duration > 0) {
          schedule(() => {
            updateCycles((current) => {
              if (current[index] !== cycle) return current;
              const next = { ...current };
              delete next[index];
              return next;
            });
          }, duration);
        }
        if (layer.loop && duration + loopDelay > 0) {
          scheduleLayer(layer, index, cycle + 1, duration + loopDelay);
        }
      }, delay);
    };

    timeline.forEach((layer, index) => {
      scheduleLayer(layer, index, 1, Math.max(0, Number(layer.start) || 0));
    });

    return () => {
      disposed = true;
      timers.forEach(clearTimeout);
    };
  }, [timelineKey]);

  const cycles = playback.key === timelineKey ? playback.cycles : {};
  return (
    <>
      {normalizedLayers.map((layer, index) => {
        const cycle = cycles[index];
        if (!cycle || !layer.src) return null;
        return (
          <img
            key={`${index}-${cycle}`}
            src={layer.src}
            alt=""
            aria-hidden="true"
            className={className}
            style={{ ...style, zIndex: layer.zIndex ?? style?.zIndex }}
          />
        );
      })}
    </>
  );
}

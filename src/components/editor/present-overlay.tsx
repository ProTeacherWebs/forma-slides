"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowsInSimple,
  ArrowsOutSimple,
  CaretLeft,
  CaretRight,
  X,
} from "@phosphor-icons/react";
import { Slide, ThemeDefinition } from "@/types/presentation";
import { SlideRenderer } from "@/components/editor/slide-renderer";
import { cn } from "@/lib/utils";

interface PresentOverlayProps {
  open: boolean;
  slides: Slide[];
  initialIndex: number;
  theme: ThemeDefinition;
  onClose: () => void;
}

export function PresentOverlay({
  open,
  slides,
  initialIndex,
  theme,
  onClose,
}: PresentOverlayProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(initialIndex);
  const [scale, setScale] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);

  useEffect(() => {
    setIndex(initialIndex);
  }, [initialIndex, open]);

  useEffect(() => {
    if (!open) return;
    const updateScale = () => {
      const vw = window.innerWidth - 32;
      const vh = window.innerHeight - 64;
      setScale(Math.min(vw / 1280, vh / 720, 1.5));
    };
    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, [open]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => {
    if (!open) return;
    let hideTimer: ReturnType<typeof setTimeout> | null = null;
    const resetTimer = () => {
      setControlsVisible(true);
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(() => setControlsVisible(false), 2500);
    };
    resetTimer();
    window.addEventListener("mousemove", resetTimer);
    return () => {
      if (hideTimer) clearTimeout(hideTimer);
      window.removeEventListener("mousemove", resetTimer);
    };
  }, [open, index]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (document.fullscreenElement) {
          void document.exitFullscreen().catch(() => {});
        }
        onClose();
      } else if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") {
        e.preventDefault();
        setIndex((i) => Math.min(slides.length - 1, i + 1));
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        setIndex((i) => Math.max(0, i - 1));
      } else if (e.key === "Home") {
        e.preventDefault();
        setIndex(0);
      } else if (e.key === "End") {
        e.preventDefault();
        setIndex(Math.max(0, slides.length - 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, slides.length, onClose]);

  if (!open || !slides[index]) return null;

  const progressPct = ((index + 1) / Math.max(1, slides.length)) * 100;

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && rootRef.current?.requestFullscreen) {
        await rootRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen errors if blocked by browser policy
    }
  };

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label="Режим полноэкранного просмотра"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B0B0A]"
    >
      {/* Top thin progress bar */}
      <div className="fixed top-0 right-0 left-0 z-50 h-[3px] bg-white/10">
        <div
          className="h-full bg-[var(--accent-primary)] transition-all duration-200"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Stage with click-left / click-right navigation zones */}
      <div
        className="relative overflow-hidden rounded-[6px] shadow-2xl"
        style={{
          width: 1280 * scale,
          height: 720 * scale,
        }}
      >
        <div
          className="origin-top-left"
          style={{
            width: 1280,
            height: 720,
            transform: `scale(${scale})`,
          }}
        >
          <SlideRenderer slide={slides[index]} theme={theme} />
        </div>

        <button
          type="button"
          aria-label="Предыдущий слайд"
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          className="absolute inset-y-0 left-0 w-1/4 cursor-w-resize bg-transparent focus:outline-none"
        />
        <button
          type="button"
          aria-label="Следующий слайд"
          onClick={() => setIndex((i) => Math.min(slides.length - 1, i + 1))}
          className="absolute inset-y-0 right-0 w-3/4 cursor-e-resize bg-transparent focus:outline-none"
        />
      </div>

      {/* Auto-hiding bottom controls */}
      <div
        className={cn(
          "fixed bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/15 bg-[#191917]/90 px-3 py-1.5 text-white backdrop-blur-md transition-opacity duration-200",
          controlsVisible ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
      >
        <button
          type="button"
          disabled={index === 0}
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          aria-label="Предыдущий слайд"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10 disabled:opacity-35 cursor-pointer"
        >
          <CaretLeft size={16} weight="bold" />
        </button>
        <span className="px-2 font-mono text-xs">
          {index + 1} / {slides.length}
        </span>
        <button
          type="button"
          disabled={index === slides.length - 1}
          onClick={() => setIndex((i) => Math.min(slides.length - 1, i + 1))}
          aria-label="Следующий слайд"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10 disabled:opacity-35 cursor-pointer"
        >
          <CaretRight size={16} weight="bold" />
        </button>

        <div className="mx-1 h-4 w-px bg-white/15" />

        <button
          type="button"
          onClick={() => void toggleFullscreen()}
          title={isFullscreen ? "Выйти из полного экрана" : "На весь экран"}
          aria-label={isFullscreen ? "Выйти из полного экрана" : "На весь экран"}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
        >
          {isFullscreen ? <ArrowsInSimple size={15} /> : <ArrowsOutSimple size={15} />}
        </button>

        <button
          type="button"
          onClick={() => {
            if (document.fullscreenElement) {
              void document.exitFullscreen().catch(() => {});
            }
            onClose();
          }}
          aria-label="Выйти из просмотра"
          className="inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs hover:bg-white/10 cursor-pointer"
        >
          <X size={14} weight="bold" />
          <span>Выход</span>
        </button>
      </div>
    </div>
  );
}

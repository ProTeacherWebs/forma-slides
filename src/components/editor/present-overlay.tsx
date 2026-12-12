"use client";

import React, { useEffect, useState } from "react";
import { CaretLeft, CaretRight, X } from "@phosphor-icons/react";
import { Slide, ThemeDefinition } from "@/types/presentation";
import { SlideRenderer } from "@/components/editor/slide-renderer";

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
  const [index, setIndex] = useState(initialIndex);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    setIndex(initialIndex);
  }, [initialIndex, open]);

  useEffect(() => {
    if (!open) return;
    const updateScale = () => {
      const vw = window.innerWidth - 48;
      const vh = window.innerHeight - 96;
      setScale(Math.min(vw / 1280, vh / 720, 1.3));
    };
    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        setIndex((i) => Math.min(slides.length - 1, i + 1));
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, slides.length, onClose]);

  if (!open || !slides[index]) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Режим полноэкранного просмотра"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B0B0A]"
    >
      <div
        className="overflow-hidden rounded-[6px] shadow-2xl"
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
      </div>

      {/* Minimal bottom controls */}
      <div className="fixed bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-[#191917]/90 px-3 py-1.5 text-white backdrop-blur-md">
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
          onClick={onClose}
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

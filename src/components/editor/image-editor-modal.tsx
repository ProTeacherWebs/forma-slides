"use client";

import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Check, Image as ImageIcon, UploadSimple, X } from "@phosphor-icons/react";
import { ImageElement } from "@/types/presentation";
import { cn } from "@/lib/utils";

interface ImageEditorModalProps {
  element: ImageElement | null;
  onSave: (next: ImageElement) => void;
  onClose: () => void;
}

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Не удалось прочитать файл"));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error("Неподдерживаемый формат изображения"));
      img.onload = () => {
        const maxDim = 1400;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const mime = file.type === "image/png" ? "image/png" : "image/jpeg";
        resolve(canvas.toDataURL(mime, 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function ImageEditorModal({
  element,
  onSave,
  onClose,
}: ImageEditorModalProps) {
  const [draft, setDraft] = useState<ImageElement | null>(() =>
    element ? structuredClone(element) : null
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(element ? structuredClone(element) : null);
    setError(null);
  }, [element]);

  if (!element || !draft) return null;

  const handleFileChange = async (file: File) => {
    try {
      setError(null);
      const dataUrl = await compressImageFile(file);
      setDraft((prev) => (prev ? { ...prev, src: dataUrl } : prev));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка загрузки изображения");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="image-editor-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.16 }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[10px] border border-hairline bg-surface"
        style={{ boxShadow: "var(--shadow-modal)" }}
      >
        <div className="flex items-center justify-between border-b border-hairline px-5 py-3.5">
          <div className="flex items-center gap-2">
            <ImageIcon size={18} className="text-muted" />
            <h2 id="image-editor-title" className="text-base font-semibold text-ink">
              Настройка изображения
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть настройку изображения"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-muted hover:bg-recess hover:text-ink cursor-pointer"
          >
            <X size={16} weight="bold" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-3">
              <div>
                <span className="block text-xs font-medium text-muted">Загрузить с устройства</span>
                <label className="mt-1.5 flex h-24 cursor-pointer flex-col items-center justify-center rounded-[6px] border border-dashed border-hairline bg-recess px-3 text-center hover:border-[var(--accent-primary)] hover:bg-chrome">
                  <UploadSimple size={20} className="text-muted" />
                  <span className="mt-1 text-xs font-medium text-ink">
                    Выбрать PNG, JPG или WebP
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleFileChange(f);
                    }}
                  />
                </label>
                {error && <p className="mt-1 text-xs text-[var(--status-danger)]">{error}</p>}
              </div>

              <div>
                <label htmlFor="img-url-input" className="block text-xs font-medium text-muted">
                  Или прямая ссылка (URL)
                </label>
                <input
                  id="img-url-input"
                  type="url"
                  value={draft.src}
                  onChange={(e) => setDraft({ ...draft, src: e.target.value })}
                  className="mt-1 h-9 w-full rounded-[6px] border border-hairline bg-recess px-2.5 text-xs text-ink focus:border-[var(--accent-primary)] focus:bg-surface focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="img-alt-input" className="block text-xs font-medium text-muted">
                  Описание (Alt)
                </label>
                <input
                  id="img-alt-input"
                  type="text"
                  value={draft.alt}
                  onChange={(e) => setDraft({ ...draft, alt: e.target.value })}
                  className="mt-1 h-9 w-full rounded-[6px] border border-hairline bg-recess px-2.5 text-xs text-ink focus:border-[var(--accent-primary)] focus:bg-surface focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="h-44 overflow-hidden rounded-[6px] border border-hairline bg-recess p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={draft.src}
                  alt={draft.alt}
                  className="h-full w-full"
                  style={{
                    objectFit: draft.objectFit,
                    borderRadius: draft.borderRadius ?? 6,
                  }}
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-muted">Масштабирование</span>
                <div className="mt-1 grid grid-cols-2 gap-1.5">
                  {[
                    { id: "cover" as const, label: "Заполнить (Cover)" },
                    { id: "contain" as const, label: "Вписать (Contain)" },
                  ].map((fit) => (
                    <button
                      key={fit.id}
                      type="button"
                      onClick={() => setDraft({ ...draft, objectFit: fit.id })}
                      className={cn(
                        "rounded-[6px] border py-1.5 text-xs font-medium cursor-pointer",
                        draft.objectFit === fit.id
                          ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                          : "border-hairline bg-chrome text-ink"
                      )}
                    >
                      {fit.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-muted">Скругление углов</span>
                  <span className="font-mono text-ink">{draft.borderRadius ?? 6}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={32}
                  value={draft.borderRadius ?? 6}
                  onChange={(e) =>
                    setDraft({ ...draft, borderRadius: Number(e.target.value) })
                  }
                  className="forma-slider mt-2 w-full"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-hairline bg-chrome px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-[6px] border border-hairline bg-surface px-4 text-xs font-medium text-ink hover:bg-recess cursor-pointer"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(draft);
              onClose();
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--accent-primary)] px-4 text-xs font-medium text-white hover:bg-[var(--accent-hover)] cursor-pointer"
          >
            <Check size={14} weight="bold" />
            <span>Применить</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}

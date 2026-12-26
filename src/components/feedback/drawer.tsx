"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { usePrefs } from "@/components/prefs/prefs-provider";

/** Right-hand slide-over panel; full screen on phones. */
export function Drawer({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  width = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: "md" | "lg";
}) {
  const { t } = usePrefs();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const first = panel.current?.querySelector<HTMLElement>("input:not([type=hidden]),textarea,select,button");
    first?.focus();
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={title}>
      <button
        type="button"
        aria-label={t("Close")}
        onClick={onClose}
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
      />
      <div
        ref={panel}
        className={cn(
          "absolute inset-y-0 end-0 flex w-full flex-col border-s border-line bg-sidebar shadow-[var(--shadow-pop)]",
          width === "lg" ? "sm:max-w-[720px]" : "sm:max-w-[560px]",
        )}
      >
        <header className="flex items-start gap-4 border-b border-line-soft px-5 py-4 sm:px-6">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[15px] font-medium text-ink">{title}</h2>
            {description ? <p className="mt-0.5 text-[12.5px] text-muted">{description}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid size-8 place-items-center rounded-lg text-faint transition-colors hover:bg-raised hover:text-ink"
            aria-label={t("Close panel")}
          >
            <X className="size-4" strokeWidth={1.7} />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto">{children}</div>
        {footer ? <footer className="border-t border-line-soft px-5 py-3.5 sm:px-6">{footer}</footer> : null}
      </div>
    </div>
  );
}

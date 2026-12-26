"use client";

import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { usePrefs } from "./prefs-provider";

/** Language (عربي / English) and light / dark switches. */
export function PrefsToggles({ compact = false, className }: { compact?: boolean; className?: string }) {
  const { lang, setLang, theme, setTheme, t } = usePrefs();
  const btn =
    "grid h-8 place-items-center rounded-lg border border-line-soft bg-canvas/60 text-[12px] font-medium text-muted transition-colors hover:border-line hover:text-ink";
  return (
    <div className={cn("flex gap-1.5", compact && "flex-col", className)}>
      <button
        type="button"
        onClick={() => setLang(lang === "ar" ? "en" : "ar")}
        className={cn(btn, compact ? "w-full" : "flex-1 px-2.5")}
        aria-label={lang === "ar" ? "Switch to English" : "التحويل إلى العربية"}
        title={lang === "ar" ? "English" : "عربي"}
        lang={lang === "ar" ? "en" : "ar"}
      >
        {compact ? (lang === "ar" ? "EN" : "ع") : lang === "ar" ? "English" : "عربي"}
      </button>
      <button
        type="button"
        onClick={() => setTheme(theme === "light" ? "dark" : "light")}
        className={cn(btn, compact ? "w-full" : "flex-1 px-2.5")}
        aria-label={theme === "light" ? t("Switch to dark mode") : t("Switch to light mode")}
        title={theme === "light" ? t("Dark mode") : t("Light mode")}
      >
        <span className="flex items-center gap-1.5">
          {theme === "light" ? <Moon className="size-3.5" strokeWidth={1.8} /> : <Sun className="size-3.5" strokeWidth={1.8} />}
          {!compact && (theme === "light" ? t("Dark") : t("Light"))}
        </span>
      </button>
    </div>
  );
}

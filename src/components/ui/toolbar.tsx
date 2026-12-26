"use client";

import type { LucideIcon } from "lucide-react";
import { Search, X } from "lucide-react";
import type { Option } from "@/lib/entities/options";
import { cn } from "@/lib/utils/cn";
import { usePrefs } from "@/components/prefs/prefs-provider";

export function Toolbar({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("mb-4 flex flex-wrap items-center gap-2", className)}>{children}</div>;
}

export function SearchInput({
  value,
  onChange,
  placeholder = "Search",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const { t } = usePrefs();
  return (
    <div className="relative w-full sm:w-64">
      <Search className="pointer-events-none absolute start-3 top-1/2 size-3.5 -translate-y-1/2 text-faint" strokeWidth={1.8} />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t(placeholder)}
        aria-label={t(placeholder)}
        className="h-9 w-full rounded-lg border border-line bg-card ps-8 pe-8 text-[13px] text-ink placeholder:text-faint transition-colors focus:border-accent/50 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="absolute end-2 top-1/2 grid size-5 -translate-y-1/2 place-items-center rounded text-faint hover:text-ink"
          aria-label={t("Clear search")}
        >
          <X className="size-3" />
        </button>
      )}
    </div>
  );
}

export function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: Option[];
}) {
  const { t } = usePrefs();
  return (
    <label className="relative">
      <span className="sr-only">{t(label)}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-9 appearance-none rounded-lg border bg-card ps-3 pe-8 text-[12.5px] transition-colors focus:outline-none",
          value ? "border-accent/40 text-ink" : "border-line text-muted hover:text-ink",
        )}
      >
        <option value="">{t(label)}: {t("All")}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {t(label)}: {t(o.label)}
          </option>
        ))}
      </select>
      <svg className="pointer-events-none absolute end-2.5 top-1/2 size-3 -translate-y-1/2 text-faint" viewBox="0 0 12 12" aria-hidden>
        <path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    </label>
  );
}

export function Segmented<V extends string>({
  value,
  onChange,
  items,
  label,
}: {
  value: V;
  onChange: (v: V) => void;
  items: { value: V; label: string; icon?: LucideIcon; count?: number }[];
  label: string;
}) {
  const { t } = usePrefs();
  return (
    <div role="tablist" aria-label={t(label)} className="inline-flex max-w-full overflow-x-auto rounded-lg border border-line bg-card p-0.5">
      {items.map((it) => {
        const Icon = it.icon;
        const on = it.value === value;
        return (
          <button
            key={it.value}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(it.value)}
            title={t(it.label)}
            className={cn(
              "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[12.5px] transition-colors",
              on ? "bg-raised text-ink shadow-[var(--shadow-card)]" : "text-muted hover:text-ink",
            )}
          >
            {Icon && <Icon className={cn("size-3.5", on ? "text-accent" : "")} strokeWidth={1.7} />}
            <span className={Icon ? "hidden sm:inline" : undefined}>{t(it.label)}</span>
            {typeof it.count === "number" && <span className="tabular text-[11px] text-faint">{it.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

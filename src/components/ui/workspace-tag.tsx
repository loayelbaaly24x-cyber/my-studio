"use client";

import type { WorkspaceKind } from "@/lib/types";
import { cn } from "@/lib/utils/cn";
import { usePrefs } from "@/components/prefs/prefs-provider";

const STYLES: Record<WorkspaceKind, { label: string; dot: string }> = {
  personal_brand: { label: "Personal", dot: "bg-steel" },
  qatfa: { label: "QATFA", dot: "bg-accent" },
};

export function WorkspaceTag({ kind, className }: { kind: WorkspaceKind; className?: string }) {
  const { t } = usePrefs();
  const s = STYLES[kind];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border border-line-soft bg-raised px-1.5 py-0.5 text-[11px] text-muted",
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", s.dot)} aria-hidden />
      {t(s.label)}
    </span>
  );
}

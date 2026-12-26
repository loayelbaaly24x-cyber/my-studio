"use client";

import { useCallback, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Camera, Check, ChevronsUpDown, Shirt } from "lucide-react";
import { WORKSPACE_ROUTES } from "@/lib/constants";
import { useDismiss } from "@/lib/hooks/use-dismiss";
import { useLocalPreference } from "@/lib/hooks/use-local-preference";
import type { WorkspaceKind } from "@/lib/types";
import { cn } from "@/lib/utils/cn";
import { usePrefs } from "@/components/prefs/prefs-provider";

const OPTIONS: { kind: WorkspaceKind; name: string; detail: string; icon: typeof Camera }[] = [
  { kind: "personal_brand", name: "Personal Brand", detail: "Video · Editing · Modeling", icon: Camera },
  { kind: "qatfa", name: "QATFA", detail: "قطفة · Fashion brand", icon: Shirt },
];

export function WorkspaceSwitcher({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const { t } = usePrefs();
  const pathname = usePathname();
  const router = useRouter();
  const [stored, setStored] = useLocalPreference<WorkspaceKind>("studio-workspace", "personal_brand");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  const current: WorkspaceKind = pathname.startsWith(WORKSPACE_ROUTES.qatfa)
    ? "qatfa"
    : pathname.startsWith(WORKSPACE_ROUTES.personal_brand)
      ? "personal_brand"
      : stored;
  const active = OPTIONS.find((o) => o.kind === current) ?? OPTIONS[0]!;
  const ActiveIcon = active.icon;

  function choose(kind: WorkspaceKind) {
    setStored(kind);
    setOpen(false);
    onNavigate?.();
    router.push(WORKSPACE_ROUTES[kind]);
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={collapsed ? `${t("Workspace")}: ${t(active.name)}` : undefined}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-lg border border-line bg-card text-start transition-colors duration-150 hover:border-line-strong",
          collapsed ? "h-10 justify-center" : "h-12 px-2.5",
        )}
      >
        <span className="grid size-7 shrink-0 place-items-center rounded-md bg-accent/10 text-accent">
          <ActiveIcon className="size-[15px]" strokeWidth={1.7} />
        </span>
        {!collapsed && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12.5px] font-medium text-ink">{t(active.name)}</span>
              <span className="block truncate text-[11px] text-faint">{t(active.detail)}</span>
            </span>
            <ChevronsUpDown className="size-3.5 shrink-0 text-faint" strokeWidth={1.8} />
          </>
        )}
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t("Switch workspace")}
          className={cn(
            "absolute z-50 mt-1.5 w-60 rounded-xl border border-line bg-card p-1.5 shadow-[var(--shadow-pop)]",
            collapsed ? "start-full top-0 ms-2 mt-0" : "start-0 end-0 w-auto",
          )}
        >
          <p className="px-2 pb-1 pt-1.5 text-[10.5px] font-medium uppercase tracking-[0.14em] text-faint">
            {t("Workspaces")}
          </p>
          {OPTIONS.map((o) => {
            const Icon = o.icon;
            const selected = o.kind === current;
            return (
              <button
                key={o.kind}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => choose(o.kind)}
                className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-start transition-colors hover:bg-raised"
              >
                <span className="grid size-7 shrink-0 place-items-center rounded-md border border-line bg-raised text-muted">
                  <Icon className="size-[15px]" strokeWidth={1.7} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] font-medium text-ink">{t(o.name)}</span>
                  <span className="block truncate text-[11px] text-faint">{t(o.detail)}</span>
                </span>
                {selected && <Check className="size-3.5 text-accent" strokeWidth={2} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

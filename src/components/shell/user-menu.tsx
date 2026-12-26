"use client";

import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { ChevronsUpDown, LogOut, Settings } from "lucide-react";
import { useDismiss } from "@/lib/hooks/use-dismiss";
import { cn } from "@/lib/utils/cn";
import { usePrefs } from "@/components/prefs/prefs-provider";

export interface ShellUser {
  name: string;
  email: string;
  initials: string;
  title: string | null;
}

export function UserMenu({
  user,
  collapsed,
  onNavigate,
}: {
  user: ShellUser;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const { t } = usePrefs();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        title={collapsed ? user.name : undefined}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-lg text-start transition-colors hover:bg-raised",
          collapsed ? "h-10 justify-center" : "h-11 px-2",
        )}
      >
        <span className="grid size-7 shrink-0 place-items-center rounded-full border border-line bg-raised text-[11px] font-semibold tracking-wide text-accent">
          {user.initials}
        </span>
        {!collapsed && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12.5px] font-medium text-ink">{user.name}</span>
              <span className="block truncate text-[11px] text-faint">{user.title ?? user.email}</span>
            </span>
            <ChevronsUpDown className="size-3.5 shrink-0 text-faint" strokeWidth={1.8} />
          </>
        )}
      </button>

      {open && (
        <div
          role="menu"
          className={cn(
            "absolute bottom-full z-50 mb-1.5 w-56 rounded-xl border border-line bg-card p-1.5 shadow-[var(--shadow-pop)]",
            collapsed ? "start-full bottom-0 mb-0 ms-2" : "start-0",
          )}
        >
          <div className="border-b border-line-soft px-2 pb-2 pt-1.5">
            <p className="truncate text-[12.5px] font-medium text-ink">{user.name}</p>
            <p className="truncate text-[11.5px] text-faint">{user.email}</p>
          </div>
          <div className="pt-1">
            <Link
              href="/settings"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onNavigate?.();
              }}
              className="flex h-8 items-center gap-2 rounded-md px-2 text-[12.5px] text-muted transition-colors hover:bg-raised hover:text-ink"
            >
              <Settings className="size-3.5" strokeWidth={1.7} /> {t("Settings")}
            </Link>
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                role="menuitem"
                className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-[12.5px] text-muted transition-colors hover:bg-raised hover:text-rose"
              >
                <LogOut className="size-3.5" strokeWidth={1.7} /> {t("Sign out")}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

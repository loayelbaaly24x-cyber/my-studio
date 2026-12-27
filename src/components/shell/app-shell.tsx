"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Menu, Search, X } from "lucide-react";
import { useLocalPreference } from "@/lib/hooks/use-local-preference";
import { ConfirmProvider } from "@/components/feedback/confirm";
import { Toaster } from "@/components/feedback/toaster";
import { CommandPalette, openSearch } from "@/components/search/command-palette";
import { Sidebar } from "./sidebar";
import type { ShellUser } from "./user-menu";
import { usePrefs } from "@/components/prefs/prefs-provider";
import { NotificationBell } from "@/components/notifications/notification-bell";

export function AppShell({ user, unread = 0, children }: { user: ShellUser; unread?: number; children: ReactNode }) {
  const { t } = usePrefs();
  const [mode, setMode] = useLocalPreference<"expanded" | "collapsed">("studio-sidebar", "expanded");
  const collapsed = mode === "collapsed";
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname();

  // Mirror the preference on <html> so the width variable applies before hydration too.
  useEffect(() => {
    if (collapsed) document.documentElement.dataset.sidebar = "collapsed";
    else delete document.documentElement.dataset.sidebar;
  }, [collapsed]);

  // Lock page scroll while the mobile drawer is open.
  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawerOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const toggle = useCallback(() => setMode(collapsed ? "expanded" : "collapsed"), [collapsed, setMode]);

  return (
    <Toaster>
    <ConfirmProvider>
    <div className="min-h-dvh">
      {/* Desktop sidebar */}
      <aside
        className="fixed inset-y-0 start-0 z-30 hidden w-[var(--sidebar-w)] border-e border-line-soft transition-[width] duration-200 ease-[var(--ease-out-soft)] lg:block"
        aria-label={t("Sidebar")}
      >
        <Sidebar user={user} collapsed={collapsed} onToggleCollapsed={toggle} variant="desktop" unread={unread} />
      </aside>

      {/* Mobile / tablet top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line-soft bg-canvas/85 px-4 backdrop-blur-md lg:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="grid size-9 place-items-center rounded-lg border border-line bg-card text-muted transition-colors hover:text-ink"
          aria-label={t("Open navigation")}
          aria-expanded={drawerOpen}
        >
          <Menu className="size-4" strokeWidth={1.7} />
        </button>
        <span className="text-[12px] font-semibold tracking-[0.22em] text-ink">{t("MY STUDIO")}</span>
        <NotificationBell initialUnread={unread} className="ms-auto" />
        <button
          type="button"
          onClick={openSearch}
          className="grid size-9 place-items-center rounded-lg border border-line bg-card text-muted transition-colors hover:text-ink"
          aria-label={t("Search")}
        >
          <Search className="size-4" strokeWidth={1.7} />
        </button>
        <span className="grid size-8 place-items-center rounded-full border border-line bg-raised text-[11px] font-semibold text-accent">
          {user.initials}
        </span>
      </header>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={t("Navigation")}>
          <button
            type="button"
            className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={closeDrawer}
            aria-label={t("Close navigation")}
          />
          <div className="absolute inset-y-0 start-0 w-[280px] max-w-[85vw] border-e border-line shadow-[var(--shadow-pop)]">
            <button
              type="button"
              onClick={closeDrawer}
              className="absolute end-3 top-3.5 z-10 grid size-7 place-items-center rounded-md text-faint hover:bg-raised hover:text-ink"
              aria-label={t("Close navigation")}
            >
              <X className="size-4" strokeWidth={1.7} />
            </button>
            <Sidebar key={pathname} user={user} collapsed={false} onNavigate={closeDrawer} variant="drawer" />
          </div>
        </div>
      )}

      <div className="transition-[padding] duration-200 ease-[var(--ease-out-soft)] lg:ps-[var(--sidebar-w)]">
        <main className="mx-auto w-full max-w-[1320px] px-4 pb-16 pt-6 sm:px-6 lg:px-10 lg:pt-10">
          {children}
        </main>
      </div>
      <CommandPalette />
    </div>
    </ConfirmProvider>
    </Toaster>
  );
}

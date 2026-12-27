"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChevronDown, PanelLeftClose, PanelLeftOpen, Search } from "lucide-react";
import { openSearch } from "@/components/search/command-palette";
import { PrefsToggles } from "@/components/prefs/prefs-toggles";
import { cn } from "@/lib/utils/cn";
import { isActive, PRIMARY_NAV, SETTINGS_NAV, type NavItem } from "./nav-config";
import { WorkspaceSwitcher } from "./workspace-switcher";
import { UserMenu, type ShellUser } from "./user-menu";
import { usePrefs } from "@/components/prefs/prefs-provider";
import { NotificationBell } from "@/components/notifications/notification-bell";

interface SidebarProps {
  user: ShellUser;
  collapsed: boolean;
  onToggleCollapsed?: () => void;
  onNavigate?: () => void;
  variant: "desktop" | "drawer";
  unread?: number;
}

export function Sidebar({ user, collapsed, onToggleCollapsed, onNavigate, variant, unread = 0 }: SidebarProps) {
  const { t } = usePrefs();
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col bg-sidebar">
      {/* Brand */}
      <div className={cn("flex h-14 shrink-0 items-center", collapsed ? "justify-center px-0" : "px-4")}>
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="group flex items-center gap-2.5 rounded-md"
          aria-label={t("MY STUDIO home")}
        >
          <span className="grid size-7 place-items-center rounded-md border border-line bg-card">
            <svg viewBox="0 0 24 24" className="size-3.5" aria-hidden>
              <path
                d="M5 18V6l7 7 7-7v12"
                fill="none"
                stroke="var(--color-accent)"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          {!collapsed && (
            <span className="text-[12.5px] font-semibold tracking-[0.22em] text-ink">
              {t("MY STUDIO")}
            </span>
          )}
        </Link>
        {variant === "desktop" && !collapsed && <NotificationBell initialUnread={unread} className="ms-auto size-7 border-transparent bg-transparent" />}
        {variant === "desktop" && !collapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="ms-1 grid size-7 place-items-center rounded-md text-faint transition-colors hover:bg-raised hover:text-ink"
            aria-label={t("Collapse sidebar")}
            title={t("Collapse sidebar")}
          >
            <PanelLeftClose className="size-4 rtl:-scale-x-100" strokeWidth={1.6} />
          </button>
        )}
      </div>

      {/* Workspace switcher */}
      <div className={cn("shrink-0 pb-3", collapsed ? "px-3" : "px-3")}>
        <WorkspaceSwitcher collapsed={collapsed} onNavigate={onNavigate} />
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            openSearch();
          }}
          className={cn(
            "mt-2 flex h-8 w-full items-center gap-2 rounded-lg border border-line-soft bg-canvas/60 text-[12.5px] text-faint transition-colors hover:border-line hover:text-muted",
            collapsed ? "justify-center px-0" : "px-2.5",
          )}
          aria-label={t("Search (Ctrl K)")}
          title={t("Search (Ctrl K)")}
        >
          <Search className="size-3.5" strokeWidth={1.8} />
          {!collapsed && (
            <>
              <span>{t("Search")}</span>
              <kbd className="ms-auto rounded border border-line px-1 text-[10px]">{t("Ctrl K")}</kbd>
            </>
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label={t("Main")} className="flex-1 overflow-y-auto px-3 pb-3">
        <p
          className={cn(
            "px-2 pb-1.5 pt-2 text-[10.5px] font-medium uppercase tracking-[0.14em] text-faint",
            collapsed && "sr-only",
          )}
        >
          {t("Studio")}
        </p>
        <ul className="space-y-0.5">
          {PRIMARY_NAV.map((item) => (
            <NavEntry
              key={item.href}
              item={item}
              pathname={pathname}
              collapsed={collapsed}
              onNavigate={onNavigate}
            />
          ))}
        </ul>
      </nav>

      {/* Footer */}
      <div className="shrink-0 space-y-1 border-t border-line-soft p-3">
        <ul>
          <NavEntry
            item={SETTINGS_NAV}
            pathname={pathname}
            collapsed={collapsed}
            onNavigate={onNavigate}
          />
        </ul>
        {variant === "desktop" && collapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="flex h-9 w-full items-center justify-center rounded-lg text-faint transition-colors hover:bg-raised hover:text-ink"
            aria-label={t("Expand sidebar")}
            title={t("Expand sidebar")}
          >
            <PanelLeftOpen className="size-4 rtl:-scale-x-100" strokeWidth={1.6} />
          </button>
        )}
        <PrefsToggles compact={collapsed} className="pb-1 pt-0.5" />
        <UserMenu user={user} collapsed={collapsed} onNavigate={onNavigate} />
      </div>
    </div>
  );
}

function NavEntry({
  item,
  pathname,
  collapsed,
  onNavigate,
}: {
  item: NavItem;
  pathname: string;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const { t } = usePrefs();
  const active = isActive(pathname, item.href);
  const [open, setOpen] = useState(active);
  const expanded = Boolean(item.children) && !collapsed && (open || active);
  const Icon = item.icon;

  return (
    <li>
      <div className="relative flex items-center">
        <Link
          href={item.href}
          onClick={onNavigate}
          title={collapsed ? t(item.label) : undefined}
          aria-current={active && !item.children ? "page" : undefined}
          className={cn(
            "group relative flex h-9 flex-1 items-center gap-2.5 rounded-lg text-[13px] transition-colors duration-150",
            collapsed ? "justify-center px-0" : "px-2.5",
            active ? "bg-raised text-ink" : "text-muted hover:bg-raised/60 hover:text-ink",
          )}
        >
          {active && (
            <span
              className="absolute inset-y-2 start-0 w-[2px] rounded-full bg-accent"
              aria-hidden
            />
          )}
          <Icon
            className={cn("size-[17px] shrink-0", active ? "text-accent" : "text-faint group-hover:text-muted")}
            strokeWidth={1.6}
          />
          {!collapsed && <span className="truncate">{t(item.label)}</span>}
        </Link>
        {item.children && !collapsed && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="absolute end-1 grid size-7 place-items-center rounded-md text-faint transition-colors hover:bg-card hover:text-ink"
            aria-label={t(expanded ? "Collapse {thing}" : "Expand {thing}", { thing: t(item.label) })}
            aria-expanded={expanded}
          >
            <ChevronDown
              className={cn("size-3.5 transition-transform duration-200", expanded ? "" : "-rotate-90 rtl:rotate-90")}
              strokeWidth={1.8}
            />
          </button>
        )}
      </div>

      {expanded && item.children && (
        <ul className="relative mb-1 ms-[19px] mt-0.5 space-y-0.5 border-s border-line-soft ps-2.5">
          {item.children.map((child) => {
            const childActive = isActive(pathname, child.href, child.href === item.href);
            return (
              <li key={child.href} className="relative">
                {childActive && (
                  <span className="absolute -start-[11px] inset-y-1.5 w-px bg-accent" aria-hidden />
                )}
                <Link
                  href={child.href}
                  onClick={onNavigate}
                  aria-current={childActive ? "page" : undefined}
                  className={cn(
                    "flex h-8 items-center rounded-md px-2.5 text-[12.5px] transition-colors duration-150",
                    childActive ? "bg-raised/70 text-ink" : "text-muted hover:text-ink",
                  )}
                >
                  {t(child.label)}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}

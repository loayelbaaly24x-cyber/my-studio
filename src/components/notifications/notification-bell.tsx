"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useTransition } from "react";
import { Bell, BellRing, Settings2, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { usePrefs } from "@/components/prefs/prefs-provider";
import {
  clearNotifications,
  listNotifications,
  markAllNotificationsRead,
  type NotificationItem,
} from "@/lib/actions/notifications";

const UNREAD_EVENT = "studio:unread";

function timeAgo(iso: string, locale: string): string {
  const diff = (new Date(iso).getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(Math.round(diff), "second");
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  return rtf.format(Math.round(diff / 86400), "day");
}

export function NotificationBell({ initialUnread, className }: { initialUnread: number; className?: string }) {
  const { t, lang } = usePrefs();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(initialUnread);
  const [items, setItems] = useState<NotificationItem[] | null>(null);
  const [pending, start] = useTransition();

  // Keep the desktop and mobile bells in step.
  useEffect(() => {
    const on = (e: Event) => setUnread((e as CustomEvent<number>).detail);
    window.addEventListener(UNREAD_EVENT, on);
    return () => window.removeEventListener(UNREAD_EVENT, on);
  }, []);
  const broadcast = (n: number) => window.dispatchEvent(new CustomEvent(UNREAD_EVENT, { detail: n }));

  const load = useCallback(() => {
    start(async () => {
      const res = await listNotifications();
      setItems(res.items);
      if (res.unread > 0) {
        await markAllNotificationsRead();
      }
      broadcast(0);
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    load();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, load]);

  const clear = () =>
    start(async () => {
      await clearNotifications();
      const res = await listNotifications();
      setItems(res.items);
    });

  const locale = lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB";
  const Icon = unread > 0 ? BellRing : Bell;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "relative grid size-9 place-items-center rounded-lg border border-line bg-card text-muted transition-colors hover:text-ink",
          className,
        )}
        aria-label={unread > 0 ? t("Notifications ({n} new)", { n: unread }) : t("Notifications")}
        aria-expanded={open}
      >
        <Icon className={cn("size-4", unread > 0 && "text-accent")} strokeWidth={1.7} />
        {unread > 0 && (
          <span className="tabular absolute -end-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-accent px-1 text-[10px] font-semibold text-accent-ink">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label={t("Notifications")}>
          <button type="button" className="absolute inset-0 bg-black/40 lg:bg-transparent" aria-label={t("Close")} onClick={() => setOpen(false)} />
          <div className="absolute inset-x-3 top-16 flex max-h-[75vh] flex-col overflow-hidden rounded-xl border border-line bg-card shadow-pop lg:inset-x-auto lg:start-[calc(var(--sidebar-w)+12px)] lg:top-3 lg:w-[380px]">
            <div className="flex items-center gap-2 border-b border-line-soft px-4 py-3">
              <p className="text-[13.5px] font-medium text-ink">{t("Notifications")}</p>
              <Link
                href="/settings#notifications"
                onClick={() => setOpen(false)}
                className="ms-auto grid size-7 place-items-center rounded-md text-faint hover:bg-raised hover:text-ink"
                aria-label={t("Notification settings")}
                title={t("Notification settings")}
              >
                <Settings2 className="size-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="grid size-7 place-items-center rounded-md text-faint hover:bg-raised hover:text-ink"
                aria-label={t("Close")}
              >
                <X className="size-3.5" />
              </button>
            </div>
            <div className="min-h-[120px] flex-1 overflow-y-auto">
              {items === null ? (
                <p className="px-4 py-6 text-center text-[12.5px] text-faint">{t("Loading…")}</p>
              ) : items.length === 0 ? (
                <div className="px-6 py-10 text-center">
                  <Bell className="mx-auto size-5 text-faint" strokeWidth={1.5} />
                  <p className="mt-2 text-[13px] text-muted">{t("No notifications yet")}</p>
                  <p className="mt-1 text-[12px] leading-relaxed text-faint">
                    {t("Reminders for shoots, client deliveries, deadlines, publishing and tasks will show up here.")}
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-line-soft">
                  {items.map((n) => (
                    <li key={n.id}>
                      <Link
                        href={n.url ?? "/dashboard"}
                        onClick={() => setOpen(false)}
                        className="flex gap-3 px-4 py-3 transition-colors hover:bg-raised"
                      >
                        <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read_at ? "bg-line-strong" : "bg-accent")} />
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13px] text-ink" dir="auto">{n.title}</span>
                          {n.body && <span className="mt-0.5 block text-[12.5px] text-muted" dir="auto">{n.body}</span>}
                          <span className="mt-1 block text-[11px] text-faint">{timeAgo(n.created_at, locale)}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {items && items.some((n) => n.read_at) && (
              <div className="border-t border-line-soft px-4 py-2.5 text-end">
                <button type="button" onClick={clear} disabled={pending} className="text-[12px] text-faint hover:text-ink disabled:opacity-50">
                  {t("Clear read notifications")}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

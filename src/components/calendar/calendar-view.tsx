"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, ChevronLeft, ChevronRight, MapPin, Plus } from "lucide-react";
import { EntityDrawer, type Row } from "@/components/forms/entity-drawer";
import type { RelationOption } from "@/components/forms/fields";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterSelect, Segmented, Toolbar } from "@/components/ui/toolbar";
import { WorkspaceTag } from "@/components/ui/workspace-tag";
import { EVENT_TYPES, WORKSPACE_OPTIONS, labelOf } from "@/lib/entities/options";
import { utcToZonedDate, utcToZonedLocal, zonedLocalToUtc } from "@/lib/entities/time";
import { addDays } from "@/lib/format";
import type { Tables, WorkspaceKind } from "@/lib/types";
import { cn } from "@/lib/utils/cn";
import { usePrefs } from "@/components/prefs/prefs-provider";

export type CalView = "month" | "week" | "day";
type EventRow = Tables<"calendar_events"> & { workspace: WorkspaceKind };
type Derived = { id: string; sourceId: string; title: string; titleKey: string; titleVars: Record<string, string | number>; date: string; type: string; workspace: WorkspaceKind; href: string };

interface Item {
  key: string;
  title: string;
  date: string;
  time: string | null; // HH:mm local, null when all-day
  type: string;
  workspace: WorkspaceKind;
  location?: string | null;
  event?: EventRow;
  href?: string;
}

const TYPE_DOT: Record<string, string> = {
  filming: "bg-steel",
  editing_deadline: "bg-rose",
  publishing: "bg-sage",
  production: "bg-accent",
  meeting: "bg-lilac",
  general_task: "bg-faint",
};

function weekday(d: string) {
  return (new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7;
}
function fmtIn(locale: string, d: string, opts: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(locale, { ...opts, timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
}
// 2024-01-01 was a Monday.
function weekdayNames(locale: string) {
  return Array.from({ length: 7 }, (_, i) => fmtIn(locale, `2024-01-0${i + 1}`, { weekday: "short" }));
}
function shiftMonth(d: string, by: number) {
  const [y, m] = d.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 10);
}

function Chip({ item, full = false, onOpen }: { item: Item; full?: boolean; onOpen: (e: EventRow) => void }) {
  const { t } = usePrefs();
  const inner = (
    <>
      <span className={cn("size-1.5 shrink-0 rounded-full", TYPE_DOT[item.type])} aria-hidden />
      {item.time && <span className="tabular shrink-0 text-faint">{item.time}</span>}
      <span className="truncate">{item.title}</span>
      {full && <span className="ms-auto shrink-0 text-faint">{t(labelOf(EVENT_TYPES, item.type))}</span>}
    </>
  );
  const cls = cn(
    "flex w-full items-center gap-1.5 rounded-md px-1.5 py-1 text-start text-[11.5px] text-ink transition-colors hover:bg-raised",
    full && "px-3 py-2.5 text-[13px]",
    !item.event && "text-muted",
  );
  return item.event ? (
    <button type="button" className={cls} onClick={(e) => { e.stopPropagation(); onOpen(item.event!); }} title={`${t(labelOf(EVENT_TYPES, item.type))}: ${item.title}`}>
      {inner}
    </button>
  ) : (
    <Link href={item.href!} className={cls} onClick={(e) => e.stopPropagation()} title={t("{type} from {workspace}", { type: t(labelOf(EVENT_TYPES, item.type)), workspace: t(item.workspace === "qatfa" ? "QATFA" : "Personal Brand") })}>
      {inner}
    </Link>
  );
}

export function CalendarView({
  view,
  date,
  from,
  to,
  today,
  timeZone,
  events,
  derived,
  content,
  orders,
}: {
  view: CalView;
  date: string;
  from: string;
  to: string;
  today: string;
  timeZone: string;
  events: EventRow[];
  derived: Derived[];
  content: RelationOption[];
  orders: RelationOption[];
}) {
  const { t, f } = usePrefs();
  const fmt = (d: string, opts: Intl.DateTimeFormatOptions) => fmtIn(f.locale, d, opts);
  const WEEKDAYS = weekdayNames(f.locale);
  const router = useRouter();
  const [workspace, setWorkspace] = useState("");
  const [type, setType] = useState("");
  const [showDerived, setShowDerived] = useState(true);
  const [form, setForm] = useState<{ open: boolean; record: Row | null }>({ open: false, record: null });
  const close = useCallback(() => setForm({ open: false, record: null }), []);
  const openEvent = useCallback((e: EventRow) => setForm({ open: true, record: e }), []);

  const go = (v: CalView, d: string) => router.push(`/calendar?view=${v}&date=${d}`);
  const step = (dir: 1 | -1) => go(view, view === "month" ? shiftMonth(date, dir) : addDays(date, dir * (view === "week" ? 7 : 1)));

  const byDay = useMemo(() => {
    const map = new Map<string, Item[]>();
    const add = (d: string, item: Item) => map.set(d, [...(map.get(d) ?? []), item]);
    for (const e of events) {
      if ((workspace && e.workspace !== workspace) || (type && e.event_type !== type)) continue;
      const start = utcToZonedDate(e.starts_at, timeZone);
      const end = e.ends_at ? utcToZonedDate(e.ends_at, timeZone) : start;
      const time = e.all_day ? null : utcToZonedLocal(e.starts_at, timeZone).slice(11);
      for (let d = start < from ? from : start, n = 0; d <= end && d <= to && n < 62; d = addDays(d, 1), n++) {
        add(d, { key: `${e.id}:${d}`, title: e.title, date: d, time: d === start ? time : null, type: e.event_type, workspace: e.workspace, location: e.location, event: e });
      }
    }
    if (showDerived) {
      for (const x of derived) {
        if ((workspace && x.workspace !== workspace) || (type && x.type !== type)) continue;
        add(x.date, { key: x.id, title: t(x.titleKey, x.titleVars), date: x.date, time: null, type: x.type, workspace: x.workspace, href: x.href });
      }
    }
    for (const list of map.values()) list.sort((a, b) => (a.time ?? "").localeCompare(b.time ?? "") || a.title.localeCompare(b.title));
    return map;
  }, [events, derived, workspace, type, showDerived, timeZone, from, to, t]);

  const newOn = (d: string) =>
    setForm({ open: true, record: { starts_at: zonedLocalToUtc(`${d}T10:00`, timeZone), event_type: type || "general_task" } });

  const days: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
  const monthKey = date.slice(0, 7);

  const title =
    view === "month"
      ? fmt(date, { month: "long", year: "numeric" })
      : view === "week"
        ? `${fmt(from, { day: "numeric", month: "short" })} – ${fmt(to, { day: "numeric", month: "short", year: "numeric" })}`
        : fmt(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <>
      <Toolbar>
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" aria-label={t("Previous")} onClick={() => step(-1)}><ChevronLeft className="size-4 rtl:-scale-x-100" /></Button>
          <Button size="sm" variant="ghost" aria-label={t("Next")} onClick={() => step(1)}><ChevronRight className="size-4 rtl:-scale-x-100" /></Button>
          <ButtonLink size="sm" href={`/calendar?view=${view}&date=${today}`}>{t("Today")}</ButtonLink>
          <h2 className="ms-2 text-[15px] font-semibold tracking-[-0.01em] text-ink">{title}</h2>
        </div>
        <div className="ms-auto flex flex-wrap items-center gap-2">
          <Segmented label={t("Calendar view")} value={view} onChange={(v) => go(v, date)} items={[{ value: "month", label: "Month" }, { value: "week", label: "Week" }, { value: "day", label: "Day" }]} />
          <Button variant="primary" onClick={() => newOn(view === "month" && date.slice(0, 7) !== today.slice(0, 7) ? date : view === "month" ? today : date)}>
            <Plus className="size-4" strokeWidth={2} /> {t("New event")}
          </Button>
        </div>
      </Toolbar>
      <Toolbar>
        <FilterSelect label={t("Workspace")} value={workspace} onChange={setWorkspace} options={WORKSPACE_OPTIONS} />
        <FilterSelect label={t("Type")} value={type} onChange={setType} options={EVENT_TYPES} />
        <label className="inline-flex cursor-pointer items-center gap-2 text-[12.5px] text-muted">
          <input type="checkbox" checked={showDerived} onChange={(e) => setShowDerived(e.target.checked)} className="accent-[var(--color-accent)]" />
          {t("Show dates from content and production")}
        </label>
        <ul className="ms-auto hidden flex-wrap items-center gap-3 text-[11.5px] text-muted lg:flex" aria-label={t("Legend")}>
          {EVENT_TYPES.map((et) => (
            <li key={et.value} className="flex items-center gap-1.5"><span className={cn("size-2 rounded-full", TYPE_DOT[et.value])} />{t(et.label)}</li>
          ))}
        </ul>
      </Toolbar>

      {view === "month" && (
        <div className="overflow-hidden rounded-xl border border-line bg-card">
          <div className="grid grid-cols-7 border-b border-line-soft bg-sidebar/50">
            {WEEKDAYS.map((w) => <div key={w} className="px-2 py-2 text-[11px] font-medium text-faint">{w}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {days.map((d) => {
              const items = byDay.get(d) ?? [];
              const outside = d.slice(0, 7) !== monthKey;
              return (
                <div
                  key={d}
                  role="button"
                  tabIndex={0}
                  aria-label={t(items.length === 1 ? "{date}, {n} item. Add event" : "{date}, {n} items. Add event", { date: fmt(d, { day: "numeric", month: "long" }), n: items.length })}
                  onClick={() => newOn(d)}
                  onKeyDown={(e) => { if (e.key === "Enter") newOn(d); }}
                  className={cn(
                    "group min-h-[92px] cursor-pointer border-b border-e border-line-soft p-1 outline-none transition-colors hover:bg-raised/30 focus-visible:bg-raised/40 sm:min-h-[112px] [&:nth-child(7n)]:border-e-0",
                    outside && "bg-canvas/40",
                  )}
                >
                  <div className="flex items-center justify-between px-1 pb-0.5">
                    <Link
                      href={`/calendar?view=day&date=${d}`}
                      onClick={(e) => e.stopPropagation()}
                      className={cn(
                        "tabular grid size-6 place-items-center rounded-full text-[11.5px] hover:bg-raised",
                        d === today ? "bg-accent font-semibold text-accent-ink hover:bg-accent" : outside ? "text-faint" : "text-muted",
                      )}
                    >
                      {Number(d.slice(8))}
                    </Link>
                    <Plus className="size-3 text-faint opacity-0 group-hover:opacity-100" aria-hidden />
                  </div>
                  <div className="hidden space-y-0.5 sm:block">
                    {items.slice(0, 3).map((it) => <Chip key={it.key} item={it} onOpen={openEvent} />)}
                    {items.length > 3 && (
                      <Link href={`/calendar?view=day&date=${d}`} onClick={(e) => e.stopPropagation()} className="block px-1.5 text-[11px] text-faint hover:text-ink">
                        +{items.length - 3} more
                      </Link>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-0.5 px-1 sm:hidden">
                    {items.slice(0, 4).map((it) => <span key={it.key} className={cn("size-1.5 rounded-full", TYPE_DOT[it.type])} />)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {view === "week" && (
        <div className="grid gap-px overflow-hidden rounded-xl border border-line bg-line-soft md:grid-cols-7">
          {days.map((d) => {
            const items = byDay.get(d) ?? [];
            return (
              <section key={d} className="min-h-[120px] bg-card md:min-h-[420px]">
                <header className="flex items-center justify-between border-b border-line-soft px-2.5 py-2">
                  <Link href={`/calendar?view=day&date=${d}`} className="text-[12px] hover:text-ink">
                    <span className="text-faint">{WEEKDAYS[weekday(d)]} </span>
                    <span className={cn("tabular font-medium", d === today ? "text-accent" : "text-ink")}>{Number(d.slice(8))}</span>
                  </Link>
                  <button type="button" onClick={() => newOn(d)} aria-label={t("Add event on {date}", { date: fmt(d, { day: "numeric", month: "long" }) })} className="grid size-6 place-items-center rounded-md text-faint hover:bg-raised hover:text-ink">
                    <Plus className="size-3.5" />
                  </button>
                </header>
                <div className="space-y-0.5 p-1">{items.map((it) => <Chip key={it.key} item={it} onOpen={openEvent} />)}</div>
              </section>
            );
          })}
        </div>
      )}

      {view === "day" && (() => {
        const items = byDay.get(date) ?? [];
        return items.length === 0 ? (
          <div className="rounded-xl border border-line bg-card">
            <EmptyState icon={CalendarDays} title={t("Nothing on this day")} description={t("Add a shoot, meeting, deadline or anything else.")} action={<Button variant="primary" onClick={() => newOn(date)}><Plus className="size-4" /> {t("Add event")}</Button>} />
          </div>
        ) : (
          <ul className="divide-y divide-line-soft overflow-hidden rounded-xl border border-line bg-card">
            {items.map((it) => (
              <li key={it.key} className="flex flex-wrap items-center gap-2 pe-4">
                <div className="min-w-0 flex-1"><Chip item={it} full onOpen={openEvent} /></div>
                {it.location && <span className="flex items-center gap-1 text-[12px] text-faint"><MapPin className="size-3" />{it.location}</span>}
                <WorkspaceTag kind={it.workspace} />
              </li>
            ))}
          </ul>
        );
      })()}

      <EntityDrawer
        entity="event"
        open={form.open}
        onClose={close}
        record={form.record}
        workspace="choose"
        defaultWorkspace={(workspace as WorkspaceKind) || "personal_brand"}
        relations={{ content, production_orders: orders }}
        timeZone={timeZone}
      />
    </>
  );
}

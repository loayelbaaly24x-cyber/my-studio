"use client";

import { useCallback, useMemo, useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Clapperboard, Columns3, LayoutGrid, Plus, Rows3 } from "lucide-react";
import { EntityDrawer, type Row } from "@/components/forms/entity-drawer";
import { useToast } from "@/components/feedback/toaster";
import { Badge, toneOf } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterSelect, SearchInput, Segmented, Toolbar } from "@/components/ui/toolbar";
import { patchEntity } from "@/lib/actions/entities";
import {
  CONTENT_STATUS_OPTIONS,
  CONTENT_TYPES,
  PLATFORMS,
  PRIORITIES,
  labelOf,
} from "@/lib/entities/options";

import { useLocalPreference } from "@/lib/hooks/use-local-preference";
import type { ContentStatus, Tables, WorkspaceKind } from "@/lib/types";
import { cn } from "@/lib/utils/cn";
import { usePrefs } from "@/components/prefs/prefs-provider";

export type ContentRow = Tables<"content_items">;
type View = "table" | "board" | "grid";

const STATUS_ORDER = CONTENT_STATUS_OPTIONS.map((s) => s.value);

export function ContentManager({
  rows,
  workspace,
  timeZone,
  today,
  startNew = false,
  openId,
}: {
  rows: ContentRow[];
  workspace: WorkspaceKind;
  timeZone: string;
  today: string;
  startNew?: boolean;
  openId?: string;
}) {
  const { t } = usePrefs();
  const router = useRouter();
  const toast = useToast();
  const [view, setView] = useLocalPreference<View>(`studio-content-view-${workspace}`, "table");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [platform, setPlatform] = useState("");
  const [priority, setPriority] = useState("");
  const [editing, setEditing] = useState<Row | null>(() => (openId ? (rows.find((r) => r.id === openId) ?? null) : null));
  const [drawerOpen, setDrawerOpen] = useState(startNew || Boolean(openId && rows.some((r) => r.id === openId)));
  const [, startTransition] = useTransition();

  const [optimistic, applyStatus] = useOptimistic(rows, (state, change: { id: string; status: ContentStatus }) =>
    state.map((r) => (r.id === change.id ? { ...r, status: change.status } : r)),
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return optimistic.filter(
      (r) =>
        (!q || [r.title, r.hook, r.description, r.notes].some((v) => v?.toLowerCase().includes(q))) &&
        (!status || r.status === status) &&
        (!type || r.content_type === type) &&
        (!platform || r.platforms.includes(platform as ContentRow["platforms"][number])) &&
        (!priority || r.priority === priority),
    );
  }, [optimistic, query, status, type, platform, priority]);

  const openNew = () => {
    setEditing(null);
    setDrawerOpen(true);
  };
  const openEdit = (r: ContentRow) => {
    setEditing(r);
    setDrawerOpen(true);
  };
  const close = useCallback(() => setDrawerOpen(false), []);

  const moveTo = (id: string, next: ContentStatus) => {
    const current = optimistic.find((r) => r.id === id);
    if (!current || current.status === next) return;
    startTransition(async () => {
      applyStatus({ id, status: next });
      const res = await patchEntity("content", id, { status: next });
      if (!res.ok) toast(res.message, "error");
      else toast(t("Moved to {status}.", { status: t(labelOf(CONTENT_STATUS_OPTIONS, next)) }));
      router.refresh();
    });
  };

  const hasFilters = Boolean(query || status || type || platform || priority);

  return (
    <>
      <Toolbar>
        <SearchInput value={query} onChange={setQuery} placeholder={t("Search content")} />
        <FilterSelect label={t("Status")} value={status} onChange={setStatus} options={CONTENT_STATUS_OPTIONS} />
        <FilterSelect label={t("Type")} value={type} onChange={setType} options={CONTENT_TYPES} />
        <FilterSelect label={t("Platform")} value={platform} onChange={setPlatform} options={PLATFORMS} />
        <FilterSelect label={t("Priority")} value={priority} onChange={setPriority} options={PRIORITIES} />
        <div className="ms-auto flex items-center gap-2">
          <Segmented
            label={t("View")}
            value={view}
            onChange={setView}
            items={[
              { value: "table", label: "Table", icon: Rows3 },
              { value: "board", label: "Board", icon: Columns3 },
              { value: "grid", label: "Grid", icon: LayoutGrid },
            ]}
          />
          <Button variant="primary" onClick={openNew}>
            <Plus className="size-4" strokeWidth={2} /> {t("New content")}
          </Button>
        </div>
      </Toolbar>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-card/50">
          <EmptyState
            icon={Clapperboard}
            title={t("Your content plan starts here")}
            description={t("Add your first idea. Move it from idea to published as you write, film and edit.")}
            action={
              <Button variant="primary" onClick={openNew}>
                <Plus className="size-4" /> {t("Add first idea")}
              </Button>
            }
          />
        </div>
      ) : view === "board" ? (
        <Board rows={filtered} onOpen={openEdit} onMove={moveTo} today={today} />
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-line bg-card">
          <EmptyState compact icon={Clapperboard} title={t("No content matches")} description={hasFilters ? "Try clearing a filter." : undefined} />
        </div>
      ) : view === "grid" ? (
        <Grid rows={filtered} onOpen={openEdit} today={today} />
      ) : (
        <ContentTable rows={filtered} onOpen={openEdit} today={today} />
      )}

      <EntityDrawer
        entity="content"
        open={drawerOpen}
        onClose={close}
        record={editing}
        workspace={workspace}
        timeZone={timeZone}
      />
    </>
  );
}

function DateCell({ date, today, warnPast }: { date: string | null; today: string; warnPast?: boolean }) {
  const { f } = usePrefs();
  if (!date) return <span className="text-faint">—</span>;
  const late = warnPast && date < today;
  return <span className={cn("tabular", late ? "text-rose" : "text-muted")}>{f.shortDate(date)}</span>;
}

type SortKey = "title" | "status" | "publish_date" | "filming_date";
interface SortState {
  key: SortKey;
  dir: 1 | -1;
}

function SortTh({
  k,
  sort,
  setSort,
  children,
  className,
}: {
  k?: SortKey;
  sort?: SortState;
  setSort?: (fn: (s: SortState) => SortState) => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <th scope="col" className={cn("px-4 py-2.5 text-start text-[11.5px] font-medium text-faint", className)}>
      {k && setSort ? (
        <button
          type="button"
          onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? (s.dir === 1 ? -1 : 1) : 1 }))}
          className="inline-flex items-center gap-1 hover:text-ink"
        >
          {children}
          {sort?.key === k && <span aria-hidden>{sort.dir === 1 ? "↑" : "↓"}</span>}
        </button>
      ) : (
        children
      )}
    </th>
  );
}

function ContentTable({ rows, onOpen, today }: { rows: ContentRow[]; onOpen: (r: ContentRow) => void; today: string }) {
  const { t } = usePrefs();
  const [sort, setSort] = useState<SortState>({
    key: "publish_date",
    dir: 1,
  });
  const sorted = useMemo(() => {
    const val = (r: ContentRow) =>
      sort.key === "status" ? STATUS_ORDER.indexOf(r.status) : sort.key === "title" ? r.title.toLowerCase() : (r[sort.key] ?? "9999");
    return [...rows].sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * sort.dir);
  }, [rows, sort]);

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-card">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-[13px]">
          <thead className="border-b border-line-soft bg-sidebar/50">
            <tr>
              <SortTh sort={sort} setSort={setSort} k="title" className="w-[38%]">{t("Title")}</SortTh>
              <SortTh sort={sort} setSort={setSort} k="status">{t("Status")}</SortTh>
              <SortTh>{t("Platforms")}</SortTh>
              <SortTh>{t("Priority")}</SortTh>
              <SortTh sort={sort} setSort={setSort} k="filming_date">{t("Filming")}</SortTh>
              <SortTh sort={sort} setSort={setSort} k="publish_date">{t("Publish")}</SortTh>
            </tr>
          </thead>
          <tbody className="divide-y divide-line-soft">
            {sorted.map((r) => (
              <tr
                key={r.id}
                onClick={() => onOpen(r)}
                className="cursor-pointer transition-colors hover:bg-raised/50"
              >
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpen(r);
                    }}
                    className="block max-w-full text-start"
                  >
                    <span className="block truncate font-medium text-ink">{r.title}</span>
                    <span className="text-[11.5px] text-faint">{t(labelOf(CONTENT_TYPES, r.content_type))}</span>
                  </button>
                </td>
                <td className="px-4 py-3">
                  <Badge tone={toneOf(r.status)} dot>
                    {t(labelOf(CONTENT_STATUS_OPTIONS, r.status))}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-muted">
                  {r.platforms.length ? r.platforms.map((p) => t(labelOf(PLATFORMS, p))).join(", ") : <span className="text-faint">—</span>}
                </td>
                <td className="px-4 py-3">
                  <Badge tone={toneOf(r.priority)}>{t(labelOf(PRIORITIES, r.priority))}</Badge>
                </td>
                <td className="px-4 py-3">
                  <DateCell date={r.filming_date} today={today} warnPast={!["editing", "review", "approved", "published"].includes(r.status)} />
                </td>
                <td className="px-4 py-3">
                  <DateCell date={r.publish_date} today={today} warnPast={r.status !== "published"} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-line-soft px-4 py-2.5 text-[11.5px] text-faint">
        {t(rows.length === 1 ? "{n} item" : "{n} items", { n: rows.length })}
      </p>
    </div>
  );
}

function Board({
  rows,
  onOpen,
  onMove,
  today,
}: {
  rows: ContentRow[];
  onOpen: (r: ContentRow) => void;
  onMove: (id: string, status: ContentStatus) => void;
  today: string;
}) {
  const { t } = usePrefs();
  const [over, setOver] = useState<ContentStatus | null>(null);
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
      <div className="grid auto-cols-[260px] grid-flow-col gap-3">
        {CONTENT_STATUS_OPTIONS.map((col) => {
          const items = rows.filter((r) => r.status === col.value);
          return (
            <section
              key={col.value}
              aria-label={col.label}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(col.value);
              }}
              onDragLeave={() => setOver((o) => (o === col.value ? null : o))}
              onDrop={(e) => {
                e.preventDefault();
                setOver(null);
                const id = e.dataTransfer.getData("text/plain");
                if (id) onMove(id, col.value);
              }}
              className={cn(
                "flex min-h-[320px] flex-col rounded-xl border bg-sidebar/60 transition-colors",
                over === col.value ? "border-accent/50 bg-accent/5" : "border-line-soft",
              )}
            >
              <header className="flex items-center gap-2 px-3 py-2.5">
                <Badge tone={toneOf(col.value)} dot>
                  {col.label}
                </Badge>
                <span className="tabular ms-auto text-[11.5px] text-faint">{items.length}</span>
              </header>
              <div className="flex-1 space-y-2 px-2 pb-2">
                {items.map((r) => (
                  <article
                    key={r.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", r.id);
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    className="group cursor-grab rounded-lg border border-line bg-card p-3 shadow-[var(--shadow-card)] transition-colors hover:border-line-strong active:cursor-grabbing"
                  >
                    <button type="button" onClick={() => onOpen(r)} className="block w-full text-start">
                      <p className="line-clamp-2 text-[13px] font-medium leading-snug text-ink">{r.title}</p>
                      <p className="mt-1 text-[11.5px] text-faint">
                        {t(labelOf(CONTENT_TYPES, r.content_type))}
                        {r.platforms.length ? ` · ${r.platforms.map((p) => t(labelOf(PLATFORMS, p))).join(", ")}` : ""}
                      </p>
                    </button>
                    <div className="mt-2.5 flex items-center gap-2">
                      {r.priority !== "medium" && <Badge tone={toneOf(r.priority)}>{t(labelOf(PRIORITIES, r.priority))}</Badge>}
                      {r.publish_date && (
                        <span className="ms-auto inline-flex items-center gap-1 text-[11.5px]">
                          <CalendarDays className="size-3 text-faint" />
                          <DateCell date={r.publish_date} today={today} warnPast={r.status !== "published"} />
                        </span>
                      )}
                    </div>
                    {/* keyboard / touch alternative to dragging */}
                    <label className="mt-2 block sm:hidden">
                      <span className="sr-only">{t("Move to")}</span>
                      <select
                        value={r.status}
                        onChange={(e) => onMove(r.id, e.target.value as ContentStatus)}
                        className="h-7 w-full rounded-md border border-line bg-canvas px-2 text-[11.5px] text-muted"
                      >
                        {CONTENT_STATUS_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value}>
                            {t("Move to")}: {t(o.label)}
                          </option>
                        ))}
                      </select>
                    </label>
                  </article>
                ))}
                {items.length === 0 && (
                  <p className="rounded-lg border border-dashed border-line-soft px-3 py-6 text-center text-[11.5px] text-faint">
                    {t("Drop here")}
                  </p>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function Grid({ rows, onOpen, today }: { rows: ContentRow[]; onOpen: (r: ContentRow) => void; today: string }) {
  const { t } = usePrefs();
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {rows.map((r) => (
        <button
          key={r.id}
          type="button"
          onClick={() => onOpen(r)}
          className="group flex flex-col rounded-xl border border-line bg-card p-4 text-start shadow-[var(--shadow-card)] transition-colors hover:border-line-strong"
        >
          <div className="flex items-center gap-2">
            <Badge tone="neutral">{t(labelOf(CONTENT_TYPES, r.content_type))}</Badge>
            <Badge tone={toneOf(r.status)} dot className="ms-auto">
              {t(labelOf(CONTENT_STATUS_OPTIONS, r.status))}
            </Badge>
          </div>
          <p className="mt-3 line-clamp-2 text-[14px] font-medium leading-snug text-ink">{r.title}</p>
          <p className="mt-1.5 line-clamp-2 min-h-[2.6em] text-[12.5px] text-muted">
            {r.hook || r.description || <span className="text-faint">{t("No hook yet")}</span>}
          </p>
          <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-line-soft pt-3 text-[11.5px]">
            <div>
              <dt className="text-faint">{t("Filming")}</dt>
              <dd className="mt-0.5"><DateCell date={r.filming_date} today={today} /></dd>
            </div>
            <div>
              <dt className="text-faint">{t("Editing")}</dt>
              <dd className="mt-0.5"><DateCell date={r.editing_deadline} today={today} /></dd>
            </div>
            <div>
              <dt className="text-faint">{t("Publish")}</dt>
              <dd className="mt-0.5"><DateCell date={r.publish_date} today={today} warnPast={r.status !== "published"} /></dd>
            </div>
          </dl>
        </button>
      ))}
    </div>
  );
}

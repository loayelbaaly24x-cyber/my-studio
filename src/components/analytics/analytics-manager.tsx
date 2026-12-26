"use client";

import { useCallback, useMemo, useState } from "react";
import { BarChart3, Plus } from "lucide-react";
import { ShareBars, TrendLine, type Point } from "@/components/charts/charts";
import { EntityDrawer, type Row } from "@/components/forms/entity-drawer";
import type { RelationOption } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Segmented, Toolbar } from "@/components/ui/toolbar";
import { PLATFORMS, labelOf } from "@/lib/entities/options";
import { addDays } from "@/lib/format";
import type { Tables, WorkspaceKind } from "@/lib/types";
import { usePrefs } from "@/components/prefs/prefs-provider";

type Entry = Tables<"content_analytics"> & { content_title: string };
type Range = "30" | "90" | "365" | "all";

const METRICS = ["views", "reach", "likes", "comments", "shares", "saves"] as const;

/** Monday of the week for a YYYY-MM-DD date. */
function weekStart(d: string) {
  const date = new Date(`${d}T00:00:00Z`);
  const day = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - day);
  return date.toISOString().slice(0, 10);
}

export function AnalyticsManager({
  entries,
  content,
  workspace,
  timeZone,
  today,
}: {
  entries: Entry[];
  content: RelationOption[];
  workspace: WorkspaceKind;
  timeZone: string;
  today: string;
}) {
  const { t, f } = usePrefs();
  const [range, setRange] = useState<Range>("90");
  const [form, setForm] = useState<{ open: boolean; record: Row | null }>({ open: false, record: null });
  const close = useCallback(() => setForm({ open: false, record: null }), []);

  const inRange = useMemo(() => {
    if (range === "all") return entries;
    const from = addDays(today, -Number(range));
    return entries.filter((e) => e.recorded_on >= from);
  }, [entries, range, today]);

  const totals = useMemo(() => {
    const t = Object.fromEntries(METRICS.map((m) => [m, 0])) as Record<(typeof METRICS)[number], number>;
    for (const e of inRange) for (const m of METRICS) t[m] += Number(e[m]);
    const rates = inRange.map((e) => e.engagement_rate).filter((r): r is number => r !== null);
    const avgRate = rates.length ? rates.reduce((a, b) => a + Number(b), 0) / rates.length : null;
    return { ...t, avgRate };
  }, [inRange]);

  const weekly: Point[] = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of inRange) map.set(weekStart(e.recorded_on), (map.get(weekStart(e.recorded_on)) ?? 0) + Number(e.views));
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([w, v]) => ({ label: f.shortDate(w), views: v }));
  }, [inRange, f]);

  const top = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of inRange) map.set(e.content_title, (map.get(e.content_title) ?? 0) + Number(e.views));
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([label, value]) => ({ label, value }));
  }, [inRange]);

  const tiles = [
    { label: "Views", value: f.compact(totals.views) },
    { label: "Reach", value: f.compact(totals.reach) },
    { label: "Likes", value: f.compact(totals.likes) },
    { label: "Comments", value: f.compact(totals.comments) },
    { label: "Shares", value: f.compact(totals.shares) },
    { label: "Saves", value: f.compact(totals.saves) },
    { label: "Avg. engagement", value: totals.avgRate === null ? "—" : `${totals.avgRate.toFixed(1)}%` },
  ];

  return (
    <>
      <Toolbar>
        <Segmented
          label={t("Range")}
          value={range}
          onChange={setRange}
          items={[
            { value: "30", label: "30 days" },
            { value: "90", label: "90 days" },
            { value: "365", label: "12 months" },
            { value: "all", label: "All time" },
          ]}
        />
        <p className="text-[12px] text-faint">{t("Numbers are entered by hand. Nothing is pulled from the platforms automatically.")}</p>
        <Button variant="primary" className="ms-auto" onClick={() => setForm({ open: true, record: { recorded_on: today } })} disabled={content.length === 0}>
          <Plus className="size-4" strokeWidth={2} /> {t("Add numbers")}
        </Button>
      </Toolbar>

      {entries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-card/50">
          <EmptyState
            icon={BarChart3}
            title={t(content.length ? "No performance numbers yet" : "Add content first")}
            description={
              content.length
                ? t("After a post goes live, add its views, likes, shares and saves. Charts build themselves.")
                : t("Analytics are recorded per content item. Create content, publish it, then log its numbers here.")
            }
            action={
              content.length ? (
                <Button variant="primary" onClick={() => setForm({ open: true, record: { recorded_on: today } })}>
                  <Plus className="size-4" /> {t("Add first entry")}
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line-soft sm:grid-cols-4 xl:grid-cols-7">
            {tiles.map((tile) => (
              <div key={tile.label} className="bg-card px-4 py-3.5">
                <p className="text-[11.5px] text-muted">{t(tile.label)}</p>
                <p className="tabular mt-1 text-[19px] font-semibold tracking-[-0.02em] text-ink">{tile.value}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-3 xl:grid-cols-5">
            <Card className="xl:col-span-3">
              <CardHeader title={t("Views per week")} description={t("Sum of recorded views, by the week they were recorded")} />
              <div className="px-3 pb-3 pt-4">
                {weekly.length ? <TrendLine data={weekly} dataKey="views" name="Views" /> : <p className="py-16 text-center text-[12.5px] text-faint">{t("No entries in this range.")}</p>}
              </div>
            </Card>
            <Card className="xl:col-span-2">
              <CardHeader title={t("Top content")} description={t("By views in this range")} />
              <div className="px-5 py-4">
                <ShareBars rows={top} format={f.compact} empty="No entries in this range." />
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader title={t("All entries")} description={t("{n} in this range", { n: inRange.length })} />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-[13px]">
                <thead className="border-b border-line-soft text-start text-[11.5px] text-faint">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">{t("Content")}</th>
                    <th className="px-3 py-2.5 font-medium">{t("Platform")}</th>
                    <th className="px-3 py-2.5 font-medium">{t("Date")}</th>
                    {METRICS.map((m) => (
                      <th key={m} className="px-3 py-2.5 text-end font-medium capitalize">{t(m.charAt(0).toUpperCase() + m.slice(1))}</th>
                    ))}
                    <th className="px-4 py-2.5 text-end font-medium">{t("Eng.")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-soft">
                  {inRange.map((e) => (
                    <tr key={e.id} onClick={() => setForm({ open: true, record: e })} className="cursor-pointer hover:bg-raised/50">
                      <td className="max-w-[240px] truncate px-4 py-2.5 text-ink">
                        <button type="button" className="truncate text-start" onClick={(ev) => { ev.stopPropagation(); setForm({ open: true, record: e }); }}>
                          {e.content_title}
                        </button>
                      </td>
                      <td className="px-3 py-2.5 text-muted">{t(labelOf(PLATFORMS, e.platform))}</td>
                      <td className="tabular px-3 py-2.5 text-muted">{f.shortDate(e.recorded_on)}</td>
                      {METRICS.map((m) => (
                        <td key={m} className="tabular px-3 py-2.5 text-end text-muted">{f.compact(Number(e[m]))}</td>
                      ))}
                      <td className="tabular px-4 py-2.5 text-end text-ink">{e.engagement_rate === null ? "—" : `${Number(e.engagement_rate).toFixed(1)}%`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      <EntityDrawer
        entity="analytics"
        open={form.open}
        onClose={close}
        record={form.record}
        workspace={workspace}
        relations={{ content }}
        timeZone={timeZone}
      />
    </>
  );
}

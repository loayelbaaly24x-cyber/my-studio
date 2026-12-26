"use client";

import { useCallback, useMemo, useState } from "react";
import { Megaphone, Plus } from "lucide-react";
import { EntityDrawer, type Row } from "@/components/forms/entity-drawer";
import { InlineStatus } from "@/components/records/inline-status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterSelect, SearchInput, Toolbar } from "@/components/ui/toolbar";
import { CAMPAIGN_STATUSES, PLATFORMS, labelOf } from "@/lib/entities/options";
import type { Tables } from "@/lib/types";
import { usePrefs } from "@/components/prefs/prefs-provider";

type Campaign = Tables<"marketing_campaigns">;

export function CampaignsManager({
  campaigns,
  spend,
  timeZone,
  startNew,
  openId,
}: {
  campaigns: Campaign[];
  /** Recorded expenses linked to each campaign, by id (EGP only). */
  spend: Record<string, number>;
  timeZone: string;
  startNew?: boolean;
  openId?: string;
}) {
  const { t, f } = usePrefs();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [form, setForm] = useState<{ open: boolean; record: Row | null }>(() => {
    const found = openId ? campaigns.find((c) => c.id === openId) : undefined;
    return { open: Boolean(startNew || found), record: found ?? null };
  });
  const close = useCallback(() => setForm({ open: false, record: null }), []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return campaigns.filter(
      (c) => (!status || c.status === status) && (!q || [c.name, c.objective, c.target_audience, c.notes].some((v) => v?.toLowerCase().includes(q))),
    );
  }, [campaigns, query, status]);

  return (
    <>
      <Toolbar>
        <SearchInput value={query} onChange={setQuery} placeholder={t("Search campaigns")} />
        <FilterSelect label={t("Status")} value={status} onChange={setStatus} options={CAMPAIGN_STATUSES} />
        <Button variant="primary" className="ms-auto" onClick={() => setForm({ open: true, record: null })}>
          <Plus className="size-4" strokeWidth={2} /> {t("New campaign")}
        </Button>
      </Toolbar>

      {campaigns.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-card/50">
          <EmptyState
            icon={Megaphone}
            title={t("No campaigns yet")}
            description={t("Plan launches and ads with an objective, audience, platforms, budget and dates. Link expenses to a campaign to track spend.")}
            action={<Button variant="primary" onClick={() => setForm({ open: true, record: null })}><Plus className="size-4" /> {t("Plan a campaign")}</Button>}
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-line bg-card"><EmptyState compact icon={Megaphone} title={t("No campaigns match")} /></div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {filtered.map((c) => {
            const spent = spend[c.id] ?? 0;
            const budget = c.budget != null ? Number(c.budget) : null;
            const pct = budget && c.currency === "EGP" ? Math.min(100, (spent / budget) * 100) : null;
            return (
              <article
                key={c.id}
                className="flex flex-col rounded-xl border border-line bg-card p-4 shadow-[var(--shadow-card)] transition-colors hover:border-line-strong"
              >
                <div className="flex items-start gap-3">
                  <button type="button" onClick={() => setForm({ open: true, record: c })} className="min-w-0 flex-1 text-start">
                    <h3 className="truncate text-[14px] font-medium text-ink">{c.name}</h3>
                    <p className="mt-0.5 line-clamp-2 text-[12.5px] text-muted">{c.objective || t("No objective written yet")}</p>
                  </button>
                  <InlineStatus entity="campaign" id={c.id} value={c.status} options={CAMPAIGN_STATUSES} />
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {c.platforms.map((p) => <Badge key={p}>{t(labelOf(PLATFORMS, p))}</Badge>)}
                </div>
                <div className="mt-auto pt-4">
                  <div className="flex items-baseline justify-between text-[12px]">
                    <span className="text-faint">
                      {c.start_date ? f.shortDate(c.start_date) : t("No start date")}
                      {c.end_date ? ` ${t("to")} ${f.shortDate(c.end_date)}` : ""}
                    </span>
                    <span className="tabular text-muted">
                      {budget != null ? t("{spent} spent of {budget}", { spent: f.money(spent, "EGP"), budget: f.money(budget, c.currency) }) : t("{spent} spent", { spent: f.money(spent, "EGP") })}
                    </span>
                  </div>
                  {pct !== null && (
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-raised" role="meter" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={t("Budget used")}>
                      <div className={`h-full rounded-full ${spent > budget! ? "bg-rose" : "bg-accent"}`} style={{ width: `${pct}%` }} />
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <EntityDrawer entity="campaign" open={form.open} onClose={close} record={form.record} workspace="qatfa" timeZone={timeZone} />
    </>
  );
}

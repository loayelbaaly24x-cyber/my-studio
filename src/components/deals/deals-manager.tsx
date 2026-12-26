"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Camera, CheckCircle2, CircleDot, Gift, Handshake, Plus, Video } from "lucide-react";
import { EntityDrawer, type Row } from "@/components/forms/entity-drawer";
import { useToast } from "@/components/feedback/toaster";
import { InlineStatus } from "@/components/records/inline-status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterSelect, SearchInput, Segmented, Toolbar } from "@/components/ui/toolbar";
import { patchEntity } from "@/lib/actions/entities";
import { DEAL_STATUSES, DEAL_TYPES, PLATFORMS, labelOf } from "@/lib/entities/options";
import { sumMoney } from "@/lib/money";
import type { Tables } from "@/lib/types";
import { usePrefs } from "@/components/prefs/prefs-provider";

type Deal = Tables<"client_deals">;
type View = "open" | "unpaid" | "all";

const CLOSED = new Set(["completed", "cancelled"]);
const isOpen = (d: Deal) => !CLOSED.has(d.status);
const owedOf = (d: Deal) => (d.amount != null && d.status !== "cancelled" ? Math.max(0, Number(d.amount) - Number(d.amount_paid)) : 0);

export function DealsManager({
  deals,
  timeZone,
  today,
  startNew,
  openId,
}: {
  deals: Deal[];
  timeZone: string;
  today: string;
  startNew?: boolean;
  openId?: string;
}) {
  const { t, f } = usePrefs();
  const router = useRouter();
  const toast = useToast();
  const [paying, startPaying] = useTransition();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [view, setView] = useState<View>("open");
  const [form, setForm] = useState<{ open: boolean; record: Row | null }>(() => {
    const found = openId ? deals.find((d) => d.id === openId) : undefined;
    return { open: Boolean(startNew || found), record: found ?? null };
  });
  const close = useCallback(() => setForm({ open: false, record: null }), []);

  const egp = deals.filter((d) => d.currency === "EGP" && d.status !== "cancelled");
  const totals = {
    open: deals.filter(isOpen).length,
    agreed: sumMoney(egp.map((d) => d.amount ?? 0)),
    paid: sumMoney(egp.map((d) => d.amount_paid)),
    owed: sumMoney(egp.map((d) => owedOf(d))),
    videos: deals.filter(isOpen).reduce((n, d) => n + d.videos_count, 0),
    photos: deals.filter(isOpen).reduce((n, d) => n + d.photos_count, 0),
  };
  const counts = { open: totals.open, unpaid: deals.filter((d) => owedOf(d) > 0).length, all: deals.length };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return deals.filter(
      (d) =>
        (view === "all" || (view === "open" ? isOpen(d) : owedOf(d) > 0)) &&
        (!status || d.status === status) &&
        (!type || d.deal_type === type) &&
        (!q || [d.name, d.title, d.contact, d.gift_details, d.brief, d.notes].some((v) => v?.toLowerCase().includes(q))),
    );
  }, [deals, query, status, type, view]);

  function markPaid(d: Deal) {
    startPaying(async () => {
      const res = await patchEntity("deal", d.id, { amount_paid: String(d.amount) });
      toast(res.ok ? t("Marked as fully paid.") : res.message, res.ok ? "success" : "error");
      if (res.ok) router.refresh();
    });
  }

  const tiles = [
    { k: "open", l: t("Open deals"), v: f.number(totals.open), hint: t("{v} videos · {p} photos still owed", { v: totals.videos, p: totals.photos }) },
    { k: "agreed", l: t("Agreed"), v: f.money(totals.agreed, "EGP"), hint: t("All deals except cancelled") },
    { k: "paid", l: t("Received"), v: f.money(totals.paid, "EGP"), hint: null },
    { k: "owed", l: t("Still owed to you"), v: f.money(totals.owed, "EGP"), hint: null, alert: totals.owed > 0 },
  ];

  return (
    <>
      {deals.length > 0 && (
        <div className="mb-3 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line lg:grid-cols-4">
          {tiles.map((tile) => (
            <div key={tile.k} className="bg-card px-4 py-3.5">
              <p className="text-[11.5px] text-muted">{tile.l}</p>
              <p className={`tabular mt-1 text-[19px] font-semibold tracking-[-0.02em] ${tile.alert ? "text-amber" : "text-ink"}`}>{tile.v}</p>
              {tile.hint && <p className="mt-0.5 text-[11.5px] text-faint">{tile.hint}</p>}
            </div>
          ))}
        </div>
      )}

      <Toolbar>
        <Segmented
          label="View"
          value={view}
          onChange={setView}
          items={[
            { value: "open", label: "Still open", count: counts.open },
            { value: "unpaid", label: "Unpaid", count: counts.unpaid },
            { value: "all", label: "All", count: counts.all },
          ]}
        />
        <SearchInput value={query} onChange={setQuery} placeholder={t("Search client, job, gift")} />
        <FilterSelect label="Status" value={status} onChange={setStatus} options={DEAL_STATUSES} />
        <FilterSelect label="Deal type" value={type} onChange={setType} options={DEAL_TYPES} />
        <Button variant="primary" className="ms-auto" onClick={() => setForm({ open: true, record: null })}>
          <Plus className="size-4" strokeWidth={2} /> {t("New client deal")}
        </Button>
      </Toolbar>

      {deals.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-card/50">
          <EmptyState
            icon={Handshake}
            title={t("No client deals yet")}
            description={t("When a page pays you or sends a gift, add it here: what they paid, how many videos and photos you owe them, and when to shoot.")}
            action={<Button variant="primary" onClick={() => setForm({ open: true, record: null })}><Plus className="size-4" /> {t("Add first deal")}</Button>}
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-line bg-card"><EmptyState compact icon={Handshake} title={t(view === "unpaid" ? "Nobody owes you money" : "No deals match")} description={t("Try clearing a filter.")} /></div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {filtered.map((d) => {
            const amount = d.amount != null ? Number(d.amount) : null;
            const paid = Number(d.amount_paid);
            const owed = owedOf(d);
            const pct = amount ? Math.min(100, (paid / amount) * 100) : null;
            const late = isOpen(d) && d.status !== "delivered" && d.deadline != null && d.deadline < today;
            const deliverables = [
              { n: d.videos_count, icon: Video, one: "{n} video", many: "{n} videos" },
              { n: d.photos_count, icon: Camera, one: "{n} photo", many: "{n} photos" },
              { n: d.stories_count, icon: CircleDot, one: "{n} story", many: "{n} stories" },
            ].filter((x) => x.n > 0);
            return (
              <article key={d.id} className="flex flex-col rounded-xl border border-line bg-card p-4 shadow-[var(--shadow-card)] transition-colors hover:border-line-strong">
                <div className="flex items-start gap-3">
                  <button type="button" onClick={() => setForm({ open: true, record: d })} className="min-w-0 flex-1 text-start">
                    <h3 dir="auto" className="truncate text-start text-[14px] font-medium text-ink">{d.name}</h3>
                    <p dir="auto" className="mt-0.5 truncate text-start text-[12.5px] text-muted">{d.title || t("No job description")}</p>
                  </button>
                  <InlineStatus entity="deal" id={d.id} value={d.status} options={DEAL_STATUSES} />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <Badge tone={d.deal_type === "gift" ? "lilac" : d.deal_type === "free" ? undefined : "accent"}>{t(labelOf(DEAL_TYPES, d.deal_type))}</Badge>
                  {deliverables.map((x) => (
                    <span key={x.one} className="inline-flex items-center gap-1 rounded-md border border-line px-1.5 py-0.5 text-[11.5px] text-muted">
                      <x.icon className="size-3 text-faint" /> {t(x.n === 1 ? x.one : x.many, { n: x.n })}
                    </span>
                  ))}
                  {d.platforms.map((p) => <Badge key={p}>{t(labelOf(PLATFORMS, p))}</Badge>)}
                </div>

                {d.gift_details && (
                  <p className="mt-2.5 flex items-start gap-1.5 text-[12.5px] text-muted">
                    <Gift className="mt-[3px] size-3.5 shrink-0 text-lilac" /> <span dir="auto" className="line-clamp-2">{d.gift_details}</span>
                  </p>
                )}

                <div className="mt-auto space-y-2 pt-4 text-[12px]">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="size-3 text-faint" />
                      {d.shoot_date ? t("Shoot {when}", { when: f.relativeDay(d.shoot_date, today) }) : t("No shoot date")}
                    </span>
                    {d.deadline && (
                      <span className={late ? "font-medium text-rose" : ""}>
                        {t(late ? "Delivery was due {when}" : "Deliver by {when}", { when: f.relativeDay(d.deadline, today) })}
                      </span>
                    )}
                  </div>
                  {amount != null ? (
                    <>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="tabular text-muted">{t("{paid} paid of {amount}", { paid: f.money(paid, d.currency), amount: f.money(amount, d.currency) })}</span>
                        {owed > 0 ? (
                          <button
                            type="button"
                            disabled={paying}
                            onClick={() => markPaid(d)}
                            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11.5px] text-accent hover:bg-hover disabled:opacity-50"
                          >
                            <CheckCircle2 className="size-3.5" /> {t("Mark as paid")}
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11.5px] text-sage"><CheckCircle2 className="size-3.5" /> {t("Fully paid")}</span>
                        )}
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-raised" role="meter" aria-valuenow={Math.round(pct ?? 0)} aria-valuemin={0} aria-valuemax={100} aria-label={t("Paid so far")}>
                        <div className={`h-full rounded-full ${owed > 0 ? "bg-amber" : "bg-sage"}`} style={{ width: `${pct ?? 0}%` }} />
                      </div>
                      {owed > 0 && <p className="tabular text-amber">{t("{owed} still owed", { owed: f.money(owed, d.currency) })}</p>}
                    </>
                  ) : (
                    <p className="text-faint">{t("No payment agreed")}</p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <EntityDrawer entity="deal" open={form.open} onClose={close} record={form.record} workspace="personal_brand" timeZone={timeZone} />
    </>
  );
}

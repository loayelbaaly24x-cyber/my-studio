"use client";

import { useCallback, useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Plus, Wallet } from "lucide-react";
import { PairedBars, ShareBars, type Point } from "@/components/charts/charts";
import { EntityDrawer, type Row } from "@/components/forms/entity-drawer";
import type { RelationOption } from "@/components/forms/fields";
import { DataTable, Dash, Muted } from "@/components/records/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchInput, Segmented, Toolbar } from "@/components/ui/toolbar";
import { PAYMENT_METHODS, labelOf } from "@/lib/entities/options";
import { sumMoney } from "@/lib/money";
import type { Tables } from "@/lib/types";
import { usePrefs } from "@/components/prefs/prefs-provider";

type Extra = { product_name: string | null; campaign_name: string | null };
type Income = Tables<"income"> & Extra;
type Expense = Tables<"expenses"> & Extra;
type Entry = (Income | Expense) & { flow: "income" | "expense" };
type Range = "month" | "last_month" | "year" | "all";
type Tab = "all" | "income" | "expense";


function monthKey(d: string) {
  return d.slice(0, 7);
}
function shiftMonth(key: string, by: number) {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return d.toISOString().slice(0, 7);
}

export function FinanceManager({
  income,
  expenses,
  products,
  campaigns,
  timeZone,
  today,
  startNew,
}: {
  income: Income[];
  expenses: Expense[];
  products: RelationOption[];
  campaigns: RelationOption[];
  timeZone: string;
  today: string;
  startNew?: "income" | "expense";
}) {
  const { t, f } = usePrefs();
  const [range, setRange] = useState<Range>("month");
  const [tab, setTab] = useState<Tab>("all");
  const [query, setQuery] = useState("");
  const [form, setForm] = useState<{ entity: "income" | "expense"; open: boolean; record: Row | null }>({
    entity: startNew ?? "income",
    open: Boolean(startNew),
    record: null,
  });
  const close = useCallback(() => setForm((f) => ({ ...f, open: false, record: null })), []);

  const thisMonth = monthKey(today);
  const inRange = useCallback(
    (d: string) => {
      if (range === "month") return monthKey(d) === thisMonth;
      if (range === "last_month") return monthKey(d) === shiftMonth(thisMonth, -1);
      if (range === "year") return d.slice(0, 4) === today.slice(0, 4);
      return true;
    },
    [range, thisMonth, today],
  );

  // The app records every amount in EGP (the form has no currency field); guard anyway.
  const egpIncome = useMemo(() => income.filter((r) => r.currency === "EGP"), [income]);
  const egpExpenses = useMemo(() => expenses.filter((r) => r.currency === "EGP"), [expenses]);
  const totalIn = sumMoney(egpIncome.filter((r) => inRange(r.occurred_on)).map((r) => r.amount));
  const totalOut = sumMoney(egpExpenses.filter((r) => inRange(r.occurred_on)).map((r) => r.amount));
  const net = Math.round((totalIn - totalOut) * 100) / 100;

  const monthly: Point[] = useMemo(() => {
    const keys = Array.from({ length: 12 }, (_, i) => shiftMonth(thisMonth, i - 11));
    return keys.map((k) => ({
      label: `${f.monthShort(`${k}-01`)}${k.endsWith("-01") ? ` ${k.slice(2, 4)}` : ""}`,
      income: sumMoney(egpIncome.filter((r) => monthKey(r.occurred_on) === k).map((r) => r.amount)),
      expenses: sumMoney(egpExpenses.filter((r) => monthKey(r.occurred_on) === k).map((r) => r.amount)),
    }));
  }, [egpIncome, egpExpenses, thisMonth, f]);

  const byCategory = (rows: { category: string; amount: number; occurred_on: string }[]) => {
    const map = new Map<string, number[]>();
    for (const r of rows.filter((x) => inRange(x.occurred_on))) map.set(r.category, [...(map.get(r.category) ?? []), r.amount]);
    return [...map.entries()].map(([label, v]) => ({ label: t(label), value: sumMoney(v) })).sort((a, b) => b.value - a.value);
  };

  const entries: Entry[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all: Entry[] = [
      ...(tab !== "expense" ? income.map((r) => ({ ...r, flow: "income" as const })) : []),
      ...(tab !== "income" ? expenses.map((r) => ({ ...r, flow: "expense" as const })) : []),
    ];
    return all
      .filter((e) => inRange(e.occurred_on) && (!q || [e.title, e.category, e.notes, e.product_name, e.campaign_name].some((v) => v?.toLowerCase().includes(q))))
      .sort((a, b) => b.occurred_on.localeCompare(a.occurred_on) || b.created_at.localeCompare(a.created_at));
  }, [income, expenses, tab, query, inRange]);

  const empty = income.length === 0 && expenses.length === 0;
  const rangeLabel = t({ month: "This month", last_month: "Last month", year: "This year", all: "All time" }[range]);

  return (
    <>
      <Toolbar>
        <Segmented
          label={t("Period")}
          value={range}
          onChange={setRange}
          items={[
            { value: "month", label: "This month" },
            { value: "last_month", label: "Last month" },
            { value: "year", label: "This year" },
            { value: "all", label: "All" },
          ]}
        />
        <div className="ms-auto flex gap-2">
          <Button onClick={() => setForm({ entity: "expense", open: true, record: { occurred_on: today } })}>
            <ArrowUpRight className="size-4 text-rose" /> {t("Expense")}
          </Button>
          <Button variant="primary" onClick={() => setForm({ entity: "income", open: true, record: { occurred_on: today } })}>
            <Plus className="size-4" strokeWidth={2} /> {t("Income")}
          </Button>
        </div>
      </Toolbar>

      {empty ? (
        <div className="rounded-xl border border-dashed border-line bg-card/50">
          <EmptyState
            icon={Wallet}
            title={t("No money recorded yet")}
            description={t("Record sales and costs as they happen. Totals, net profit and the monthly chart are calculated from these entries only.")}
            action={<Button variant="primary" onClick={() => setForm({ entity: "income", open: true, record: { occurred_on: today } })}><Plus className="size-4" /> {t("Record income")}</Button>}
          />
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-line bg-line-soft sm:grid-cols-3">
            {[
              { k: "in", l: `${t("Income")} · ${rangeLabel}`, v: f.money(totalIn, "EGP"), icon: ArrowDownLeft, c: "text-sage", alert: false },
              { k: "out", l: `${t("Expenses")} · ${rangeLabel}`, v: f.money(totalOut, "EGP"), icon: ArrowUpRight, c: "text-rose", alert: false },
              { k: "net", l: `${t("Net")} · ${rangeLabel}`, v: f.money(net, "EGP"), icon: Wallet, c: net < 0 ? "text-rose" : "text-ink", alert: net < 0 },
            ].map((tile) => (
              <div key={tile.k} className="bg-card px-5 py-4">
                <p className="flex items-center gap-1.5 text-[11.5px] text-muted"><tile.icon className={`size-3.5 ${tile.c}`} />{tile.l}</p>
                <p className={`tabular mt-1.5 text-[22px] font-semibold tracking-[-0.02em] ${tile.alert ? "text-rose" : "text-ink"}`}>{tile.v}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-3 xl:grid-cols-5">
            <Card className="xl:col-span-3">
              <CardHeader title={t("Income vs expenses")} description={t("Last 12 months, EGP")} />
              <div className="px-3 pb-3 pt-2">
                <PairedBars data={monthly} keys={[{ key: "income", name: "Income" }, { key: "expenses", name: "Expenses" }]} format={(v) => f.money(v, "EGP")} />
              </div>
            </Card>
            <Card className="xl:col-span-2">
              <CardHeader title={t("Where money goes")} description={`${t("Expenses by category")} · ${rangeLabel}`} />
              <div className="px-5 py-4">
                <ShareBars rows={byCategory(egpExpenses).slice(0, 7)} format={(v) => f.money(v, "EGP")} empty="No expenses in this period." />
              </div>
            </Card>
          </div>

          <Toolbar className="pt-2">
            <Segmented label={t("Type")} value={tab} onChange={setTab} items={[{ value: "all", label: "All" }, { value: "income", label: "Income" }, { value: "expense", label: "Expenses" }]} />
            <SearchInput value={query} onChange={setQuery} placeholder={t("Search entries")} />
          </Toolbar>

          {entries.length === 0 ? (
            <div className="rounded-xl border border-line bg-card"><EmptyState compact icon={Wallet} title={t("No entries in this period")} /></div>
          ) : (
            <DataTable
              rows={entries}
              onOpen={(e) => setForm({ entity: e.flow, open: true, record: e })}
              footer={t(entries.length === 1 ? "{n} entry" : "{n} entries", { n: entries.length })}
              minWidth={820}
              columns={[
                { key: "title", header: "Entry", className: "w-[28%]", cell: (e) => <span className="block truncate font-medium text-ink">{e.title}</span> },
                { key: "type", header: "Type", cell: (e) => <Badge tone={e.flow === "income" ? "sage" : "rose"}>{t(e.flow === "income" ? "Income" : "Expense")}</Badge> },
                { key: "cat", header: "Category", cell: (e) => <Muted>{t(e.category)}</Muted> },
                { key: "date", header: "Date", cell: (e) => <Muted>{f.shortDate(e.occurred_on)}</Muted> },
                { key: "method", header: "Method", cell: (e) => <Muted>{t(labelOf(PAYMENT_METHODS, e.payment_method))}</Muted> },
                { key: "link", header: "Linked to", cell: (e) => (e.product_name || e.campaign_name ? <Muted>{e.product_name ?? e.campaign_name}</Muted> : <Dash />) },
                {
                  key: "amount",
                  header: "Amount",
                  align: "right",
                  cell: (e) => (
                    <span className={e.flow === "income" ? "text-sage" : "text-ink"}>
                      {e.flow === "income" ? "+" : "−"}
                      {f.money(Number(e.amount), e.currency)}
                    </span>
                  ),
                },
              ]}
            />
          )}
        </div>
      )}

      <EntityDrawer
        key={form.entity}
        entity={form.entity}
        open={form.open}
        onClose={close}
        record={form.record}
        workspace="qatfa"
        relations={{ products, campaigns }}
        timeZone={timeZone}
      />
    </>
  );
}

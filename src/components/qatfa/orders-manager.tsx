"use client";

import { useCallback, useMemo, useState } from "react";
import { Factory, Plus } from "lucide-react";
import { EntityDrawer, type Row } from "@/components/forms/entity-drawer";
import type { RelationOption } from "@/components/forms/fields";
import { DataTable, Dash, Muted } from "@/components/records/data-table";
import { InlineStatus } from "@/components/records/inline-status";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterSelect, SearchInput, Toolbar } from "@/components/ui/toolbar";
import { PRODUCTION_STATUSES } from "@/lib/entities/options";
import { sumMoney } from "@/lib/money";
import type { Tables } from "@/lib/types";
import { usePrefs } from "@/components/prefs/prefs-provider";

export type OrderRow = Tables<"production_orders"> & { product_name: string | null };

export function OrdersManager({
  orders,
  products,
  timeZone,
  today,
  startNew,
}: {
  orders: OrderRow[];
  products: RelationOption[];
  timeZone: string;
  today: string;
  startNew?: boolean;
}) {
  const { t, f } = usePrefs();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [form, setForm] = useState<{ open: boolean; record: Row | null }>({ open: Boolean(startNew), record: null });
  const close = useCallback(() => setForm({ open: false, record: null }), []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter(
      (o) => (!status || o.status === status) && (!q || [o.product_name, o.supplier_name, o.material, o.notes].some((v) => v?.toLowerCase().includes(q))),
    );
  }, [orders, query, status]);

  const open = orders.filter((o) => o.status === "planning" || o.status === "in_progress" || o.status === "delayed");
  const late = open.filter((o) => o.expected_delivery && o.expected_delivery < today);
  const openUnits = open.reduce((a, o) => a + o.quantity, 0);
  const openCost = sumMoney(open.filter((o) => o.currency === "EGP").map((o) => o.production_cost));

  return (
    <>
      {orders.length > 0 && (
        <div className="mb-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line-soft sm:grid-cols-4">
          {[
            ["Open orders", String(open.length)],
            ["Pieces in production", f.number(openUnits)],
            ["Open cost (EGP)", f.money(openCost, "EGP")],
            ["Past expected delivery", String(late.length)],
          ].map(([l, v]) => (
            <div key={l} className="bg-card px-4 py-3.5">
              <p className="text-[11.5px] text-muted">{t(l)}</p>
              <p className={`tabular mt-1 text-[19px] font-semibold tracking-[-0.02em] ${l.startsWith("Past") && late.length ? "text-rose" : "text-ink"}`}>{v}</p>
            </div>
          ))}
        </div>
      )}

      <Toolbar>
        <SearchInput value={query} onChange={setQuery} placeholder={t("Search product, supplier, fabric")} />
        <FilterSelect label={t("Status")} value={status} onChange={setStatus} options={PRODUCTION_STATUSES} />
        <Button variant="primary" className="ms-auto" onClick={() => setForm({ open: true, record: null })}>
          <Plus className="size-4" strokeWidth={2} /> {t("New order")}
        </Button>
      </Toolbar>

      {orders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-card/50">
          <EmptyState
            icon={Factory}
            title={t("No production orders yet")}
            description={t("Track each manufacturing run: supplier, quantity, fabric, cost and delivery dates.")}
            action={<Button variant="primary" onClick={() => setForm({ open: true, record: null })}><Plus className="size-4" /> {t("Add order")}</Button>}
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-line bg-card"><EmptyState compact icon={Factory} title={t("No orders match")} /></div>
      ) : (
        <DataTable
          rows={filtered}
          onOpen={(o) => setForm({ open: true, record: o })}
          footer={t(filtered.length === 1 ? "{n} order" : "{n} orders", { n: filtered.length })}
          minWidth={880}
          columns={[
            { key: "product", header: "Product", cell: (o) => <span className="block truncate font-medium text-ink">{o.product_name ?? "No product linked"}</span>, className: "w-[24%]" },
            { key: "supplier", header: "Supplier", cell: (o) => (o.supplier_name ? <Muted>{o.supplier_name}</Muted> : <Dash />) },
            { key: "qty", header: "Qty", align: "right", cell: (o) => <span className="text-ink">{f.number(o.quantity)}</span> },
            { key: "cost", header: "Cost", align: "right", cell: (o) => (o.production_cost != null ? <Muted>{f.money(Number(o.production_cost), o.currency)}</Muted> : <Dash />) },
            { key: "unit", header: "Per piece", align: "right", cell: (o) => (o.production_cost != null ? <Muted>{f.money(Number(o.production_cost) / o.quantity, o.currency)}</Muted> : <Dash />) },
            { key: "status", header: "Status", cell: (o) => <InlineStatus entity="production" id={o.id} value={o.status} options={PRODUCTION_STATUSES} /> },
            {
              key: "expected",
              header: "Expected",
              cell: (o) =>
                o.actual_delivery ? (
                  <span className="text-sage">Delivered {f.shortDate(o.actual_delivery)}</span>
                ) : o.expected_delivery ? (
                  <span className={o.expected_delivery < today && o.status !== "completed" && o.status !== "cancelled" ? "text-rose" : "text-muted"}>
                    {f.relativeDay(o.expected_delivery, today)}
                  </span>
                ) : (
                  <Dash />
                ),
            },
          ]}
        />
      )}

      <EntityDrawer entity="production" open={form.open} onClose={close} record={form.record} workspace="qatfa" relations={{ products }} timeZone={timeZone} />
    </>
  );
}

"use client";

import { useCallback, useMemo, useState } from "react";
import { ImageIcon, LayoutGrid, Package, Pencil, Plus, Rows3 } from "lucide-react";
import { Drawer } from "@/components/feedback/drawer";
import { EntityDrawer, type Row } from "@/components/forms/entity-drawer";
import { MediaTile, type MediaItem } from "@/components/media/media-tile";
import { Uploader } from "@/components/media/uploader";
import { DataTable, Dash, Muted } from "@/components/records/data-table";
import { Badge, toneOf } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterSelect, SearchInput, Segmented, Toolbar } from "@/components/ui/toolbar";
import { PRODUCT_STATUSES, labelOf } from "@/lib/entities/options";
import { useLocalPreference } from "@/lib/hooks/use-local-preference";
import type { Tables } from "@/lib/types";
import { usePrefs } from "@/components/prefs/prefs-provider";

export type ProductRow = Tables<"products"> & { images: MediaItem[] };
type Color = { name: string; hex: string };

function colorsOf(p: ProductRow): Color[] {
  return Array.isArray(p.colors) ? (p.colors as unknown[]).filter((c): c is Color => typeof c === "object" && c !== null && "hex" in c) : [];
}

function margin(p: ProductRow) {
  if (p.cost_price == null || p.selling_price == null || Number(p.selling_price) === 0) return null;
  return ((Number(p.selling_price) - Number(p.cost_price)) / Number(p.selling_price)) * 100;
}

function Swatches({ colors }: { colors: Color[] }) {
  if (!colors.length) return <Dash />;
  return (
    <span className="flex items-center -space-x-1">
      {colors.slice(0, 6).map((c) => (
        <span key={c.hex + c.name} title={c.name} className="size-4 rounded-full border-2 border-card" style={{ background: c.hex }} />
      ))}
    </span>
  );
}

export function ProductsManager({
  products,
  workspaceId,
  timeZone,
  startNew,
  openId,
}: {
  products: ProductRow[];
  workspaceId: string;
  timeZone: string;
  startNew?: boolean;
  openId?: string;
}) {
  const { t, f } = usePrefs();
  const [view, setView] = useLocalPreference<"table" | "grid">("studio-products-view", "grid");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [form, setForm] = useState<{ open: boolean; record: Row | null }>({ open: Boolean(startNew), record: null });
  const [viewId, setViewId] = useState<string | null>(openId ?? null);
  const closeForm = useCallback(() => setForm({ open: false, record: null }), []);
  const closeView = useCallback(() => setViewId(null), []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter(
      (p) => (!status || p.status === status) && (!q || [p.name, p.sku, p.category, p.description].some((v) => v?.toLowerCase().includes(q))),
    );
  }, [products, query, status]);
  const viewing = products.find((p) => p.id === viewId) ?? null;

  return (
    <>
      <Toolbar>
        <SearchInput value={query} onChange={setQuery} placeholder={t("Search name, SKU, category")} />
        <FilterSelect label={t("Status")} value={status} onChange={setStatus} options={PRODUCT_STATUSES} />
        <div className="ms-auto flex items-center gap-2">
          <Segmented label={t("View")} value={view} onChange={setView} items={[{ value: "grid", label: "Grid", icon: LayoutGrid }, { value: "table", label: "Table", icon: Rows3 }]} />
          <Button variant="primary" onClick={() => setForm({ open: true, record: null })}>
            <Plus className="size-4" strokeWidth={2} /> {t("New product")}
          </Button>
        </div>
      </Toolbar>

      {products.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-card/50">
          <EmptyState
            icon={Package}
            title={t("No products yet")}
            description={t("Add your first QATFA piece with its sizes, colors, cost and price. Images can be added after.")}
            action={<Button variant="primary" onClick={() => setForm({ open: true, record: null })}><Plus className="size-4" /> {t("Add product")}</Button>}
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-line bg-card"><EmptyState compact icon={Package} title={t("No products match")} /></div>
      ) : view === "grid" ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {filtered.map((p) => {
            const cover = p.images.find((i) => i.url);
            return (
              <button key={p.id} type="button" onClick={() => setViewId(p.id)} className="group overflow-hidden rounded-xl border border-line bg-card text-start shadow-[var(--shadow-card)] transition-colors hover:border-line-strong">
                <div className="aspect-[4/5] bg-raised">
                  {cover?.url ? (
                    // eslint-disable-next-line @next/next/no-img-element -- signed private URL
                    <img src={cover.url} alt="" className="size-full object-cover" loading="lazy" />
                  ) : (
                    <div className="grid size-full place-items-center text-faint"><ImageIcon className="size-7" strokeWidth={1.3} /></div>
                  )}
                </div>
                <div className="space-y-2 px-3.5 py-3">
                  <div className="flex items-start gap-2">
                    <p className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-ink">{p.name}</p>
                    <Badge tone={toneOf(p.status)} dot>{t(labelOf(PRODUCT_STATUSES, p.status))}</Badge>
                  </div>
                  <div className="flex items-center gap-2 text-[12px]">
                    <span className="tabular text-ink">{p.selling_price != null ? f.money(Number(p.selling_price), p.currency) : "No price"}</span>
                    {p.sku && <span className="font-mono text-[11px] text-faint">{p.sku}</span>}
                    <span className="ms-auto"><Swatches colors={colorsOf(p)} /></span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <DataTable
          rows={filtered}
          onOpen={(p) => setViewId(p.id)}
          footer={t(filtered.length === 1 ? "{n} product" : "{n} products", { n: filtered.length })}
          columns={[
            { key: "name", header: "Product", cell: (p) => <span className="block truncate font-medium text-ink">{p.name}</span>, className: "w-[30%]" },
            { key: "sku", header: "SKU", cell: (p) => (p.sku ? <span className="font-mono text-[12px] text-muted">{p.sku}</span> : <Dash />) },
            { key: "cat", header: "Category", cell: (p) => (p.category ? <Muted>{p.category}</Muted> : <Dash />) },
            { key: "status", header: "Status", cell: (p) => <Badge tone={toneOf(p.status)} dot>{t(labelOf(PRODUCT_STATUSES, p.status))}</Badge> },
            { key: "colors", header: "Colors", cell: (p) => <Swatches colors={colorsOf(p)} /> },
            { key: "sizes", header: "Sizes", cell: (p) => (p.sizes.length ? <Muted>{p.sizes.join(" · ")}</Muted> : <Dash />) },
            { key: "cost", header: "Cost", align: "right", cell: (p) => (p.cost_price != null ? <Muted>{f.money(Number(p.cost_price), p.currency)}</Muted> : <Dash />) },
            { key: "price", header: "Price", align: "right", cell: (p) => (p.selling_price != null ? <span className="text-ink">{f.money(Number(p.selling_price), p.currency)}</span> : <Dash />) },
            { key: "margin", header: "Margin", align: "right", cell: (p) => { const m = margin(p); return m === null ? <Dash /> : <span className={m < 0 ? "text-rose" : "text-sage"}>{m.toFixed(0)}%</span>; } },
          ]}
        />
      )}

      {viewing && (
        <Drawer open onClose={closeView} title={viewing.name} description={[viewing.sku, viewing.category].filter(Boolean).join(" · ") || undefined} width="lg">
          <div className="space-y-6 px-5 py-5 sm:px-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <dl className="grid flex-1 grid-cols-2 gap-x-6 gap-y-3 text-[12.5px] sm:grid-cols-4">
                <div><dt className="text-faint">{t("Status")}</dt><dd className="mt-1"><Badge tone={toneOf(viewing.status)} dot>{t(labelOf(PRODUCT_STATUSES, viewing.status))}</Badge></dd></div>
                <div><dt className="text-faint">{t("Cost")}</dt><dd className="tabular mt-1 text-ink">{viewing.cost_price != null ? f.money(Number(viewing.cost_price), viewing.currency) : "—"}</dd></div>
                <div><dt className="text-faint">{t("Price")}</dt><dd className="tabular mt-1 text-ink">{viewing.selling_price != null ? f.money(Number(viewing.selling_price), viewing.currency) : "—"}</dd></div>
                <div><dt className="text-faint">{t("Margin")}</dt><dd className="tabular mt-1 text-ink">{margin(viewing) === null ? "—" : `${margin(viewing)!.toFixed(0)}%`}</dd></div>
                <div><dt className="text-faint">{t("Sizes")}</dt><dd className="mt-1 text-ink">{viewing.sizes.join(" · ") || "—"}</dd></div>
                <div className="col-span-2"><dt className="text-faint">{t("Colors")}</dt><dd className="mt-1 flex flex-wrap gap-1.5">{colorsOf(viewing).length ? colorsOf(viewing).map((c) => <Badge key={c.hex + c.name}><span className="size-2.5 rounded-full" style={{ background: c.hex }} />{c.name || c.hex}</Badge>) : "—"}</dd></div>
                <div><dt className="text-faint">{t("Launch")}</dt><dd className="mt-1 text-ink">{viewing.launch_date ? f.shortDate(viewing.launch_date) : "—"}</dd></div>
              </dl>
              <Button onClick={() => setForm({ open: true, record: viewing })}><Pencil className="size-3.5" /> {t("Edit")}</Button>
            </div>
            {viewing.description && <p className="whitespace-pre-line text-[13px] leading-relaxed text-muted">{viewing.description}</p>}
            <Uploader workspace="qatfa" workspaceId={workspaceId} folder={`products/${viewing.id}`} collection="product_image" accept="image/*" link={{ productId: viewing.id }} label={t("Drop product images here or browse")} compact />
            {viewing.images.length > 0 ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{viewing.images.map((m) => <MediaTile key={m.id} item={m} />)}</div>
            ) : (
              <p className="text-center text-[12.5px] text-faint">{t("No images yet.")}</p>
            )}
            {viewing.notes && (
              <div><p className="mb-1 text-[11px] font-medium uppercase tracking-[0.12em] text-faint">{t("Notes")}</p><p className="whitespace-pre-line text-[13px] text-muted">{viewing.notes}</p></div>
            )}
          </div>
        </Drawer>
      )}

      <EntityDrawer
        entity="product"
        open={form.open}
        onClose={closeForm}
        record={form.record}
        workspace="qatfa"
        timeZone={timeZone}
        onSaved={(res) => { if (!form.record && res.id) setViewId(res.id); }}
      />
    </>
  );
}

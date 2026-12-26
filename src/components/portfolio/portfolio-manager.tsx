"use client";

import { useCallback, useMemo, useState } from "react";
import { ExternalLink, ImageIcon, Pencil, Plus, Star, UserSquare2 } from "lucide-react";
import { Drawer } from "@/components/feedback/drawer";
import { EntityDrawer, type Row } from "@/components/forms/entity-drawer";
import { MediaTile, type MediaItem } from "@/components/media/media-tile";
import { Uploader } from "@/components/media/uploader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchInput, Segmented, Toolbar } from "@/components/ui/toolbar";
import { PORTFOLIO_CATEGORIES, labelOf } from "@/lib/entities/options";

import type { Tables } from "@/lib/types";
import { usePrefs } from "@/components/prefs/prefs-provider";

export type PortfolioRow = Tables<"portfolio_items"> & { media: MediaItem[] };

export function PortfolioManager({
  items,
  workspaceId,
  timeZone,
  startNew = false,
  openId,
}: {
  items: PortfolioRow[];
  workspaceId: string;
  timeZone: string;
  startNew?: boolean;
  openId?: string;
}) {
  const { t, f } = usePrefs();
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [form, setForm] = useState<{ open: boolean; record: Row | null }>({ open: startNew, record: null });
  const [viewId, setViewId] = useState<string | null>(openId ?? null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((i) => category === "all" || i.category === category)
      .filter((i) => !q || [i.title, i.client_name, i.description, ...i.tags].some((v) => v?.toLowerCase().includes(q)))
      .sort((a, b) => Number(b.is_featured) - Number(a.is_featured));
  }, [items, category, query]);

  const viewing = items.find((i) => i.id === viewId) ?? null;
  const closeForm = useCallback(() => setForm({ open: false, record: null }), []);
  const closeView = useCallback(() => setViewId(null), []);

  return (
    <>
      <Toolbar>
        <Segmented
          label={t("Category")}
          value={category}
          onChange={setCategory}
          items={[{ value: "all", label: "All", count: items.length }, ...PORTFOLIO_CATEGORIES.map((c) => ({ value: c.value, label: c.label, count: items.filter((i) => i.category === c.value).length }))]}
        />
        <SearchInput value={query} onChange={setQuery} placeholder={t("Search projects or tags")} />
        <Button variant="primary" className="ms-auto" onClick={() => setForm({ open: true, record: null })}>
          <Plus className="size-4" strokeWidth={2} /> {t("New project")}
        </Button>
      </Toolbar>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-card/50">
          <EmptyState
            icon={UserSquare2}
            title={t("Build your modeling portfolio")}
            description={t("Create a project for each shoot, then upload its photos and videos.")}
            action={
              <Button variant="primary" onClick={() => setForm({ open: true, record: null })}>
                <Plus className="size-4" /> {t("First project")}
              </Button>
            }
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-line bg-card">
          <EmptyState compact icon={UserSquare2} title={t("No projects match")} />
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {filtered.map((p) => {
            const cover = p.media.find((m) => m.kind === "image" && m.url) ?? p.media.find((m) => m.url);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setViewId(p.id)}
                className="group overflow-hidden rounded-xl border border-line bg-card text-start shadow-[var(--shadow-card)] transition-colors hover:border-line-strong"
              >
                <div className="relative aspect-[4/5] bg-raised">
                  {cover?.url && cover.kind === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element -- signed private URL
                    <img src={cover.url} alt="" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" loading="lazy" />
                  ) : cover?.url && cover.kind === "video" ? (
                    <video src={cover.url} className="size-full object-cover" muted preload="metadata" />
                  ) : (
                    <div className="grid size-full place-items-center text-faint">
                      <ImageIcon className="size-7" strokeWidth={1.3} />
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 bg-gradient-to-t from-black/70 to-transparent p-3 pt-10">
                    <Badge className="border-white/15 bg-black/40 text-white/85">{t(labelOf(PORTFOLIO_CATEGORIES, p.category))}</Badge>
                    {p.is_featured && <Star className="size-3.5 fill-accent text-accent" aria-label={t("Featured")} />}
                    <span className="tabular ms-auto text-[11px] text-white/70">{t(p.media.length === 1 ? "{n} file" : "{n} files", { n: p.media.length })}</span>
                  </div>
                </div>
                <div className="px-3.5 py-3">
                  <p className="truncate text-[13.5px] font-medium text-ink">{p.title}</p>
                  <p className="truncate text-[12px] text-faint">
                    {[p.client_name, p.shoot_date ? f.shortDate(p.shoot_date) : null].filter(Boolean).join(" · ") || t("No client or date")}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {viewing && (
        <Drawer open onClose={closeView} title={viewing.title} description={t(labelOf(PORTFOLIO_CATEGORIES, viewing.category))} width="lg">
          <div className="space-y-6 px-5 py-5 sm:px-6">
            <div className="flex flex-wrap items-start gap-3">
              <div className="min-w-0 flex-1 space-y-2">
                {viewing.description ? <p className="whitespace-pre-line text-[13px] leading-relaxed text-muted">{viewing.description}</p> : <p className="text-[13px] text-faint">{t("No description yet.")}</p>}
                {viewing.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {viewing.tags.map((t) => (
                      <Badge key={t}>#{t}</Badge>
                    ))}
                  </div>
                )}
                {viewing.external_links.length > 0 && (
                  <ul className="space-y-1 pt-1">
                    {viewing.external_links.map((l) => (
                      <li key={l}>
                        <a href={l} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-center gap-1 truncate text-[12.5px] text-accent hover:underline">
                          <ExternalLink className="size-3 shrink-0" /> {l.replace(/^https?:\/\//, "")}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <Button onClick={() => setForm({ open: true, record: viewing })}>
                <Pencil className="size-3.5" /> {t("Edit details")}
              </Button>
            </div>

            <Uploader
              workspace="personal_brand"
              workspaceId={workspaceId}
              folder={`portfolio/${viewing.id}`}
              collection="portfolio"
              accept="image/*,video/mp4,video/quicktime,video/webm"
              link={{ portfolioItemId: viewing.id }}
              label={t("Drop photos and videos here or browse")}
              compact
            />

            {viewing.media.length > 0 ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {viewing.media.map((m) => (
                  <MediaTile key={m.id} item={m} />
                ))}
              </div>
            ) : (
              <p className="text-center text-[12.5px] text-faint">{t("No media yet. Upload the best frames from this shoot.")}</p>
            )}
          </div>
        </Drawer>
      )}

      <EntityDrawer
        entity="portfolio"
        open={form.open}
        onClose={closeForm}
        record={form.record}
        workspace="personal_brand"
        timeZone={timeZone}
        onSaved={(res) => {
          if (!form.record && res.id) setViewId(res.id);
        }}
      />
    </>
  );
}

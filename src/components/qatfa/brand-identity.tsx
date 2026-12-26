"use client";

import { useState } from "react";
import { ExternalLink, Pencil } from "lucide-react";
import { EntityDrawer } from "@/components/forms/entity-drawer";
import { MediaTile, type MediaItem } from "@/components/media/media-tile";
import { Uploader } from "@/components/media/uploader";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import type { Tables, WorkspaceKind } from "@/lib/types";
import { usePrefs } from "@/components/prefs/prefs-provider";

type Brand = Tables<"brand_settings">;

function list<T>(v: unknown, keys: (keyof T)[]): T[] {
  return Array.isArray(v) ? (v.filter((x) => x && typeof x === "object" && keys.every((k) => k in x)) as T[]) : [];
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-[12.5px] text-faint">{children}</p>;
}

export function BrandIdentity({
  brand,
  logos,
  references,
  workspace,
  workspaceId,
  timeZone,
}: {
  brand: Brand;
  logos: MediaItem[];
  references: MediaItem[];
  workspace: WorkspaceKind;
  workspaceId: string;
  timeZone: string;
}) {
  const { t } = usePrefs();
  const [editing, setEditing] = useState(false);
  const colors = list<{ name: string; hex: string }>(brand.colors, ["hex"]);
  const type = list<{ role: string; family: string }>(brand.typography, ["family"]);
  const links = list<{ label: string; url: string }>(brand.reference_links, ["url"]);

  return (
    <>
      <div className="grid gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title={brand.brand_name || t("Brand name not set")}
            description={brand.brand_name_alt || undefined}
            action={<Button size="sm" onClick={() => setEditing(true)}><Pencil className="size-3.5" /> {t("Edit identity")}</Button>}
          />
          <div className="space-y-6 px-5 py-5">
            <section>
              <h3 className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-faint">{t("Tagline")}</h3>
              {brand.tagline ? <p className="text-[15px] text-ink">{brand.tagline}</p> : <Empty>{t("No tagline yet.")}</Empty>}
            </section>
            <section>
              <h3 className="mb-2 text-[11px] font-medium uppercase tracking-[0.12em] text-faint">{t("Colors")}</h3>
              {colors.length ? (
                <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {colors.map((c) => (
                    <li key={c.hex + c.name} className="overflow-hidden rounded-lg border border-line">
                      <div className="h-14" style={{ background: c.hex }} />
                      <div className="bg-raised px-2.5 py-1.5">
                        <p className="truncate text-[12px] text-ink">{c.name || "Unnamed"}</p>
                        <p className="font-mono text-[11px] uppercase text-faint">{c.hex}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty>{t("No brand colors yet.")}</Empty>
              )}
            </section>
            <section>
              <h3 className="mb-2 text-[11px] font-medium uppercase tracking-[0.12em] text-faint">{t("Typography")}</h3>
              {type.length ? (
                <ul className="divide-y divide-line-soft rounded-lg border border-line">
                  {type.map((ty) => (
                    <li key={ty.role + ty.family} className="flex items-center justify-between px-3 py-2 text-[13px]">
                      <span className="text-muted">{ty.role || t("Use")}</span>
                      <span className="text-ink">{ty.family}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty>{t("No fonts recorded.")}</Empty>
              )}
            </section>
            <section>
              <h3 className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-faint">{t("Guidelines")}</h3>
              {brand.guidelines ? <p className="whitespace-pre-line text-[13px] leading-relaxed text-muted">{brand.guidelines}</p> : <Empty>{t("No guidelines written yet.")}</Empty>}
            </section>
            {brand.notes && (
              <section>
                <h3 className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-faint">{t("Important notes")}</h3>
                <p className="whitespace-pre-line text-[13px] leading-relaxed text-muted">{brand.notes}</p>
              </section>
            )}
          </div>
        </Card>

        <div className="space-y-3">
          <Card>
            <CardHeader title={t("Logo files")} description={t("PNG, SVG, JPG or PDF")} />
            <div className="space-y-3 p-4">
              <Uploader workspace={workspace} workspaceId={workspaceId} folder="brand/logo" collection="logo" accept="image/*,application/pdf" label={t("Upload logo files")} compact />
              {logos.length > 0 && <div className="grid grid-cols-2 gap-2">{logos.map((m) => <MediaTile key={m.id} item={m} contain aspect="aspect-square" />)}</div>}
            </div>
          </Card>
          <Card>
            <CardHeader title={t("Visual references")} description={t("Moodboard images and links")} />
            <div className="space-y-3 p-4">
              <Uploader workspace={workspace} workspaceId={workspaceId} folder="brand/references" collection="visual_reference" accept="image/*,video/*" label={t("Upload reference images")} compact />
              {references.length > 0 && <div className="grid grid-cols-3 gap-1.5">{references.map((m) => <MediaTile key={m.id} item={m} />)}</div>}
              {links.length > 0 && (
                <ul className="space-y-1.5 pt-1">
                  {links.map((l) => (
                    <li key={l.url}>
                      <a href={l.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[12.5px] text-accent hover:underline">
                        <ExternalLink className="size-3" /> {l.label || l.url}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>
        </div>
      </div>

      <EntityDrawer entity="brand" open={editing} onClose={() => setEditing(false)} record={brand} workspace={workspace} timeZone={timeZone} allowDelete={false} title={t("Edit brand identity")} />
    </>
  );
}

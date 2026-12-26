"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, ExternalLink, FileText, Film, FolderOpen, Image as ImageIcon, Link2, Loader2, Pencil, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useConfirm } from "@/components/feedback/confirm";
import { Drawer } from "@/components/feedback/drawer";
import { useToast } from "@/components/feedback/toaster";
import { EntityDrawer, type Row } from "@/components/forms/entity-drawer";
import type { RelationOption } from "@/components/forms/fields";
import { Uploader } from "@/components/media/uploader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterSelect, SearchInput, Segmented, Toolbar } from "@/components/ui/toolbar";
import { WorkspaceTag } from "@/components/ui/workspace-tag";
import { deleteEntity } from "@/lib/actions/entities";
import { getDownloadUrl } from "@/lib/actions/uploads";
import { ASSET_COLLECTIONS, ASSET_KINDS, WORKSPACE_OPTIONS, labelOf } from "@/lib/entities/options";

import { formatBytes } from "@/lib/storage-rules";
import type { Tables, WorkspaceKind } from "@/lib/types";
import { usePrefs } from "@/components/prefs/prefs-provider";

export type AssetRow = Tables<"assets"> & { workspace: WorkspaceKind; content_title: string | null; product_name: string | null; thumb: string | null };

const KIND_ICON = { image: ImageIcon, video: Film, pdf: FileText, document: FileText, link: Link2 } as const;

function Preview({ asset }: { asset: AssetRow }) {
  const [url, setUrl] = useState<string | null>(asset.thumb);
  const needsUrl = !asset.thumb && (asset.kind === "video" || asset.kind === "pdf");
  useEffect(() => {
    if (!needsUrl) return;
    let live = true;
    getDownloadUrl(asset.id, "view").then((r) => live && r.ok && setUrl(r.url ?? null));
    return () => {
      live = false;
    };
  }, [asset.id, needsUrl]);

  if (asset.kind === "image" && url)
    // eslint-disable-next-line @next/next/no-img-element -- signed private URL
    return <img src={url} alt={asset.name} className="max-h-[60vh] w-full rounded-lg border border-line object-contain" />;
  if (asset.kind === "video" && url) return <video src={url} controls className="max-h-[60vh] w-full rounded-lg border border-line bg-black" />;
  if (asset.kind === "pdf" && url) return <iframe src={url} title={asset.name} className="h-[60vh] w-full rounded-lg border border-line bg-white" />;
  if (needsUrl && !url) return <div className="grid h-48 place-items-center rounded-lg border border-line bg-raised"><Loader2 className="size-5 animate-spin text-faint" /></div>;
  const Icon = KIND_ICON[asset.kind];
  return <div className="grid h-40 place-items-center rounded-lg border border-line bg-raised text-faint"><Icon className="size-8" strokeWidth={1.3} /></div>;
}

export function AssetsLibrary({
  assets,
  workspaceIds,
  content,
  products,
  timeZone,
  startLink,
  openId,
}: {
  assets: AssetRow[];
  workspaceIds: Partial<Record<WorkspaceKind, string>>;
  content: RelationOption[];
  products: RelationOption[];
  timeZone: string;
  startLink?: boolean;
  openId?: string;
}) {
  const { t, f } = usePrefs();
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [uploadTo, setUploadTo] = useState<WorkspaceKind>("personal_brand");
  const [workspace, setWorkspace] = useState("");
  const [kind, setKind] = useState("");
  const [collection, setCollection] = useState("");
  const [query, setQuery] = useState("");
  const [viewId, setViewId] = useState<string | null>(openId ?? null);
  const [form, setForm] = useState<{ entity: "asset" | "link"; open: boolean; record: Row | null }>({ entity: "link", open: Boolean(startLink), record: null });
  const [busy, setBusy] = useState(false);
  const closeForm = useCallback(() => setForm((f) => ({ ...f, open: false, record: null })), []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return assets.filter(
      (a) =>
        (!workspace || a.workspace === workspace) &&
        (!kind || a.kind === kind) &&
        (!collection || a.collection === collection) &&
        (!q || [a.name, a.description, a.content_title, a.product_name, ...a.tags].some((v) => v?.toLowerCase().includes(q))),
    );
  }, [assets, workspace, kind, collection, query]);
  const viewing = assets.find((a) => a.id === viewId) ?? null;

  async function download(a: AssetRow) {
    if (a.kind === "link") return window.open(a.external_url!, "_blank", "noopener,noreferrer");
    setBusy(true);
    const res = await getDownloadUrl(a.id);
    setBusy(false);
    if (!res.ok || !res.url) return toast(res.message || "Couldn't prepare the download.", "error");
    window.location.assign(res.url);
  }

  async function remove(a: AssetRow) {
    const ok = await confirm({ title: t("Delete \"{name}\"?", { name: a.name }), message: t(a.kind === "link" ? "The saved link will be removed." : "The file will be permanently removed from storage.") });
    if (!ok) return;
    setBusy(true);
    const res = await deleteEntity("asset", a.id);
    setBusy(false);
    toast(res.message, res.ok ? "success" : "error");
    if (res.ok) {
      setViewId(null);
      router.refresh();
    }
  }

  const wsId = workspaceIds[uploadTo];

  return (
    <>
      <div className="mb-4 rounded-xl border border-line bg-card p-4">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <p className="text-[13px] font-medium text-ink">{t("Add to library")}</p>
          <Segmented label={t("Upload to workspace")} value={uploadTo} onChange={setUploadTo} items={WORKSPACE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))} />
          <Button size="sm" className="ms-auto" onClick={() => setForm({ entity: "link", open: true, record: { workspace: uploadTo } })}>
            <Link2 className="size-3.5" /> {t("Save a link")}
          </Button>
        </div>
        {wsId ? (
          <Uploader key={uploadTo} workspace={uploadTo} workspaceId={wsId} folder="library" collection="general" hint={t("Images, videos, PDFs and documents up to 50 MB each. Files are private to you.")} />
        ) : null}
      </div>

      <Toolbar>
        <SearchInput value={query} onChange={setQuery} placeholder={t("Search name, tag, linked item")} />
        <FilterSelect label={t("Workspace")} value={workspace} onChange={setWorkspace} options={WORKSPACE_OPTIONS} />
        <FilterSelect label={t("Type")} value={kind} onChange={setKind} options={ASSET_KINDS} />
        <FilterSelect label={t("Collection")} value={collection} onChange={setCollection} options={ASSET_COLLECTIONS} />
        <p className="ms-auto text-[12px] text-faint">{t("{a} of {b}", { a: filtered.length, b: assets.length })}</p>
      </Toolbar>

      {assets.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-card/50">
          <EmptyState icon={FolderOpen} title={t("Your library is empty")} description={t("Upload footage, photos, PDFs and documents, or save links to Drive folders and references.")} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-line bg-card"><EmptyState compact icon={FolderOpen} title={t("No files match")} /></div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
          {filtered.map((a) => {
            const Icon = KIND_ICON[a.kind];
            return (
              <button key={a.id} type="button" onClick={() => setViewId(a.id)} className="group overflow-hidden rounded-xl border border-line bg-card text-start transition-colors hover:border-line-strong">
                <div className="aspect-[4/3] bg-raised">
                  {a.thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element -- signed private URL
                    <img src={a.thumb} alt="" className="size-full object-cover" loading="lazy" />
                  ) : (
                    <div className="grid size-full place-items-center text-faint"><Icon className="size-7" strokeWidth={1.3} /></div>
                  )}
                </div>
                <div className="space-y-1.5 px-3 py-2.5">
                  <p className="truncate text-[12.5px] text-ink">{a.name}</p>
                  <div className="flex items-center gap-1.5">
                    <WorkspaceTag kind={a.workspace} />
                    <span className="truncate text-[11px] text-faint">{a.kind === "link" ? "Link" : formatBytes(a.size_bytes ?? 0)}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {viewing && (
        <Drawer open onClose={() => setViewId(null)} title={viewing.name} description={`${t(labelOf(ASSET_KINDS, viewing.kind))} · ${t(labelOf(ASSET_COLLECTIONS, viewing.collection))}`} width="lg">
          <div className="space-y-5 px-5 py-5 sm:px-6">
            {viewing.kind === "link" ? (
              <a href={viewing.external_url!} target="_blank" rel="noreferrer" className="flex items-center gap-2 break-all rounded-lg border border-line bg-raised px-4 py-3 text-[13px] text-accent hover:underline">
                <ExternalLink className="size-4 shrink-0" /> {viewing.external_url}
              </a>
            ) : (
              <Preview key={viewing.id} asset={viewing} />
            )}
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" onClick={() => download(viewing)} disabled={busy}>
                {viewing.kind === "link" ? <><ExternalLink className="size-4" /> {t("Open link")}</> : <><Download className="size-4" /> {t("Download")}</>}
              </Button>
              <Button onClick={() => setForm({ entity: viewing.kind === "link" ? "link" : "asset", open: true, record: viewing })}><Pencil className="size-3.5" /> {t("Edit details")}</Button>
              <Button variant="danger" className="ms-auto" onClick={() => remove(viewing)} disabled={busy}><Trash2 className="size-3.5" /> {t("Delete")}</Button>
            </div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-[12.5px]">
              <div><dt className="text-faint">{t("Workspace")}</dt><dd className="mt-1"><WorkspaceTag kind={viewing.workspace} /></dd></div>
              <div><dt className="text-faint">{t("Added")}</dt><dd className="mt-1 text-ink">{f.shortDate(viewing.created_at)}</dd></div>
              {viewing.size_bytes != null && <div><dt className="text-faint">{t("Size")}</dt><dd className="mt-1 text-ink">{formatBytes(viewing.size_bytes)}</dd></div>}
              {viewing.mime_type && <div><dt className="text-faint">{t("Format")}</dt><dd className="mt-1 truncate text-ink">{viewing.mime_type}</dd></div>}
              {viewing.content_title && <div className="col-span-2"><dt className="text-faint">{t("Linked content")}</dt><dd className="mt-1 text-ink">{viewing.content_title}</dd></div>}
              {viewing.product_name && <div className="col-span-2"><dt className="text-faint">{t("Linked product")}</dt><dd className="mt-1 text-ink">{viewing.product_name}</dd></div>}
              {viewing.tags.length > 0 && <div className="col-span-2"><dt className="text-faint">{t("Tags")}</dt><dd className="mt-1 flex flex-wrap gap-1">{viewing.tags.map((t) => <Badge key={t}>{t}</Badge>)}</dd></div>}
            </dl>
            {viewing.description && <p className="whitespace-pre-line text-[13px] text-muted">{viewing.description}</p>}
          </div>
        </Drawer>
      )}

      <EntityDrawer
        key={form.entity + String(form.record?.id ?? "")}
        entity={form.entity}
        open={form.open}
        onClose={closeForm}
        record={form.record}
        workspace={form.record?.id ? ((form.record.workspace as WorkspaceKind) ?? "personal_brand") : "choose"}
        defaultWorkspace={uploadTo}
        relations={{ content, products }}
        timeZone={timeZone}
        allowDelete={false}
      />
    </>
  );
}

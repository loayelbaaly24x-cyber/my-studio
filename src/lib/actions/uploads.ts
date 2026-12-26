"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSession } from "@/lib/data/session";
import { createClient } from "@/lib/supabase/server";
import { BUCKET, MAX_FILE_BYTES, isAllowedMime, kindFromMime } from "@/lib/storage-rules";
import { getI18n } from "@/lib/i18n/server";
import { friendlyDbError, type ActionResult } from "./result";

const schema = z.object({
  workspace: z.enum(["personal_brand", "qatfa"]),
  storagePath: z.string().min(10).max(400),
  name: z.string().trim().min(1).max(200),
  mimeType: z.string().max(120),
  size: z.number().int().min(0).max(MAX_FILE_BYTES),
  collection: z.enum(["general", "logo", "visual_reference", "product_image", "portfolio"]),
  productId: z.uuid().nullable().optional(),
  portfolioItemId: z.uuid().nullable().optional(),
  contentItemId: z.uuid().nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
});

export type UploadInput = z.input<typeof schema>;

/**
 * Records a file that the browser has just uploaded to the private bucket.
 * The path must sit inside the caller's own workspace folder; if the record
 * can't be saved, the uploaded object is removed again.
 */
export async function registerUpload(input: UploadInput): Promise<ActionResult> {
  const [session, { t }] = await Promise.all([requireSession(), getI18n()]);
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, message: t("The upload details were invalid.") };
  const v = parsed.data;
  const ws = session.workspaces[v.workspace];
  const db = await createClient();

  const cleanup = () => db.storage.from(BUCKET).remove([v.storagePath]);

  if (!ws || !v.storagePath.startsWith(`${ws.id}/`) || v.storagePath.includes("..")) {
    return { ok: false, message: t("That file isn't in this workspace.") };
  }
  if (!isAllowedMime(v.mimeType)) {
    await cleanup();
    return { ok: false, message: t("This file type isn't supported.") };
  }

  const { data, error } = await db
    .from("assets")
    .insert({
      workspace_id: ws.id,
      name: v.name,
      kind: kindFromMime(v.mimeType),
      collection: v.collection,
      storage_path: v.storagePath,
      mime_type: v.mimeType,
      size_bytes: v.size,
      product_id: v.productId ?? null,
      portfolio_item_id: v.portfolioItemId ?? null,
      content_item_id: v.contentItemId ?? null,
      tags: v.tags ?? [],
    })
    .select("id")
    .single();

  if (error || !data) {
    await cleanup();
    return { ok: false, message: t(friendlyDbError(error ?? {})) };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: t("Uploaded."), id: data.id };
}

/** Short-lived download link for one stored file the caller can read. */
export async function getDownloadUrl(assetId: string, mode: "download" | "view" = "download"): Promise<ActionResult & { url?: string }> {
  const [, { t }] = await Promise.all([requireSession(), getI18n()]);
  if (!z.uuid().safeParse(assetId).success) return { ok: false, message: t("Invalid file.") };
  const db = await createClient();
  const { data: asset } = await db.from("assets").select("storage_path, name").eq("id", assetId).maybeSingle();
  if (!asset?.storage_path) return { ok: false, message: t("File not found.") };
  const { data, error } = await db.storage
    .from(BUCKET)
    .createSignedUrl(asset.storage_path, 300, mode === "download" ? { download: asset.name } : undefined);
  if (error || !data) return { ok: false, message: t("Couldn't prepare the download.") };
  return { ok: true, message: "", url: data.signedUrl };
}

"use client";

import { createClient } from "@/lib/supabase/client";
import { BUCKET, MAX_FILE_BYTES, isAllowedMime, safeFileName } from "@/lib/storage-rules";

export interface UploadedFile {
  path: string;
  name: string;
  mimeType: string;
  size: number;
}

/** Uploads straight from the browser to the private bucket (RLS-checked). */
export async function uploadToStudio(file: File, workspaceId: string, folder: string): Promise<UploadedFile> {
  if (file.size > MAX_FILE_BYTES) throw new Error(`${file.name} is larger than 50 MB.`);
  const mimeType = file.type || "application/octet-stream";
  if (!isAllowedMime(mimeType)) throw new Error(`${file.name}: this file type isn't supported.`);

  const path = `${workspaceId}/${folder}/${crypto.randomUUID()}-${safeFileName(file.name)}`;
  const supabase = createClient();
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    contentType: mimeType,
    upsert: false,
    cacheControl: "3600",
  });
  if (error) throw new Error(`${file.name}: upload failed (${error.message}).`);
  return { path, name: file.name, mimeType, size: file.size };
}

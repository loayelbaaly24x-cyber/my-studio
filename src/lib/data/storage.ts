import "server-only";
import { createClient } from "@/lib/supabase/server";
import { BUCKET } from "@/lib/storage-rules";

/** Signed, time-limited URLs for private files (1 hour). */
export async function signPaths(paths: (string | null | undefined)[]): Promise<Record<string, string>> {
  const unique = [...new Set(paths.filter((p): p is string => Boolean(p)))];
  if (unique.length === 0) return {};
  const db = await createClient();
  const { data } = await db.storage.from(BUCKET).createSignedUrls(unique, 3600);
  const out: Record<string, string> = {};
  for (const item of data ?? []) if (item.path && item.signedUrl) out[item.path] = item.signedUrl;
  return out;
}

import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function listAnalytics(workspaceId: string) {
  const db = await createClient();
  const { data, error } = await db
    .from("content_analytics")
    .select("*, content_items(title)")
    .eq("workspace_id", workspaceId)
    .order("recorded_on", { ascending: false })
    .limit(2000);
  if (error) throw new Error(`Could not load analytics: ${error.message}`);
  return (data ?? []).map(({ content_items, ...rest }) => ({ ...rest, content_title: content_items?.title ?? "Untitled" }));
}

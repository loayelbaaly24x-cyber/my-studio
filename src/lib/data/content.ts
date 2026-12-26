import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function listContent(workspaceId: string) {
  const db = await createClient();
  const { data, error } = await db
    .from("content_items")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("updated_at", { ascending: false })
    .limit(1000);
  if (error) throw new Error(`Could not load content: ${error.message}`);
  return data ?? [];
}

export async function listScripts(workspaceId: string) {
  const db = await createClient();
  const { data, error } = await db
    .from("scripts")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("updated_at", { ascending: false })
    .limit(500);
  if (error) throw new Error(`Could not load scripts: ${error.message}`);
  return data ?? [];
}

import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function listDeals(workspaceId: string) {
  const db = await createClient();
  const res = await db
    .from("client_deals")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("shoot_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(2000);
  if (res.error) throw new Error(`Could not load client deals: ${res.error.message}`);
  return res.data ?? [];
}

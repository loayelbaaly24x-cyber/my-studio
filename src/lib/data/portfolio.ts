import "server-only";
import { createClient } from "@/lib/supabase/server";
import { signPaths } from "./storage";

export async function listPortfolio(workspaceId: string) {
  const db = await createClient();
  const [{ data: items, error }, { data: media, error: mediaError }] = await Promise.all([
    db.from("portfolio_items").select("*").eq("workspace_id", workspaceId).order("shoot_date", { ascending: false, nullsFirst: false }),
    db
      .from("assets")
      .select("id, name, kind, storage_path, portfolio_item_id, created_at")
      .eq("workspace_id", workspaceId)
      .not("portfolio_item_id", "is", null)
      .order("created_at"),
  ]);
  if (error || mediaError) throw new Error("Could not load the portfolio.");
  const urls = await signPaths((media ?? []).map((m) => m.storage_path));
  return (items ?? []).map((item) => ({
    ...item,
    media: (media ?? [])
      .filter((m) => m.portfolio_item_id === item.id)
      .map((m) => ({ id: m.id, name: m.name, kind: m.kind, url: m.storage_path ? (urls[m.storage_path] ?? null) : null })),
  }));
}

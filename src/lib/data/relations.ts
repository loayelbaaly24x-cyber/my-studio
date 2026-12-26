import "server-only";
import type { RelationOption } from "@/components/forms/fields";
import type { RelationSource } from "@/lib/entities/registry";
import { createClient } from "@/lib/supabase/server";
import { kindOfWorkspace } from "./context";
import type { StudioSession } from "./session";

/** Options for "link to…" selects, tagged with the workspace they belong to. */
export async function relationOptions(
  session: StudioSession,
  sources: RelationSource[],
): Promise<Partial<Record<RelationSource, RelationOption[]>>> {
  const db = await createClient();
  const out: Partial<Record<RelationSource, RelationOption[]>> = {};
  const k = (id: string) => kindOfWorkspace(session, id);

  await Promise.all(
    sources.map(async (source) => {
      if (source === "content") {
        const { data } = await db.from("content_items").select("id, title, workspace_id").order("updated_at", { ascending: false }).limit(500);
        out.content = (data ?? []).map((r) => ({ value: r.id, label: r.title, workspace: k(r.workspace_id) }));
      } else if (source === "products") {
        const { data } = await db.from("products").select("id, name, sku, workspace_id").order("name").limit(500);
        out.products = (data ?? []).map((r) => ({ value: r.id, label: r.sku ? `${r.name} · ${r.sku}` : r.name, workspace: k(r.workspace_id) }));
      } else if (source === "campaigns") {
        const { data } = await db.from("marketing_campaigns").select("id, name, workspace_id").order("created_at", { ascending: false }).limit(500);
        out.campaigns = (data ?? []).map((r) => ({ value: r.id, label: r.name, workspace: k(r.workspace_id) }));
      } else {
        const { data } = await db
          .from("production_orders")
          .select("id, quantity, supplier_name, workspace_id, products(name)")
          .order("created_at", { ascending: false })
          .limit(500);
        out.production_orders = (data ?? []).map((r) => ({
          value: r.id,
          label: [r.products?.name, r.supplier_name, `${r.quantity} pcs`].filter(Boolean).join(" · "),
          workspace: k(r.workspace_id),
        }));
      }
    }),
  );
  return out;
}

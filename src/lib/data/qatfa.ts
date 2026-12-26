import "server-only";
import { createClient } from "@/lib/supabase/server";
import { signPaths } from "./storage";

function check<T>(res: { data: T | null; error: { message: string } | null }, what: string): T {
  if (res.error) throw new Error(`Could not load ${what}: ${res.error.message}`);
  return res.data as T;
}

export async function listProducts(workspaceId: string) {
  const db = await createClient();
  const [products, images] = await Promise.all([
    db.from("products").select("*").eq("workspace_id", workspaceId).order("created_at", { ascending: false }),
    db.from("assets").select("id, name, kind, storage_path, product_id").eq("workspace_id", workspaceId).eq("collection", "product_image").not("product_id", "is", null).order("created_at"),
  ]);
  const p = check(products, "products") ?? [];
  const img = check(images, "product images") ?? [];
  const urls = await signPaths(img.map((i) => i.storage_path));
  return p.map((prod) => ({
    ...prod,
    images: img.filter((i) => i.product_id === prod.id).map((i) => ({ id: i.id, name: i.name, kind: i.kind, url: i.storage_path ? (urls[i.storage_path] ?? null) : null })),
  }));
}

export async function listProductionOrders(workspaceId: string) {
  const db = await createClient();
  const res = await db.from("production_orders").select("*, products(name, sku)").eq("workspace_id", workspaceId).order("created_at", { ascending: false });
  return (check(res, "production orders") ?? []).map(({ products, ...o }) => ({ ...o, product_name: products?.name ?? null }));
}

export async function listCampaigns(workspaceId: string) {
  const db = await createClient();
  const res = await db.from("marketing_campaigns").select("*").eq("workspace_id", workspaceId).order("start_date", { ascending: false, nullsFirst: true });
  return check(res, "campaigns") ?? [];
}

export async function listLedger(workspaceId: string) {
  const db = await createClient();
  const [income, expenses] = await Promise.all([
    db.from("income").select("*, products(name), marketing_campaigns(name)").eq("workspace_id", workspaceId).order("occurred_on", { ascending: false }),
    db.from("expenses").select("*, products(name), marketing_campaigns(name)").eq("workspace_id", workspaceId).order("occurred_on", { ascending: false }),
  ]);
  const map = <T extends { products: { name: string } | null; marketing_campaigns: { name: string } | null }>(rows: T[]) =>
    rows.map(({ products, marketing_campaigns, ...r }) => ({ ...r, product_name: products?.name ?? null, campaign_name: marketing_campaigns?.name ?? null }));
  return { income: map(check(income, "income") ?? []), expenses: map(check(expenses, "expenses") ?? []) };
}

export async function brandIdentity(workspaceId: string) {
  const db = await createClient();
  const [brand, files] = await Promise.all([
    db.from("brand_settings").select("*").eq("workspace_id", workspaceId).maybeSingle(),
    db.from("assets").select("id, name, kind, storage_path, external_url, collection").eq("workspace_id", workspaceId).in("collection", ["logo", "visual_reference"]).order("created_at"),
  ]);
  const f = check(files, "brand files") ?? [];
  const urls = await signPaths(f.map((x) => x.storage_path));
  const media = (c: string) =>
    f.filter((x) => x.collection === c && x.storage_path).map((x) => ({ id: x.id, name: x.name, kind: x.kind, url: x.storage_path ? (urls[x.storage_path] ?? null) : null }));
  return { brand: check(brand, "brand identity"), logos: media("logo"), references: media("visual_reference") };
}

import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { WorkspaceKind } from "@/lib/types";
import { signPaths } from "./storage";

type KindOf = (workspaceId: string) => WorkspaceKind;

export async function listTasks(kindOf: KindOf) {
  const db = await createClient();
  const { data, error } = await db.from("tasks").select("*, content_items(title)").order("due_date", { ascending: true, nullsFirst: false }).order("created_at", { ascending: false }).limit(2000);
  if (error) throw new Error(`Could not load tasks: ${error.message}`);
  return (data ?? []).map(({ content_items, ...t }) => ({ ...t, workspace: kindOf(t.workspace_id), content_title: content_items?.title ?? null }));
}

/** Events plus content dates (filming, editing deadline, publishing) inside [from, to). */
export async function listCalendar(kindOf: KindOf, from: string, to: string) {
  const db = await createClient();
  const [events, content, orders, deals] = await Promise.all([
    db.from("calendar_events").select("*").lt("starts_at", `${to}T23:59:59Z`).or(`ends_at.gte.${from}T00:00:00Z,starts_at.gte.${from}T00:00:00Z`).order("starts_at").limit(2000),
    db
      .from("content_items")
      .select("id, title, workspace_id, status, filming_date, editing_deadline, publish_date")
      .or(`filming_date.gte.${from},editing_deadline.gte.${from},publish_date.gte.${from}`)
      .limit(2000),
    db.from("production_orders").select("id, workspace_id, expected_delivery, quantity, products(name)").gte("expected_delivery", from).lte("expected_delivery", to).limit(500),
    db
      .from("client_deals")
      .select("id, name, workspace_id, status, shoot_date, deadline")
      .not("status", "in", "(completed,cancelled)")
      .or(`shoot_date.gte.${from},deadline.gte.${from}`)
      .limit(500),
  ]);
  for (const r of [events, content, orders, deals]) if (r.error) throw new Error(`Could not load the calendar: ${r.error.message}`);

  const derived: DerivedItem[] = [];
  for (const c of content.data ?? []) {
    const ws = kindOf(c.workspace_id);
    const push = (date: string | null, type: DerivedItem["type"], label: string) => {
      if (date && date >= from && date <= to) derived.push({ id: `${c.id}:${type}`, sourceId: c.id, title: `${label}: ${c.title}`, titleKey: `${label}: {name}`, titleVars: { name: c.title }, date, type, workspace: ws, href: ws === "qatfa" ? "/qatfa/content" : "/personal-brand/content" });
    };
    push(c.filming_date, "filming", "Shoot");
    if (c.status !== "published") push(c.editing_deadline, "editing_deadline", "Edit due");
    push(c.publish_date, "publishing", "Publish");
  }
  for (const o of orders.data ?? []) {
    derived.push({
      id: `${o.id}:production`,
      sourceId: o.id,
      title: `Delivery: ${o.products?.name ?? "Production order"} (${o.quantity} pcs)`,
      titleKey: o.products?.name ? "Delivery: {name} ({n} pcs)" : "Delivery: production order ({n} pcs)",
      titleVars: { name: o.products?.name ?? "", n: o.quantity },
      date: o.expected_delivery!,
      type: "production",
      workspace: kindOf(o.workspace_id),
      href: "/qatfa/production",
    });
  }
  for (const d of deals.data ?? []) {
    const ws = kindOf(d.workspace_id);
    if (d.shoot_date && d.shoot_date >= from && d.shoot_date <= to)
      derived.push({ id: `${d.id}:filming`, sourceId: d.id, title: `Client shoot: ${d.name}`, titleKey: "Client shoot: {name}", titleVars: { name: d.name }, date: d.shoot_date, type: "filming", workspace: ws, href: `/personal-brand/clients?open=${d.id}` });
    if (d.deadline && d.deadline >= from && d.deadline <= to && d.status !== "delivered")
      derived.push({ id: `${d.id}:deadline`, sourceId: d.id, title: `Client delivery: ${d.name}`, titleKey: "Client delivery: {name}", titleVars: { name: d.name }, date: d.deadline, type: "editing_deadline", workspace: ws, href: `/personal-brand/clients?open=${d.id}` });
  }
  return { events: (events.data ?? []).map((e) => ({ ...e, workspace: kindOf(e.workspace_id) })), derived };
}

export interface DerivedItem {
  id: string;
  sourceId: string;
  title: string;
  /** English template + values, so the page can show the title in the reader's language. */
  titleKey: string;
  titleVars: Record<string, string | number>;
  date: string;
  type: "filming" | "editing_deadline" | "publishing" | "production";
  workspace: WorkspaceKind;
  href: string;
}

export async function listAssets(kindOf: KindOf) {
  const db = await createClient();
  const { data, error } = await db
    .from("assets")
    .select("*, content_items(title), products(name)")
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) throw new Error(`Could not load assets: ${error.message}`);
  const rows = data ?? [];
  // Thumbnails only for images; everything else is fetched on demand with a short-lived link.
  const urls = await signPaths(rows.filter((r) => r.kind === "image").map((r) => r.storage_path));
  return rows.map(({ content_items, products, ...a }) => ({
    ...a,
    workspace: kindOf(a.workspace_id),
    content_title: content_items?.title ?? null,
    product_name: products?.name ?? null,
    thumb: a.kind === "image" && a.storage_path ? (urls[a.storage_path] ?? null) : null,
  }));
}

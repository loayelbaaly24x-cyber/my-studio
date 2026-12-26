"use server";

import { z } from "zod";
import { kindOfWorkspace } from "@/lib/data/context";
import { requireSession } from "@/lib/data/session";
import { createClient } from "@/lib/supabase/server";
import { ASSET_KINDS, CAMPAIGN_STATUSES, CONTENT_STATUS_OPTIONS, labelOf } from "@/lib/entities/options";
import type { WorkspaceKind } from "@/lib/types";

export interface SearchHit {
  id: string;
  group: "Content" | "Clients" | "Scripts" | "Products" | "Tasks" | "Campaigns" | "Portfolio" | "Assets" | "Events";
  title: string;
  subtitle: string | null;
  workspace: WorkspaceKind;
  href: string;
}

const query = z.string().trim().min(2).max(80);

/** Escapes LIKE wildcards and the characters PostgREST uses inside or() filters. */
function pattern(q: string) {
  return `%${q.replace(/[\\%_]/g, (c) => `\\${c}`).replace(/[,()"]/g, " ")}%`;
}

export async function searchStudio(raw: string): Promise<SearchHit[]> {
  const session = await requireSession();
  const parsed = query.safeParse(raw);
  if (!parsed.success) return [];
  const p = pattern(parsed.data);
  const k = (id: string) => kindOfWorkspace(session, id);
  const db = await createClient();
  const LIMIT = 6;

  const [content, deals, scripts, products, tasks, campaigns, portfolio, assets, events] = await Promise.all([
    db.from("content_items").select("id, title, status, workspace_id").or(`title.ilike.${p},description.ilike.${p},hook.ilike.${p},location.ilike.${p}`).limit(LIMIT),
    db.from("client_deals").select("id, name, title, workspace_id").or(`name.ilike.${p},title.ilike.${p},contact.ilike.${p},gift_details.ilike.${p}`).limit(LIMIT),
    db.from("scripts").select("id, title, workspace_id").or(`title.ilike.${p},hook.ilike.${p},main_content.ilike.${p}`).limit(LIMIT),
    db.from("products").select("id, name, sku, workspace_id").or(`name.ilike.${p},sku.ilike.${p},category.ilike.${p}`).limit(LIMIT),
    db.from("tasks").select("id, title, status, workspace_id").or(`title.ilike.${p},description.ilike.${p}`).limit(LIMIT),
    db.from("marketing_campaigns").select("id, name, status, workspace_id").or(`name.ilike.${p},objective.ilike.${p}`).limit(LIMIT),
    db.from("portfolio_items").select("id, title, client_name, workspace_id").or(`title.ilike.${p},client_name.ilike.${p}`).limit(LIMIT),
    db.from("assets").select("id, name, kind, workspace_id").ilike("name", p).limit(LIMIT),
    db.from("calendar_events").select("id, title, starts_at, workspace_id").or(`title.ilike.${p},location.ilike.${p}`).limit(LIMIT),
  ]);

  const hits: SearchHit[] = [];
  const base = (ws: WorkspaceKind) => (ws === "qatfa" ? "/qatfa" : "/personal-brand");
  for (const r of content.data ?? []) hits.push({ id: r.id, group: "Content", title: r.title, subtitle: labelOf(CONTENT_STATUS_OPTIONS, r.status), workspace: k(r.workspace_id), href: `${base(k(r.workspace_id))}/content?open=${r.id}` });
  for (const r of deals.data ?? []) hits.push({ id: r.id, group: "Clients", title: r.name, subtitle: r.title, workspace: k(r.workspace_id), href: `/personal-brand/clients?open=${r.id}` });
  for (const r of scripts.data ?? []) hits.push({ id: r.id, group: "Scripts", title: r.title, subtitle: null, workspace: k(r.workspace_id), href: `/personal-brand/scripts?id=${r.id}` });
  for (const r of products.data ?? []) hits.push({ id: r.id, group: "Products", title: r.name, subtitle: r.sku, workspace: k(r.workspace_id), href: `/qatfa/products?open=${r.id}` });
  for (const r of tasks.data ?? []) hits.push({ id: r.id, group: "Tasks", title: r.title, subtitle: r.status === "done" ? "Done" : null, workspace: k(r.workspace_id), href: `/tasks?view=${r.status === "done" ? "completed" : "all"}&open=${r.id}` });
  for (const r of campaigns.data ?? []) hits.push({ id: r.id, group: "Campaigns", title: r.name, subtitle: labelOf(CAMPAIGN_STATUSES, r.status), workspace: k(r.workspace_id), href: `/qatfa/marketing?open=${r.id}` });
  for (const r of portfolio.data ?? []) hits.push({ id: r.id, group: "Portfolio", title: r.title, subtitle: r.client_name, workspace: k(r.workspace_id), href: `/personal-brand/portfolio?open=${r.id}` });
  for (const r of assets.data ?? []) hits.push({ id: r.id, group: "Assets", title: r.name, subtitle: labelOf(ASSET_KINDS, r.kind), workspace: k(r.workspace_id), href: `/assets?open=${r.id}` });
  for (const r of events.data ?? []) hits.push({ id: r.id, group: "Events", title: r.title, subtitle: r.starts_at.slice(0, 10), workspace: k(r.workspace_id), href: `/calendar?view=day&date=${r.starts_at.slice(0, 10)}` });
  return hits;
}

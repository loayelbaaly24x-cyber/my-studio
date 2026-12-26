import "server-only";
import { sumMoney } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";
import { addDays } from "@/lib/format";
import { signPaths } from "./storage";

export async function personalOverview(workspaceId: string, today: string) {
  const db = await createClient();
  const monthStart = `${today.slice(0, 7)}-01`;
  const [content, portfolio, media, analytics, deals] = await Promise.all([
    db.from("content_items").select("id, title, status, content_type, filming_date, editing_deadline, publish_date, published_at, final_video_url, location").eq("workspace_id", workspaceId),
    db.from("portfolio_items").select("id, title, category, is_featured").eq("workspace_id", workspaceId),
    db
      .from("assets")
      .select("storage_path, portfolio_item_id, kind, created_at")
      .eq("workspace_id", workspaceId)
      .eq("collection", "portfolio")
      .eq("kind", "image")
      .order("created_at", { ascending: false })
      .limit(6),
    db.from("content_analytics").select("views, engagement_rate, recorded_on").eq("workspace_id", workspaceId).gte("recorded_on", addDays(today, -30)),
    db
      .from("client_deals")
      .select("id, name, title, status, amount, amount_paid, currency, shoot_date, deadline, videos_count, photos_count")
      .eq("workspace_id", workspaceId)
      .not("status", "in", "(completed,cancelled)"),
  ]);
  for (const r of [content, portfolio, media, analytics, deals]) if (r.error) throw new Error("Could not load the overview.");

  const items = content.data ?? [];
  const urls = await signPaths((media.data ?? []).map((m) => m.storage_path));
  const rates = (analytics.data ?? []).map((a) => a.engagement_rate).filter((r): r is number => r !== null);

  const openDeals = deals.data ?? [];
  return {
    openDeals: [...openDeals]
      .sort((a, b) => (a.shoot_date ?? a.deadline ?? "9").localeCompare(b.shoot_date ?? b.deadline ?? "9"))
      .slice(0, 5),
    openDealsCount: openDeals.length,
    owedByClients: sumMoney(openDeals.filter((d) => d.currency === "EGP" && d.amount != null).map((d) => Math.max(0, Number(d.amount) - Number(d.amount_paid)))),
    total: items.length,
    inProgress: items.filter((i) => i.status !== "published" && i.status !== "idea").length,
    ideas: items.filter((i) => i.status === "idea").length,
    publishedThisMonth: items.filter((i) => i.published_at && i.published_at.slice(0, 10) >= monthStart).length,
    views30: (analytics.data ?? []).reduce((a, r) => a + Number(r.views), 0),
    avgEngagement: rates.length ? rates.reduce((a, b) => a + Number(b), 0) / rates.length : null,
    upcomingShoots: items
      .filter((i) => i.filming_date && i.filming_date >= today && i.status !== "published")
      .sort((a, b) => a.filming_date!.localeCompare(b.filming_date!))
      .slice(0, 5)
      .map((i) => ({ id: i.id, title: i.title, date: i.filming_date!, workspace: "personal_brand" as const, source: "content" as const })),
    pendingEdits: items
      .filter((i) => i.status === "editing" || i.status === "review" || (i.status === "filming" && i.editing_deadline))
      .sort((a, b) => (a.editing_deadline ?? "9").localeCompare(b.editing_deadline ?? "9"))
      .slice(0, 6),
    recentlyPublished: items
      .filter((i) => i.status === "published")
      .sort((a, b) => (b.published_at ?? "").localeCompare(a.published_at ?? ""))
      .slice(0, 5),
    portfolioCount: (portfolio.data ?? []).length,
    portfolioByCategory: (portfolio.data ?? []).reduce<Record<string, number>>((acc, p) => {
      acc[p.category] = (acc[p.category] ?? 0) + 1;
      return acc;
    }, {}),
    portfolioCovers: (media.data ?? []).map((m) => (m.storage_path ? urls[m.storage_path] : undefined)).filter((u): u is string => Boolean(u)),
  };
}

export async function qatfaOverview(workspaceId: string, today: string) {
  const db = await createClient();
  const monthStart = `${today.slice(0, 7)}-01`;
  const nextMonth = `${addDays(`${today.slice(0, 7)}-28`, 4).slice(0, 7)}-01`;
  const [products, orders, campaigns, income, expenses, activity, tasks] = await Promise.all([
    db.from("products").select("id, name, status, launch_date").eq("workspace_id", workspaceId),
    db.from("production_orders").select("id, quantity, status, expected_delivery, supplier_name, products(name)").eq("workspace_id", workspaceId),
    db.from("marketing_campaigns").select("id, name, status, start_date").eq("workspace_id", workspaceId),
    db.from("income").select("amount, currency").eq("workspace_id", workspaceId).gte("occurred_on", monthStart).lt("occurred_on", nextMonth),
    db.from("expenses").select("amount, currency").eq("workspace_id", workspaceId).gte("occurred_on", monthStart).lt("occurred_on", nextMonth),
    db.from("activity_log").select("*").eq("workspace_id", workspaceId).order("created_at", { ascending: false }).limit(8),
    db.from("tasks").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId).neq("status", "done"),
  ]);
  for (const r of [products, orders, campaigns, income, expenses, activity, tasks]) if (r.error) throw new Error(`Could not load the QATFA overview: ${r.error.message}`);

  const p = products.data ?? [];
  const o = orders.data ?? [];
  const c = campaigns.data ?? [];
  const sum = (rows: { amount: number; currency: string }[]) =>
    rows.filter((r) => r.currency === "EGP").reduce((a, r) => a + Math.round(Number(r.amount) * 100), 0) / 100;
  const monthIncome = sum(income.data ?? []);
  const monthExpenses = sum(expenses.data ?? []);
  const openOrders = o.filter((x) => ["planning", "in_progress", "delayed"].includes(x.status));

  const launches = [
    ...p
      .filter((x) => x.launch_date && x.launch_date >= today && x.status !== "discontinued")
      .map((x) => ({ id: x.id, title: x.name, date: x.launch_date!, kind: "Product launch" as const, href: "/qatfa/products" })),
    ...c
      .filter((x) => x.start_date && x.start_date >= today && x.status !== "cancelled")
      .map((x) => ({ id: x.id, title: x.name, date: x.start_date!, kind: "Campaign" as const, href: "/qatfa/marketing" })),
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 6);

  return {
    totalProducts: p.length,
    activeProducts: p.filter((x) => x.status === "active").length,
    inDevelopment: p.filter((x) => x.status === "draft" || x.status === "in_development").length,
    openOrders: openOrders
      .sort((a, b) => (a.expected_delivery ?? "9").localeCompare(b.expected_delivery ?? "9"))
      .map((x) => ({ id: x.id, product: x.products?.name ?? "No product linked", supplier: x.supplier_name, quantity: x.quantity, status: x.status, expected: x.expected_delivery })),
    activeCampaigns: c.filter((x) => x.status === "active").length,
    launches,
    monthIncome,
    monthExpenses,
    monthNet: Math.round((monthIncome - monthExpenses) * 100) / 100,
    openTasks: tasks.count ?? 0,
    activity: (activity.data ?? []).map((a) => ({ ...a, workspace: "qatfa" as const })),
  };
}

import "server-only";
import { createClient } from "@/lib/supabase/server";
import { addDays } from "@/lib/format";
import type { ActivityEntry, ContentStatus, WorkspaceKind } from "@/lib/types";
import type { StudioSession } from "./session";

export interface UpcomingItem {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  workspace: WorkspaceKind;
  source: "content" | "event";
}

export interface WorkspaceSummary {
  kind: WorkspaceKind;
  contentInProgress: number;
  published: number;
  pendingTasks: number;
  // QATFA only
  activeProducts?: number;
  activeProduction?: number;
  monthIncome?: number;
  monthExpenses?: number;
}

export interface DashboardData {
  today: string;
  activeProjects: number;
  pendingTasks: number;
  completedTasks: number;
  overdueTasks: number;
  upcomingFilming: UpcomingItem[];
  upcomingPublishing: UpcomingItem[];
  pipeline: Record<ContentStatus, number>;
  activity: (ActivityEntry & { workspace: WorkspaceKind })[];
  summaries: Record<WorkspaceKind, WorkspaceSummary>;
  currency: string;
}

const EMPTY_PIPELINE: Record<ContentStatus, number> = {
  idea: 0,
  script: 0,
  pre_production: 0,
  filming: 0,
  editing: 0,
  review: 0,
  approved: 0,
  published: 0,
};

/** Sums decimal amounts in integer cents so totals stay exact. */
function sumMoney(rows: { amount: number }[] | null): number {
  const cents = (rows ?? []).reduce((acc, r) => acc + Math.round(Number(r.amount) * 100), 0);
  return cents / 100;
}

function failIf(error: { message: string } | null, what: string) {
  if (error) throw new Error(`Could not load ${what}: ${error.message}`);
}

export async function getDashboardData(session: StudioSession, today: string): Promise<DashboardData> {
  const supabase = await createClient();
  const qt = session.workspaces.qatfa;
  const kindOf = (wsId: string): WorkspaceKind => (wsId === qt?.id ? "qatfa" : "personal_brand");
  const horizon = addDays(today, 30);
  const monthStart = `${today.slice(0, 7)}-01`;
  const nextMonthStart = addDays(`${today.slice(0, 7)}-28`, 4).slice(0, 7) + "-01";

  const [content, tasks, filming, publishing, events, activity, orders, campaigns, products, income, expenses] =
    await Promise.all([
      supabase.from("content_items").select("workspace_id, status"),
      supabase.from("tasks").select("workspace_id, status, due_date"),
      supabase
        .from("content_items")
        .select("id, title, filming_date, workspace_id")
        .gte("filming_date", today)
        .lte("filming_date", horizon)
        .neq("status", "published")
        .order("filming_date")
        .limit(8),
      supabase
        .from("content_items")
        .select("id, title, publish_date, workspace_id")
        .gte("publish_date", today)
        .lte("publish_date", horizon)
        .neq("status", "published")
        .order("publish_date")
        .limit(8),
      supabase
        .from("calendar_events")
        .select("id, title, starts_at, event_type, workspace_id")
        .in("event_type", ["filming", "publishing"])
        .gte("starts_at", `${today}T00:00:00Z`)
        .lte("starts_at", `${horizon}T23:59:59Z`)
        .order("starts_at")
        .limit(16),
      supabase.from("activity_log").select("*").order("created_at", { ascending: false }).limit(8),
      supabase
        .from("production_orders")
        .select("id", { count: "exact", head: true })
        .in("status", ["planning", "in_progress", "delayed"]),
      supabase
        .from("marketing_campaigns")
        .select("id", { count: "exact", head: true })
        .in("status", ["planned", "active"]),
      supabase.from("products").select("id", { count: "exact", head: true }).eq("status", "active"),
      qt
        ? supabase
            .from("income")
            .select("amount")
            .eq("workspace_id", qt.id)
            .gte("occurred_on", monthStart)
            .lt("occurred_on", nextMonthStart)
        : Promise.resolve({ data: [], error: null }),
      qt
        ? supabase
            .from("expenses")
            .select("amount")
            .eq("workspace_id", qt.id)
            .gte("occurred_on", monthStart)
            .lt("occurred_on", nextMonthStart)
        : Promise.resolve({ data: [], error: null }),
    ]);

  failIf(content.error, "content");
  failIf(tasks.error, "tasks");
  failIf(filming.error, "filming dates");
  failIf(publishing.error, "publishing dates");
  failIf(events.error, "calendar events");
  failIf(activity.error, "recent activity");
  failIf(orders.error, "production orders");
  failIf(campaigns.error, "campaigns");
  failIf(products.error, "products");
  failIf(income.error, "income");
  failIf(expenses.error, "expenses");

  const pipeline = { ...EMPTY_PIPELINE };
  const perWs: Record<WorkspaceKind, { inProgress: number; published: number; pending: number }> = {
    personal_brand: { inProgress: 0, published: 0, pending: 0 },
    qatfa: { inProgress: 0, published: 0, pending: 0 },
  };
  for (const row of content.data ?? []) {
    pipeline[row.status] += 1;
    const bucket = perWs[kindOf(row.workspace_id)];
    if (row.status === "published") bucket.published += 1;
    else bucket.inProgress += 1;
  }

  let pendingTasks = 0;
  let completedTasks = 0;
  let overdueTasks = 0;
  for (const t of tasks.data ?? []) {
    if (t.status === "done") {
      completedTasks += 1;
    } else {
      pendingTasks += 1;
      perWs[kindOf(t.workspace_id)].pending += 1;
      if (t.due_date && t.due_date < today) overdueTasks += 1;
    }
  }

  const eventItems = (events.data ?? []).map((e) => ({
    id: e.id,
    title: e.title,
    date: e.starts_at.slice(0, 10),
    workspace: kindOf(e.workspace_id),
    source: "event" as const,
    type: e.event_type,
  }));

  const byDate = (a: UpcomingItem, b: UpcomingItem) => a.date.localeCompare(b.date);

  const upcomingFilming: UpcomingItem[] = [
    ...(filming.data ?? []).map((c) => ({
      id: c.id,
      title: c.title,
      date: c.filming_date!,
      workspace: kindOf(c.workspace_id),
      source: "content" as const,
    })),
    ...eventItems.filter((e) => e.type === "filming"),
  ]
    .sort(byDate)
    .slice(0, 5);

  const upcomingPublishing: UpcomingItem[] = [
    ...(publishing.data ?? []).map((c) => ({
      id: c.id,
      title: c.title,
      date: c.publish_date!,
      workspace: kindOf(c.workspace_id),
      source: "content" as const,
    })),
    ...eventItems.filter((e) => e.type === "publishing"),
  ]
    .sort(byDate)
    .slice(0, 5);

  const activeContent = (content.data ?? []).filter((c) => c.status !== "published").length;

  return {
    today,
    activeProjects: activeContent + (orders.count ?? 0) + (campaigns.count ?? 0),
    pendingTasks,
    completedTasks,
    overdueTasks,
    upcomingFilming,
    upcomingPublishing,
    pipeline,
    activity: (activity.data ?? []).map((a) => ({ ...a, workspace: kindOf(a.workspace_id) })),
    currency: qt?.currency ?? session.profile?.default_currency ?? "EGP",
    summaries: {
      personal_brand: {
        kind: "personal_brand",
        contentInProgress: perWs.personal_brand.inProgress,
        published: perWs.personal_brand.published,
        pendingTasks: perWs.personal_brand.pending,
      },
      qatfa: {
        kind: "qatfa",
        contentInProgress: perWs.qatfa.inProgress,
        published: perWs.qatfa.published,
        pendingTasks: perWs.qatfa.pending,
        activeProducts: products.count ?? 0,
        activeProduction: orders.count ?? 0,
        monthIncome: sumMoney(income.data),
        monthExpenses: sumMoney(expenses.data),
      },
    },
  };
}


export interface DashboardCharts {
  weeklyViews: { label: string; date: string; views: number }[];
  hasViews: boolean;
  money: { label: string; date: string; income: number; expenses: number }[];
  hasMoney: boolean;
}

/** Views per week (last 12 weeks, Personal Brand) and QATFA income vs expenses (last 6 months). */
export async function getDashboardCharts(session: StudioSession, today: string): Promise<DashboardCharts> {
  const db = await createClient();
  const pb = session.workspaces.personal_brand;
  const qt = session.workspaces.qatfa;
  const dow = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  const thisWeek = addDays(today, -dow);
  const weekStarts = Array.from({ length: 12 }, (_, i) => addDays(thisWeek, (i - 11) * 7));
  const monthKeys = Array.from({ length: 6 }, (_, i) => {
    const [y, m] = today.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1 + i - 5, 1)).toISOString().slice(0, 7);
  });

  const [analytics, income, expenses] = await Promise.all([
    pb
      ? db.from("content_analytics").select("views, recorded_on").eq("workspace_id", pb.id).gte("recorded_on", weekStarts[0])
      : Promise.resolve({ data: [], error: null }),
    qt
      ? db.from("income").select("amount, occurred_on, currency").eq("workspace_id", qt.id).gte("occurred_on", `${monthKeys[0]}-01`)
      : Promise.resolve({ data: [], error: null }),
    qt
      ? db.from("expenses").select("amount, occurred_on, currency").eq("workspace_id", qt.id).gte("occurred_on", `${monthKeys[0]}-01`)
      : Promise.resolve({ data: [], error: null }),
  ]);
  failIf(analytics.error, "analytics");
  failIf(income.error, "income");
  failIf(expenses.error, "expenses");

  const weeklyViews = weekStarts.map((w, i) => {
    const end = weekStarts[i + 1] ?? addDays(w, 7);
    const views = (analytics.data ?? []).filter((a) => a.recorded_on >= w && a.recorded_on < end).reduce((s, a) => s + Number(a.views), 0);
    // `label` is filled in the reader's language on the page.
    return { label: w, date: w, views };
  });
  type Money = { amount: number; occurred_on: string; currency: string };
  const egp = (rows: Money[] | null) => (rows ?? []).filter((r) => r.currency === "EGP");
  const money = monthKeys.map((k) => ({
    label: k,
    date: `${k}-01`,
    income: sumMoney(egp(income.data as Money[] | null).filter((r) => r.occurred_on.startsWith(k))),
    expenses: sumMoney(egp(expenses.data as Money[] | null).filter((r) => r.occurred_on.startsWith(k))),
  }));

  return {
    weeklyViews,
    hasViews: (analytics.data ?? []).length > 0,
    money,
    hasMoney: (income.data ?? []).length + (expenses.data ?? []).length > 0,
  };
}

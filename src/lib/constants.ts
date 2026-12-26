import type { ContentStatus, WorkspaceKind } from "@/lib/types";

export const WORKSPACE_ROUTES: Record<WorkspaceKind, string> = {
  personal_brand: "/personal-brand",
  qatfa: "/qatfa",
};

export const WORKSPACE_LABELS: Record<WorkspaceKind, string> = {
  personal_brand: "Personal Brand",
  qatfa: "QATFA",
};

export const CONTENT_STATUSES: { value: ContentStatus; label: string }[] = [
  { value: "idea", label: "Idea" },
  { value: "script", label: "Script" },
  { value: "pre_production", label: "Pre-production" },
  { value: "filming", label: "Filming" },
  { value: "editing", label: "Editing" },
  { value: "review", label: "Review" },
  { value: "approved", label: "Approved" },
  { value: "published", label: "Published" },
];

export const ENTITY_LABELS: Record<string, string> = {
  content_items: "Content",
  scripts: "Script",
  portfolio_items: "Portfolio",
  products: "Product",
  production_orders: "Production order",
  marketing_campaigns: "Campaign",
  client_deals: "Client deal",
  income: "Income",
  expenses: "Expense",
  tasks: "Task",
  calendar_events: "Event",
  assets: "Asset",
};

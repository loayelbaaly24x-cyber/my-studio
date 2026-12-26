import type { Enums } from "@/lib/types";

export interface Option<V extends string = string> {
  value: V;
  label: string;
}

const opts = <V extends string>(pairs: [V, string][]): Option<V>[] =>
  pairs.map(([value, label]) => ({ value, label }));

export const CONTENT_TYPES = opts<Enums<"content_type">>([
  ["reel", "Reel"],
  ["tiktok", "TikTok"],
  ["youtube_short", "YouTube Short"],
  ["youtube_video", "YouTube Video"],
  ["photo", "Photo"],
  ["carousel", "Carousel"],
  ["story", "Story"],
  ["advertisement", "Advertisement"],
]);

export const PLATFORMS = opts<Enums<"content_platform">>([
  ["instagram", "Instagram"],
  ["tiktok", "TikTok"],
  ["youtube", "YouTube"],
  ["facebook", "Facebook"],
  ["snapchat", "Snapchat"],
  ["x", "X"],
  ["linkedin", "LinkedIn"],
  ["website", "Website"],
  ["other", "Other"],
]);

export const CONTENT_STATUS_OPTIONS = opts<Enums<"content_status">>([
  ["idea", "Idea"],
  ["script", "Script"],
  ["pre_production", "Pre-production"],
  ["filming", "Filming"],
  ["editing", "Editing"],
  ["review", "Review"],
  ["approved", "Approved"],
  ["published", "Published"],
]);

export const PRIORITIES = opts<Enums<"priority_level">>([
  ["low", "Low"],
  ["medium", "Medium"],
  ["high", "High"],
  ["urgent", "Urgent"],
]);

export const DELIVERY_STATUSES = opts<Enums<"delivery_status">>([
  ["not_started", "Not started"],
  ["in_progress", "In progress"],
  ["delivered", "Delivered"],
]);

export const PORTFOLIO_CATEGORIES = opts<Enums<"portfolio_category">>([
  ["fashion", "Fashion"],
  ["lifestyle", "Lifestyle"],
  ["commercial", "Commercial"],
  ["ugc", "UGC"],
  ["product_modeling", "Product Modeling"],
  ["personal_photography", "Personal Photography"],
]);

export const PRODUCT_STATUSES = opts<Enums<"product_status">>([
  ["draft", "Draft"],
  ["in_development", "In development"],
  ["upcoming", "Upcoming launch"],
  ["active", "Active"],
  ["discontinued", "Discontinued"],
]);

export const PRODUCTION_STATUSES = opts<Enums<"production_status">>([
  ["planning", "Planning"],
  ["in_progress", "In progress"],
  ["delayed", "Delayed"],
  ["completed", "Completed"],
  ["cancelled", "Cancelled"],
]);

export const CAMPAIGN_STATUSES = opts<Enums<"campaign_status">>([
  ["planned", "Planned"],
  ["active", "Active"],
  ["paused", "Paused"],
  ["completed", "Completed"],
  ["cancelled", "Cancelled"],
]);

export const DEAL_TYPES = opts<Enums<"deal_type">>([
  ["paid", "Paid"],
  ["gift", "Gift"],
  ["paid_and_gift", "Paid + gift"],
  ["free", "Free / favour"],
]);

export const DEAL_STATUSES = opts<Enums<"deal_status">>([
  ["new", "New request"],
  ["confirmed", "Confirmed"],
  ["in_progress", "In progress"],
  ["delivered", "Delivered"],
  ["completed", "Completed"],
  ["cancelled", "Cancelled"],
]);

export const PAYMENT_METHODS = opts<Enums<"payment_method">>([
  ["cash", "Cash"],
  ["bank_transfer", "Bank transfer"],
  ["card", "Card"],
  ["instapay", "InstaPay"],
  ["mobile_wallet", "Mobile wallet"],
  ["cash_on_delivery", "Cash on delivery"],
  ["other", "Other"],
]);

export const TASK_STATUSES = opts<Enums<"task_status">>([
  ["todo", "To do"],
  ["in_progress", "In progress"],
  ["blocked", "Blocked"],
  ["done", "Done"],
]);

export const EVENT_TYPES = opts<Enums<"event_type">>([
  ["filming", "Filming"],
  ["editing_deadline", "Editing deadline"],
  ["publishing", "Publishing"],
  ["production", "Production"],
  ["meeting", "Meeting"],
  ["general_task", "General task"],
]);

export const ASSET_KINDS = opts<Enums<"asset_kind">>([
  ["image", "Image"],
  ["video", "Video"],
  ["pdf", "PDF"],
  ["document", "Document"],
  ["link", "Link"],
]);

export const ASSET_COLLECTIONS = opts<Enums<"asset_collection">>([
  ["general", "General"],
  ["logo", "Logo"],
  ["visual_reference", "Visual reference"],
  ["product_image", "Product image"],
  ["portfolio", "Portfolio"],
]);

export const WORKSPACE_OPTIONS = opts<Enums<"workspace_kind">>([
  ["personal_brand", "Personal Brand"],
  ["qatfa", "QATFA"],
]);

export const CURRENCIES = opts([
  ["EGP", "EGP · Egyptian pound"],
  ["USD", "USD · US dollar"],
  ["EUR", "EUR · Euro"],
  ["SAR", "SAR · Saudi riyal"],
  ["AED", "AED · UAE dirham"],
]);

export const INCOME_CATEGORIES = ["Product sales", "Wholesale", "Collaboration", "Services", "Other"];
export const EXPENSE_CATEGORIES = [
  "Fabric & materials",
  "Manufacturing",
  "Photography & content",
  "Advertising",
  "Packaging",
  "Shipping",
  "Tools & subscriptions",
  "Other",
];

export function labelOf(options: Option[], value: string | null | undefined): string {
  if (!value) return "—";
  return options.find((o) => o.value === value)?.label ?? value;
}

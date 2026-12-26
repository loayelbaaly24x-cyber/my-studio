// Single source of truth for every editable record: which table it lives in,
// which fields the form shows, and how each field is validated on the server.
// Imported by both the server actions and the client forms, so keep it free of
// server-only code.
import type { WorkspaceKind } from "@/lib/types";
import {
  CAMPAIGN_STATUSES,
  CONTENT_STATUS_OPTIONS,
  CONTENT_TYPES,
  CURRENCIES,
  DEAL_STATUSES,
  DEAL_TYPES,
  DELIVERY_STATUSES,
  EVENT_TYPES,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  PLATFORMS,
  PORTFOLIO_CATEGORIES,
  PRIORITIES,
  PRODUCT_STATUSES,
  PRODUCTION_STATUSES,
  TASK_STATUSES,
  ASSET_COLLECTIONS,
  type Option,
} from "./options";

export type RelationSource = "content" | "products" | "campaigns" | "production_orders";

interface Base {
  name: string;
  label: string;
  required?: boolean;
  placeholder?: string;
  hint?: string;
  /** full width in the two-column form grid */
  wide?: boolean;
  max?: number;
}

export type Field =
  | (Base & { kind: "text" | "url" })
  | (Base & { kind: "textarea"; rows?: number })
  | (Base & { kind: "date" | "datetime" })
  | (Base & { kind: "integer" | "decimal" | "money"; defaultZero?: boolean })
  | (Base & { kind: "select"; options: Option[]; default?: string })
  | (Base & { kind: "multiselect"; options: Option[] })
  | (Base & { kind: "suggest"; suggestions: string[] })
  | (Base & { kind: "tags" })
  | (Base & { kind: "lines"; urls?: boolean })
  | (Base & { kind: "relation"; source: RelationSource })
  | (Base & { kind: "checkbox" })
  | (Base & { kind: "checklist" })
  | (Base & {
      kind: "pairs";
      keys: [string, string];
      labels: [string, string];
      second: "color" | "text" | "url";
    });

export interface Section {
  title: string;
  fields: Field[];
}

export type TableName =
  | "content_items"
  | "scripts"
  | "portfolio_items"
  | "content_analytics"
  | "products"
  | "production_orders"
  | "marketing_campaigns"
  | "client_deals"
  | "income"
  | "expenses"
  | "tasks"
  | "calendar_events"
  | "assets"
  | "brand_settings"
  | "workspaces";

export interface EntityDef {
  table: TableName;
  singular: string;
  /** which workspaces may hold this record */
  workspaces: WorkspaceKind[];
  /** fields shown in forms, grouped */
  sections: Section[];
  /** fields that can be changed one at a time without opening the form */
  patchable?: string[];
  /** records are created by the system (brand settings, workspaces) */
  updateOnly?: boolean;
  /** the table has no workspace_id column (workspaces itself) */
  noWorkspaceColumn?: boolean;
}

const BOTH: WorkspaceKind[] = ["personal_brand", "qatfa"];

const contentSections: Section[] = [
  {
    title: "Basics",
    fields: [
      { name: "title", label: "Title", kind: "text", required: true, wide: true, max: 200, placeholder: "What is this piece called?" },
      { name: "content_type", label: "Content type", kind: "select", options: CONTENT_TYPES, default: "reel" },
      { name: "status", label: "Status", kind: "select", options: CONTENT_STATUS_OPTIONS, default: "idea" },
      { name: "platforms", label: "Platforms", kind: "multiselect", options: PLATFORMS, wide: true },
      { name: "priority", label: "Priority", kind: "select", options: PRIORITIES, default: "medium" },
      { name: "description", label: "Description", kind: "textarea", wide: true, rows: 3 },
    ],
  },
  {
    title: "Strategy",
    fields: [
      { name: "objective", label: "Content objective", kind: "text", placeholder: "Awareness, sales, trust…" },
      { name: "target_audience", label: "Target audience", kind: "text" },
      { name: "hook", label: "Hook", kind: "textarea", wide: true, rows: 2, placeholder: "The first 3 seconds" },
      { name: "script", label: "Script", kind: "textarea", wide: true, rows: 6 },
      { name: "reference_links", label: "Reference links", kind: "lines", urls: true, wide: true, hint: "One link per line" },
    ],
  },
  {
    title: "Schedule",
    fields: [
      { name: "filming_date", label: "Filming date", kind: "date" },
      { name: "editing_deadline", label: "Editing deadline", kind: "date" },
      { name: "publish_date", label: "Publishing date", kind: "date" },
    ],
  },
  {
    title: "Production",
    fields: [
      { name: "location", label: "Location", kind: "text" },
      { name: "equipment", label: "Equipment", kind: "tags", hint: "Comma separated, e.g. A7 IV, 35mm, gimbal" },
      { name: "shot_list", label: "Shot list", kind: "textarea", wide: true, rows: 5, placeholder: "One shot per line" },
      { name: "prep_checklist", label: "Filming preparation", kind: "checklist", wide: true },
    ],
  },
  {
    title: "Delivery",
    fields: [
      { name: "delivery_status", label: "Final delivery", kind: "select", options: DELIVERY_STATUSES, default: "not_started" },
      { name: "final_video_url", label: "Final video URL", kind: "url", placeholder: "https://" },
      { name: "notes", label: "Notes", kind: "textarea", wide: true, rows: 3 },
    ],
  },
];

export const ENTITIES = {
  content: {
    table: "content_items",
    singular: "content item",
    workspaces: BOTH,
    sections: contentSections,
    patchable: ["status", "prep_checklist", "delivery_status", "filming_date", "publish_date"],
  },
  script: {
    table: "scripts",
    singular: "script",
    workspaces: BOTH,
    sections: [
      {
        title: "Script",
        fields: [
          { name: "title", label: "Script title", kind: "text", required: true, wide: true, max: 200 },
          { name: "content_item_id", label: "Linked content", kind: "relation", source: "content", wide: true },
          { name: "introduction", label: "Introduction", kind: "textarea", wide: true },
          { name: "hook", label: "Hook", kind: "textarea", wide: true },
          { name: "main_content", label: "Main content", kind: "textarea", wide: true },
          { name: "ending_cta", label: "Ending / CTA", kind: "textarea", wide: true },
          { name: "editing_notes", label: "Editing notes", kind: "textarea", wide: true },
          { name: "references", label: "References", kind: "textarea", wide: true },
        ],
      },
    ],
    patchable: ["title", "content_item_id", "introduction", "hook", "main_content", "ending_cta", "editing_notes", "references"],
  },
  portfolio: {
    table: "portfolio_items",
    singular: "portfolio project",
    workspaces: ["personal_brand"],
    sections: [
      {
        title: "Project",
        fields: [
          { name: "title", label: "Project title", kind: "text", required: true, wide: true, max: 200 },
          { name: "category", label: "Category", kind: "select", options: PORTFOLIO_CATEGORIES, required: true, default: "fashion" },
          { name: "shoot_date", label: "Shoot date", kind: "date" },
          { name: "client_name", label: "Client / brand", kind: "text" },
          { name: "is_featured", label: "Featured project", kind: "checkbox" },
          { name: "description", label: "Description", kind: "textarea", wide: true, rows: 4 },
          { name: "tags", label: "Tags", kind: "tags", wide: true, hint: "Comma separated" },
          { name: "external_links", label: "External portfolio links", kind: "lines", urls: true, wide: true, hint: "One link per line" },
        ],
      },
    ],
  },
  analytics: {
    table: "content_analytics",
    singular: "performance entry",
    workspaces: BOTH,
    sections: [
      {
        title: "Entry",
        fields: [
          { name: "content_item_id", label: "Content", kind: "relation", source: "content", required: true, wide: true },
          { name: "platform", label: "Platform", kind: "select", options: PLATFORMS, required: true, default: "instagram" },
          { name: "recorded_on", label: "Recorded on", kind: "date", required: true },
        ],
      },
      {
        title: "Numbers",
        fields: [
          { name: "views", label: "Views", kind: "integer", defaultZero: true },
          { name: "reach", label: "Reach", kind: "integer", defaultZero: true },
          { name: "likes", label: "Likes", kind: "integer", defaultZero: true },
          { name: "comments", label: "Comments", kind: "integer", defaultZero: true },
          { name: "shares", label: "Shares", kind: "integer", defaultZero: true },
          { name: "saves", label: "Saves", kind: "integer", defaultZero: true },
          {
            name: "engagement_rate",
            label: "Engagement rate %",
            kind: "decimal",
            hint: "Leave empty to calculate from reach",
          },
          { name: "notes", label: "Notes", kind: "textarea", wide: true, rows: 2 },
        ],
      },
    ],
  },
  product: {
    table: "products",
    singular: "product",
    workspaces: ["qatfa"],
    sections: [
      {
        title: "Product",
        fields: [
          { name: "name", label: "Product name", kind: "text", required: true, wide: true, max: 160 },
          { name: "sku", label: "SKU", kind: "text", placeholder: "QT-001", max: 40 },
          { name: "category", label: "Category", kind: "suggest", suggestions: ["Shirts", "T-shirts", "Trousers", "Jackets", "Knitwear", "Accessories"] },
          { name: "status", label: "Status", kind: "select", options: PRODUCT_STATUSES, default: "draft" },
          { name: "launch_date", label: "Launch date", kind: "date" },
          { name: "description", label: "Description", kind: "textarea", wide: true, rows: 3 },
        ],
      },
      {
        title: "Variants & pricing",
        fields: [
          { name: "sizes", label: "Available sizes", kind: "tags", wide: true, hint: "Comma separated, e.g. S, M, L, XL" },
          { name: "colors", label: "Available colors", kind: "pairs", keys: ["name", "hex"], labels: ["Color name", "Hex"], second: "color", wide: true },
          { name: "cost_price", label: "Cost price", kind: "money" },
          { name: "selling_price", label: "Selling price", kind: "money" },
          { name: "notes", label: "Notes", kind: "textarea", wide: true, rows: 3 },
        ],
      },
    ],
  },
  production: {
    table: "production_orders",
    singular: "production order",
    workspaces: ["qatfa"],
    sections: [
      {
        title: "Order",
        fields: [
          { name: "product_id", label: "Product", kind: "relation", source: "products", wide: true },
          { name: "supplier_name", label: "Supplier", kind: "text" },
          { name: "supplier_contact", label: "Supplier contact", kind: "text" },
          { name: "quantity", label: "Quantity (pcs)", kind: "integer", required: true },
          { name: "material", label: "Fabric / material", kind: "text" },
          { name: "production_cost", label: "Production cost", kind: "money" },
          { name: "status", label: "Status", kind: "select", options: PRODUCTION_STATUSES, default: "planning" },
        ],
      },
      {
        title: "Dates",
        fields: [
          { name: "start_date", label: "Start date", kind: "date" },
          { name: "expected_delivery", label: "Expected delivery", kind: "date" },
          { name: "actual_delivery", label: "Actual delivery", kind: "date" },
          { name: "notes", label: "Notes", kind: "textarea", wide: true, rows: 3 },
        ],
      },
    ],
    patchable: ["status"],
  },
  deal: {
    table: "client_deals",
    singular: "client deal",
    workspaces: ["personal_brand"],
    sections: [
      {
        title: "Client",
        fields: [
          { name: "name", label: "Client or page name", kind: "text", required: true, max: 160, placeholder: "e.g. @brand.cairo" },
          { name: "contact", label: "Contact", kind: "text", max: 200, placeholder: "Phone, email or handle" },
          { name: "title", label: "What is the job?", kind: "text", wide: true, max: 200, placeholder: "e.g. Winter collection reel" },
          { name: "status", label: "Status", kind: "select", options: DEAL_STATUSES, default: "new" },
          { name: "deal_type", label: "Deal type", kind: "select", options: DEAL_TYPES, default: "paid" },
        ],
      },
      {
        title: "Money and gifts",
        fields: [
          { name: "amount", label: "Agreed amount", kind: "money", hint: "Leave empty for a gift-only deal" },
          { name: "amount_paid", label: "Paid so far", kind: "money", defaultZero: true },
          { name: "gift_details", label: "What did they send?", kind: "textarea", wide: true, rows: 2, max: 1000, placeholder: "e.g. 2 perfumes, a jacket in size L" },
        ],
      },
      {
        title: "What you owe them",
        fields: [
          { name: "videos_count", label: "Videos", kind: "integer", defaultZero: true },
          { name: "photos_count", label: "Photos", kind: "integer", defaultZero: true },
          { name: "stories_count", label: "Stories", kind: "integer", defaultZero: true },
          { name: "platforms", label: "Platforms", kind: "multiselect", options: PLATFORMS, wide: true },
          { name: "shoot_date", label: "Shoot date", kind: "date" },
          { name: "deadline", label: "Delivery deadline", kind: "date" },
          { name: "brief", label: "Brief / requirements", kind: "textarea", wide: true, rows: 3 },
          { name: "notes", label: "Notes", kind: "textarea", wide: true, rows: 2 },
        ],
      },
    ],
    patchable: ["status", "amount_paid"],
  },
  campaign: {
    table: "marketing_campaigns",
    singular: "campaign",
    workspaces: ["qatfa"],
    sections: [
      {
        title: "Campaign",
        fields: [
          { name: "name", label: "Campaign name", kind: "text", required: true, wide: true, max: 160 },
          { name: "objective", label: "Objective", kind: "text", wide: true },
          { name: "target_audience", label: "Target audience", kind: "text", wide: true },
          { name: "platforms", label: "Platforms", kind: "multiselect", options: PLATFORMS, wide: true },
          { name: "budget", label: "Budget", kind: "money" },
          { name: "status", label: "Status", kind: "select", options: CAMPAIGN_STATUSES, default: "planned" },
          { name: "start_date", label: "Start date", kind: "date" },
          { name: "end_date", label: "End date", kind: "date" },
        ],
      },
      {
        title: "Outcome",
        fields: [
          { name: "results", label: "Results", kind: "textarea", wide: true, rows: 3 },
          { name: "notes", label: "Notes", kind: "textarea", wide: true, rows: 3 },
        ],
      },
    ],
    patchable: ["status"],
  },
  income: {
    table: "income",
    singular: "income entry",
    workspaces: ["qatfa"],
    sections: [
      {
        title: "Income",
        fields: [
          { name: "title", label: "Title", kind: "text", required: true, wide: true, max: 160 },
          { name: "amount", label: "Amount", kind: "money", required: true },
          { name: "occurred_on", label: "Date", kind: "date", required: true },
          { name: "category", label: "Category", kind: "suggest", suggestions: INCOME_CATEGORIES, required: true },
          { name: "payment_method", label: "Payment method", kind: "select", options: PAYMENT_METHODS, default: "cash" },
          { name: "product_id", label: "Related product", kind: "relation", source: "products" },
          { name: "campaign_id", label: "Related campaign", kind: "relation", source: "campaigns" },
          { name: "notes", label: "Notes", kind: "textarea", wide: true, rows: 2 },
        ],
      },
    ],
  },
  expense: {
    table: "expenses",
    singular: "expense",
    workspaces: ["qatfa"],
    sections: [
      {
        title: "Expense",
        fields: [
          { name: "title", label: "Title", kind: "text", required: true, wide: true, max: 160 },
          { name: "amount", label: "Amount", kind: "money", required: true },
          { name: "occurred_on", label: "Date", kind: "date", required: true },
          { name: "category", label: "Category", kind: "suggest", suggestions: EXPENSE_CATEGORIES, required: true },
          { name: "payment_method", label: "Payment method", kind: "select", options: PAYMENT_METHODS, default: "cash" },
          { name: "product_id", label: "Related product", kind: "relation", source: "products" },
          { name: "campaign_id", label: "Related campaign", kind: "relation", source: "campaigns" },
          { name: "notes", label: "Notes", kind: "textarea", wide: true, rows: 2 },
        ],
      },
    ],
  },
  task: {
    table: "tasks",
    singular: "task",
    workspaces: BOTH,
    sections: [
      {
        title: "Task",
        fields: [
          { name: "title", label: "Title", kind: "text", required: true, wide: true, max: 200 },
          { name: "content_item_id", label: "Related content", kind: "relation", source: "content", wide: true },
          { name: "priority", label: "Priority", kind: "select", options: PRIORITIES, default: "medium" },
          { name: "status", label: "Status", kind: "select", options: TASK_STATUSES, default: "todo" },
          { name: "start_date", label: "Start date", kind: "date" },
          { name: "due_date", label: "Due date", kind: "date" },
          { name: "description", label: "Description", kind: "textarea", wide: true, rows: 4 },
        ],
      },
    ],
    patchable: ["status", "due_date"],
  },
  event: {
    table: "calendar_events",
    singular: "event",
    workspaces: BOTH,
    sections: [
      {
        title: "Event",
        fields: [
          { name: "title", label: "Title", kind: "text", required: true, wide: true, max: 200 },
          { name: "event_type", label: "Type", kind: "select", options: EVENT_TYPES, required: true, default: "general_task" },
          { name: "all_day", label: "All day", kind: "checkbox" },
          { name: "starts_at", label: "Starts", kind: "datetime", required: true },
          { name: "ends_at", label: "Ends", kind: "datetime" },
          { name: "location", label: "Location", kind: "text", wide: true },
          { name: "content_item_id", label: "Related content", kind: "relation", source: "content", wide: true },
          { name: "production_order_id", label: "Related production order", kind: "relation", source: "production_orders", wide: true },
          { name: "description", label: "Notes", kind: "textarea", wide: true, rows: 3 },
        ],
      },
    ],
    patchable: ["starts_at", "ends_at"],
  },
  asset: {
    table: "assets",
    singular: "asset",
    workspaces: BOTH,
    sections: [
      {
        title: "Asset",
        fields: [
          { name: "name", label: "Name", kind: "text", required: true, wide: true, max: 200 },
          { name: "collection", label: "Collection", kind: "select", options: ASSET_COLLECTIONS, default: "general" },
          { name: "tags", label: "Tags", kind: "tags", hint: "Comma separated" },
          { name: "content_item_id", label: "Related content", kind: "relation", source: "content", wide: true },
          { name: "product_id", label: "Related product", kind: "relation", source: "products", wide: true },
          { name: "description", label: "Description", kind: "textarea", wide: true, rows: 3 },
        ],
      },
    ],
    updateOnly: true,
  },
  link: {
    table: "assets",
    singular: "link",
    workspaces: BOTH,
    sections: [
      {
        title: "Link",
        fields: [
          { name: "name", label: "Name", kind: "text", required: true, wide: true, max: 200 },
          { name: "external_url", label: "URL", kind: "url", required: true, wide: true, placeholder: "https://" },
          { name: "collection", label: "Collection", kind: "select", options: ASSET_COLLECTIONS, default: "general" },
          { name: "tags", label: "Tags", kind: "tags", hint: "Comma separated" },
          { name: "content_item_id", label: "Related content", kind: "relation", source: "content", wide: true },
          { name: "product_id", label: "Related product", kind: "relation", source: "products", wide: true },
          { name: "description", label: "Description", kind: "textarea", wide: true, rows: 3 },
        ],
      },
    ],
  },
  brand: {
    table: "brand_settings",
    singular: "brand identity",
    workspaces: BOTH,
    updateOnly: true,
    sections: [
      {
        title: "Identity",
        fields: [
          { name: "brand_name", label: "Brand name", kind: "text", max: 120 },
          { name: "brand_name_alt", label: "Name (Arabic)", kind: "text", max: 120 },
          { name: "tagline", label: "Tagline", kind: "text", wide: true, max: 240 },
          { name: "colors", label: "Brand colors", kind: "pairs", keys: ["name", "hex"], labels: ["Name", "Hex"], second: "color", wide: true },
          { name: "typography", label: "Typography", kind: "pairs", keys: ["role", "family"], labels: ["Use", "Font"], second: "text", wide: true },
          { name: "guidelines", label: "Brand guidelines", kind: "textarea", wide: true, rows: 6 },
          { name: "reference_links", label: "Visual references (links)", kind: "pairs", keys: ["label", "url"], labels: ["Label", "URL"], second: "url", wide: true },
          { name: "notes", label: "Important notes", kind: "textarea", wide: true, rows: 4 },
        ],
      },
    ],
  },
  workspace: {
    table: "workspaces",
    singular: "workspace",
    workspaces: BOTH,
    updateOnly: true,
    noWorkspaceColumn: true,
    sections: [
      {
        title: "Workspace",
        fields: [
          { name: "name", label: "Name", kind: "text", required: true, max: 80 },
          { name: "currency", label: "Currency", kind: "select", options: CURRENCIES, default: "EGP" },
          { name: "description", label: "Description", kind: "textarea", wide: true, rows: 2, max: 500 },
        ],
      },
    ],
  },
} satisfies Record<string, EntityDef>;

export type EntityKey = keyof typeof ENTITIES;

export function entityDef(key: EntityKey): EntityDef {
  return ENTITIES[key];
}

export function allFields(def: EntityDef): Field[] {
  return def.sections.flatMap((s) => s.fields);
}

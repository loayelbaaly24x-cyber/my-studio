import { History } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { WorkspaceTag } from "@/components/ui/workspace-tag";
import { CONTENT_STATUSES, ENTITY_LABELS } from "@/lib/constants";
import type { DashboardData } from "@/lib/data/dashboard";

import { getI18n } from "@/lib/i18n/server";
import type { T } from "@/lib/i18n/core";

function statusLabel(value: unknown, t: T): string {
  if (typeof value !== "string") return "";
  return (
    t(CONTENT_STATUSES.find((s) => s.value === value)?.label ??
    value.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()))
  );
}

function describe(entry: DashboardData["activity"][number], t: T): string {
  const kind = t(ENTITY_LABELS[entry.entity_type] ?? "Item");
  switch (entry.action) {
    case "created":
      return t("{thing} created", { thing: kind });
    case "deleted":
      return t("{thing} deleted", { thing: kind });
    case "status_changed": {
      const d = entry.detail as Record<string, unknown>;
      return t("{thing} moved to {status}", { thing: kind, status: statusLabel(d.to, t) });
    }
    default:
      return t("{thing} updated", { thing: kind });
  }
}

export async function ActivityCard({ activity, now }: { activity: DashboardData["activity"]; now: Date }) {
  const { t, f } = await getI18n();
  return (
    <Card>
      <CardHeader title={t("Recent activity")} description={t("Changes across both workspaces")} />
      {activity.length === 0 ? (
        <EmptyState
          compact
          icon={History}
          title={t("Nothing has happened yet")}
          description={t("Every change you make to content, products, tasks and finances will be listed here.")}
        />
      ) : (
        <ol className="px-5 py-2">
          {activity.map((entry, i) => (
            <li key={entry.id} className="relative flex gap-3 py-2.5">
              {i < activity.length - 1 && (
                <span className="absolute start-[3.5px] top-6 h-[calc(100%-12px)] w-px bg-line-soft" aria-hidden />
              )}
              <span
                className={
                  "mt-[7px] size-2 shrink-0 rounded-full border " +
                  (entry.action === "deleted"
                    ? "border-rose/60 bg-rose/20"
                    : entry.action === "status_changed"
                      ? "border-accent/70 bg-accent/25"
                      : "border-line bg-raised")
                }
                aria-hidden
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] text-ink">{entry.summary}</p>
                <p className="text-[11.5px] text-faint">
                  {describe(entry, t)} · {f.timeAgo(entry.created_at, now)}
                </p>
              </div>
              <WorkspaceTag kind={entry.workspace} className="self-start" />
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

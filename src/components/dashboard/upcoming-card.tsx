import type { LucideIcon } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { WorkspaceTag } from "@/components/ui/workspace-tag";
import type { UpcomingItem } from "@/lib/data/dashboard";
import { getI18n } from "@/lib/i18n/server";

export async function UpcomingCard({
  title,
  description,
  items,
  today,
  icon,
  emptyTitle,
  emptyText,
}: {
  title: string;
  description: string;
  items: UpcomingItem[];
  today: string;
  icon: LucideIcon;
  emptyTitle: string;
  emptyText: string;
}) {
  const { f } = await getI18n();
  return (
    <Card>
      <CardHeader title={title} description={description} />
      {items.length === 0 ? (
        <EmptyState compact icon={icon} title={emptyTitle} description={emptyText} />
      ) : (
        <ul className="divide-y divide-line-soft">
          {items.map((item) => {
            const day = new Date(`${item.date}T00:00:00Z`);
            return (
              <li key={`${item.source}-${item.id}`} className="flex items-center gap-3.5 px-5 py-3">
                <div className="flex w-10 shrink-0 flex-col items-center rounded-md border border-line-soft bg-raised py-1">
                  <span className="text-[9.5px] font-medium uppercase tracking-wider text-faint">
                    {f.monthShort(item.date)}
                  </span>
                  <span className="tabular text-[14px] font-semibold leading-tight text-ink">
                    {day.getUTCDate()}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] text-ink">{item.title}</p>
                  <p className="text-[11.5px] text-faint" title={f.formatDay(item.date)}>
                    {f.relativeDay(item.date, today)}
                  </p>
                </div>
                <WorkspaceTag kind={item.workspace} />
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

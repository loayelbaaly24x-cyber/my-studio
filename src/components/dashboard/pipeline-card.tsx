import { Clapperboard } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
import { CONTENT_STATUSES } from "@/lib/constants";
import type { ContentStatus } from "@/lib/types";
import { cn } from "@/lib/utils/cn";
import { getI18n } from "@/lib/i18n/server";

export async function PipelineCard({ pipeline }: { pipeline: Record<ContentStatus, number> }) {
  const { t } = await getI18n();
  const total = Object.values(pipeline).reduce((a, b) => a + b, 0);
  const max = Math.max(1, ...Object.values(pipeline));

  return (
    <Card className="h-full">
      <CardHeader
        title={t("Content production")}
        description={
          total === 0
            ? t("No content yet. Items appear here as they move from idea to published.")
            : t(total === 1 ? "{n} item across both workspaces" : "{n} items across both workspaces", { n: total })
        }
        action={
          <ButtonLink href="/personal-brand/content" size="sm" variant="ghost">
            {t("Open board")}
          </ButtonLink>
        }
      />
      <div className="grid grid-cols-4 gap-px overflow-hidden rounded-b-xl bg-line-soft sm:grid-cols-8">
        {CONTENT_STATUSES.map((s, i) => {
          const count = pipeline[s.value];
          const width = count === 0 ? 0 : Math.max(10, Math.round((count / max) * 100));
          return (
            <div key={s.value} className="flex flex-col bg-card px-3 pb-4 pt-4">
              <p className={cn("tabular text-[20px] font-semibold leading-none tracking-[-0.02em]", count ? "text-ink" : "text-faint")}>
                {count}
              </p>
              <p className="mt-2 truncate text-[11.5px] text-muted" title={t(s.label)}>
                <span className="me-1 text-faint">{String(i + 1).padStart(2, "0")}</span>
                {t(s.label)}
              </p>
              <div className="mt-3 h-[3px] w-full overflow-hidden rounded-full bg-line-soft">
                <div
                  className={cn(
                    "h-full rounded-full transition-[width] duration-500",
                    s.value === "published" ? "bg-sage" : "bg-accent",
                  )}
                  style={{ width: `${width}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
      {total === 0 && (
        <div className="flex items-center gap-2 border-t border-line-soft px-5 py-3 text-[12px] text-faint">
          <Clapperboard className="size-3.5" strokeWidth={1.6} /> Idea → Script → Pre-production →
          Filming → Editing → Review → Approved → Published
        </div>
      )}
    </Card>
  );
}

import Link from "next/link";
import { ArrowUpRight, Camera, Shirt } from "lucide-react";
import { Card } from "@/components/ui/card";
import { WORKSPACE_ROUTES } from "@/lib/constants";
import type { WorkspaceSummary } from "@/lib/data/dashboard";

import { getI18n } from "@/lib/i18n/server";

export async function WorkspaceSummaryCard({
  summary,
  currency,
}: {
  summary: WorkspaceSummary;
  currency: string;
}) {
  const { t, f } = await getI18n();
  const isQatfa = summary.kind === "qatfa";
  const Icon = isQatfa ? Shirt : Camera;
  const metrics: { label: string; value: string }[] = isQatfa
    ? [
        { label: "Active products", value: String(summary.activeProducts ?? 0) },
        { label: "Production orders", value: String(summary.activeProduction ?? 0) },
        { label: "Income this month", value: f.money(summary.monthIncome ?? 0, currency) },
        { label: "Expenses this month", value: f.money(summary.monthExpenses ?? 0, currency) },
      ]
    : [
        { label: "Content in progress", value: String(summary.contentInProgress) },
        { label: "Published", value: String(summary.published) },
        { label: "Open tasks", value: String(summary.pendingTasks) },
      ];

  return (
    <Card className="group">
      <Link
        href={WORKSPACE_ROUTES[summary.kind]}
        className="flex items-center gap-3 border-b border-line-soft px-5 py-4"
      >
        <span className="grid size-8 place-items-center rounded-lg bg-accent/10 text-accent">
          <Icon className="size-4" strokeWidth={1.7} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13.5px] font-medium text-ink">
            {isQatfa ? (
              <>
                {t("QATFA")} <span className="font-arabic font-normal text-muted">· قطفة</span>
              </>
            ) : (
              t("Personal Brand")
            )}
          </p>
          <p className="text-[12px] text-faint">
            {isQatfa ? t("Fashion brand · products, production, finance") : t("Video, editing, content and modeling")}
          </p>
        </div>
        <ArrowUpRight
          className="size-4 text-faint transition-colors group-hover:text-accent"
          strokeWidth={1.7}
        />
      </Link>
      <dl className={`grid divide-line-soft ${isQatfa ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"} divide-x`}>
        {metrics.map((m) => (
          <div key={m.label} className="px-5 py-4">
            <dt className="text-[11.5px] text-muted">{t(m.label)}</dt>
            <dd className="tabular mt-1.5 truncate text-[17px] font-semibold tracking-[-0.02em] text-ink">
              {m.value}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

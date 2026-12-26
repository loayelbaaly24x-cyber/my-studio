"use client";

import { BarChart3, Wallet } from "lucide-react";
import { PairedBars, TrendLine } from "@/components/charts/charts";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { DashboardCharts } from "@/lib/data/dashboard";

import { usePrefs } from "@/components/prefs/prefs-provider";

export function ChartCards({ charts }: { charts: DashboardCharts }) {
  const { t, f } = usePrefs();
  return (
    <div className="mt-3 grid gap-3 lg:grid-cols-2">
      <Card>
        <CardHeader
          title={t("Content performance")}
          description={t("Personal Brand views per week, last 12 weeks")}
          action={<ButtonLink href="/personal-brand/analytics" size="sm" variant="ghost">{t("Analytics")}</ButtonLink>}
        />
        {charts.hasViews ? (
          <div className="px-3 pb-3 pt-4">
            <TrendLine data={charts.weeklyViews.map((w) => ({ ...w, label: f.dateWith(w.date, { day: "numeric", month: "short" }) }))} dataKey="views" name="Views" height={200} />
          </div>
        ) : (
          <EmptyState compact icon={BarChart3} title={t("No performance numbers yet")} description={t("Log views and engagement for published content to see the trend.")} />
        )}
      </Card>
      <Card>
        <CardHeader
          title={t("QATFA money")}
          description={t("Income vs expenses, last 6 months (EGP)")}
          action={<ButtonLink href="/qatfa/finance" size="sm" variant="ghost">{t("Finance")}</ButtonLink>}
        />
        {charts.hasMoney ? (
          <div className="px-3 pb-3 pt-2">
            <PairedBars data={charts.money.map((m) => ({ ...m, label: f.monthShort(m.date) }))} keys={[{ key: "income", name: "Income" }, { key: "expenses", name: "Expenses" }]} format={(v) => f.money(v, "EGP")} height={212} />
          </div>
        ) : (
          <EmptyState compact icon={Wallet} title={t("No money recorded yet")} description={t("Record QATFA income and expenses to see the monthly picture.")} />
        )}
      </Card>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, CalendarClock, Factory, Package, Plus, Rocket, Wallet } from "lucide-react";
import { ActivityCard } from "@/components/dashboard/activity-card";
import { Badge, toneOf } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { PRODUCTION_STATUSES, labelOf } from "@/lib/entities/options";
import { workspaceContext } from "@/lib/data/context";
import { qatfaOverview } from "@/lib/data/overview";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "QATFA" };

export default async function QatfaOverviewPage() {
  const { t, f } = await getI18n();
  const ctx = await workspaceContext("qatfa");
  const o = await qatfaOverview(ctx.ws.id, ctx.today);
  const now = new Date();
  const month = new Intl.DateTimeFormat(f.locale, { month: "long", timeZone: ctx.timeZone }).format(now);

  return (
    <>
      <PageHeader
        eyebrow={t("QATFA")}
        title={t("Overview")}
        description={t("Products, production, launches and money for the brand.")}
        actions={
          <ButtonLink href="/qatfa/products?new=1" variant="primary">
            <Plus className="size-4" /> {t("New product")}
          </ButtonLink>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={t("Products")} value={o.totalProducts} hint={t("{a} active · {d} in development", { a: o.activeProducts, d: o.inDevelopment })} icon={Package} />
        <StatCard label={t("Open production orders")} value={o.openOrders.length} hint={t("{n} pieces", { n: f.number(o.openOrders.reduce((a, x) => a + x.quantity, 0)) })} icon={Factory} />
        <StatCard label={t("Upcoming launches")} value={o.launches.length} hint={t(o.activeCampaigns === 1 ? "{n} active campaign" : "{n} active campaigns", { n: o.activeCampaigns })} icon={Rocket} />
        <StatCard label={`${t("Net")} · ${month}`} value={f.money(o.monthNet, "EGP")} hint={t(o.openTasks === 1 ? "{n} open task" : "{n} open tasks", { n: o.openTasks })} icon={Wallet} />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <Card>
          <CardHeader title={t("{month} money", { month })} description={t("From recorded income and expenses")} action={<ButtonLink href="/qatfa/finance" size="sm" variant="ghost">{t("Finance")}</ButtonLink>} />
          <dl className="divide-y divide-line-soft">
            {[
              { l: "Income", v: o.monthIncome, icon: ArrowDownLeft, c: "text-sage" },
              { l: "Expenses", v: o.monthExpenses, icon: ArrowUpRight, c: "text-rose" },
              { l: "Net", v: o.monthNet, icon: Wallet, c: "text-accent" },
            ].map((r) => (
              <div key={r.l} className="flex items-center justify-between px-5 py-3.5">
                <dt className="flex items-center gap-2 text-[13px] text-muted"><r.icon className={`size-4 ${r.c}`} />{t(r.l)}</dt>
                <dd className={`tabular text-[15px] font-medium ${r.l === "Net" && r.v < 0 ? "text-rose" : "text-ink"}`}>{f.money(r.v, "EGP")}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card>
          <CardHeader title={t("Upcoming launches")} description={t("Product launch dates and campaign starts")} />
          {o.launches.length === 0 ? (
            <EmptyState compact icon={CalendarClock} title={t("No launches planned")} description={t("Give a product a launch date or plan a campaign.")} />
          ) : (
            <ul className="divide-y divide-line-soft">
              {o.launches.map((l) => (
                <li key={l.kind + l.id}>
                  <Link href={l.href} className="flex items-center gap-3 px-5 py-3 hover:bg-raised/40">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] text-ink">{l.title}</p>
                      <p className="text-[11.5px] text-faint">{t(l.kind)}</p>
                    </div>
                    <span className="tabular text-[12px] text-muted">{f.relativeDay(l.date, ctx.today)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title={t("Production in progress")} description={t("Open manufacturing orders")} action={<ButtonLink href="/qatfa/production" size="sm" variant="ghost">{t("Production")}</ButtonLink>} />
          {o.openOrders.length === 0 ? (
            <EmptyState compact icon={Factory} title={t("No open orders")} description={t("Production orders that are planned or in progress show here.")} />
          ) : (
            <ul className="divide-y divide-line-soft">
              {o.openOrders.slice(0, 5).map((x) => (
                <li key={x.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] text-ink">{x.product}</p>
                    <p className={`text-[11.5px] ${x.expected && x.expected < ctx.today ? "text-rose" : "text-faint"}`}>
                      {t("{n} pcs", { n: f.number(x.quantity) })}{x.supplier ? ` · ${x.supplier}` : ""}{x.expected ? ` · ${f.relativeDay(x.expected, ctx.today).toLowerCase()}` : ""}
                    </p>
                  </div>
                  <Badge tone={toneOf(x.status)} dot>{t(labelOf(PRODUCTION_STATUSES, x.status))}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-3">
        <ActivityCard activity={o.activity} now={now} />
      </div>
    </>
  );
}

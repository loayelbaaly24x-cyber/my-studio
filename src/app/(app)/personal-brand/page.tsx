import type { Metadata } from "next";
import Link from "next/link";
import { CalendarClock, Clapperboard, ExternalLink, Eye, Film, Handshake, Send, TrendingUp, UserSquare2 } from "lucide-react";
import { UpcomingCard } from "@/components/dashboard/upcoming-card";
import { Badge, toneOf } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { CONTENT_STATUS_OPTIONS, CONTENT_TYPES, DEAL_STATUSES, PORTFOLIO_CATEGORIES, labelOf } from "@/lib/entities/options";
import { workspaceContext } from "@/lib/data/context";
import { personalOverview } from "@/lib/data/overview";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Personal Brand" };

export default async function PersonalBrandOverview() {
  const { t, f } = await getI18n();
  const ctx = await workspaceContext("personal_brand");
  const o = await personalOverview(ctx.ws.id, ctx.today);

  return (
    <>
      <PageHeader
        eyebrow={t("Personal Brand")}
        title={t("Overview")}
        description={t("Videography, editing, content and modeling at a glance.")}
        actions={
          <ButtonLink href="/personal-brand/content?new=1" variant="primary">
            <Clapperboard className="size-4" /> {t("New content")}
          </ButtonLink>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={t("Content items")} value={o.total} hint={t(o.ideas === 1 ? "{n} idea waiting" : "{n} ideas waiting", { n: o.ideas })} icon={Clapperboard} />
        <StatCard label={t("In production")} value={o.inProgress} hint={t("Script to approved")} icon={Film} />
        <StatCard label={t("Published this month")} value={o.publishedThisMonth} icon={Send} />
        <StatCard
          label={t("Views, last 30 days")}
          value={f.compact(o.views30)}
          hint={o.avgEngagement === null ? t("No engagement logged") : t("{x}% avg. engagement", { x: o.avgEngagement.toFixed(1) })}
          icon={TrendingUp}
        />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <UpcomingCard
          title={t("Upcoming shoots")}
          description={t("Filming dates ahead")}
          items={o.upcomingShoots}
          today={ctx.today}
          icon={CalendarClock}
          emptyTitle={t("No shoots scheduled")}
          emptyText={t("Set a filming date on a content item to plan your next shoot.")}
        />
        <Card>
          <CardHeader
            title={t("Pending editing")}
            description={t("Filmed content waiting in the edit")}
            action={<ButtonLink href="/personal-brand/production" size="sm" variant="ghost">{t("Production")}</ButtonLink>}
          />
          {o.pendingEdits.length === 0 ? (
            <EmptyState compact icon={Film} title={t("Nothing in the edit")} description={t("Items in Editing or Review appear here with their deadlines.")} />
          ) : (
            <ul className="divide-y divide-line-soft">
              {o.pendingEdits.map((i) => (
                <li key={i.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] text-ink">{i.title}</p>
                    <p className={`text-[11.5px] ${i.editing_deadline && i.editing_deadline < ctx.today ? "text-rose" : "text-faint"}`}>
                      {i.editing_deadline ? t("Due {when}", { when: f.relativeDay(i.editing_deadline, ctx.today).toLowerCase() }) : t("No editing deadline")}
                    </p>
                  </div>
                  <Badge tone={toneOf(i.status)} dot>{t(labelOf(CONTENT_STATUS_OPTIONS, i.status))}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="mt-3">
        <CardHeader
          title={t("Client work")}
          description={
            o.owedByClients > 0
              ? t("{n} open · {owed} still owed to you", { n: o.openDealsCount, owed: f.money(o.owedByClients, "EGP") })
              : t("{n} open deals", { n: o.openDealsCount })
          }
          action={<ButtonLink href="/personal-brand/clients" size="sm" variant="ghost">{t("Clients & collabs")}</ButtonLink>}
        />
        {o.openDeals.length === 0 ? (
          <EmptyState compact icon={Handshake} title={t("No open client deals")} description={t("Paid jobs and gifts you still owe content for show here.")} />
        ) : (
          <ul className="divide-y divide-line-soft">
            {o.openDeals.map((d) => {
              const owed = d.amount != null ? Math.max(0, Number(d.amount) - Number(d.amount_paid)) : 0;
              const late = d.deadline != null && d.deadline < ctx.today && d.status !== "delivered";
              return (
                <li key={d.id}>
                  <Link href={`/personal-brand/clients?open=${d.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-raised/40">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] text-ink">{d.name}{d.title ? <span className="text-muted"> · {d.title}</span> : null}</p>
                      <p className={`text-[11.5px] ${late ? "text-rose" : "text-faint"}`}>
                        {[
                          d.videos_count ? t(d.videos_count === 1 ? "{n} video" : "{n} videos", { n: d.videos_count }) : null,
                          d.photos_count ? t(d.photos_count === 1 ? "{n} photo" : "{n} photos", { n: d.photos_count }) : null,
                          d.shoot_date ? t("Shoot {when}", { when: f.relativeDay(d.shoot_date, ctx.today) }) : null,
                          d.deadline ? t(late ? "Delivery was due {when}" : "Deliver by {when}", { when: f.relativeDay(d.deadline, ctx.today) }) : null,
                        ].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    {owed > 0 && <span className="tabular text-[12px] text-amber">{t("{owed} still owed", { owed: f.money(owed, d.currency) })}</span>}
                    <Badge tone={toneOf(d.status)} dot>{t(labelOf(DEAL_STATUSES, d.status))}</Badge>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <div className="mt-3 grid gap-3 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader title={t("Recently published")} description={t("Your latest releases")} />
          {o.recentlyPublished.length === 0 ? (
            <EmptyState compact icon={Send} title={t("Nothing published yet")} description={t("Move a content item to Published and it shows up here.")} />
          ) : (
            <ul className="divide-y divide-line-soft">
              {o.recentlyPublished.map((i) => (
                <li key={i.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] text-ink">{i.title}</p>
                    <p className="text-[11.5px] text-faint">
                      {t(labelOf(CONTENT_TYPES, i.content_type))} · {i.published_at ? f.shortDate(i.published_at) : ""}
                    </p>
                  </div>
                  {i.final_video_url ? (
                    <a href={i.final_video_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[12px] text-accent hover:underline">
                      <Eye className="size-3" /> {t("Watch")} <ExternalLink className="size-3" />
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader
            title={t("Portfolio")}
            description={t(o.portfolioCount === 1 ? "{n} project" : "{n} projects", { n: o.portfolioCount })}
            action={<ButtonLink href="/personal-brand/portfolio" size="sm" variant="ghost">{t("Open")}</ButtonLink>}
          />
          {o.portfolioCount === 0 ? (
            <EmptyState compact icon={UserSquare2} title={t("No portfolio projects yet")} description={t("Add your shoots with photos and videos.")} />
          ) : (
            <div className="space-y-4 p-5">
              {o.portfolioCovers.length > 0 && (
                <Link href="/personal-brand/portfolio" className="grid grid-cols-3 gap-1.5">
                  {o.portfolioCovers.slice(0, 6).map((u, idx) => (
                    // eslint-disable-next-line @next/next/no-img-element -- signed private URL
                    <img key={idx} src={u} alt="" className="aspect-square w-full rounded-md object-cover" loading="lazy" />
                  ))}
                </Link>
              )}
              <ul className="flex flex-wrap gap-1.5">
                {PORTFOLIO_CATEGORIES.filter((c) => o.portfolioByCategory[c.value]).map((c) => (
                  <li key={c.value}>
                    <Badge>
                      {c.label} <span className="tabular text-faint">{o.portfolioByCategory[c.value]}</span>
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}

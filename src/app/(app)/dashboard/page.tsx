import type { Metadata } from "next";
import { CalendarClock, CheckCircle2, CircleDashed, FolderKanban, Send, Video } from "lucide-react";
import { ActivityCard } from "@/components/dashboard/activity-card";
import { ChartCards } from "@/components/dashboard/chart-cards";
import { PipelineCard } from "@/components/dashboard/pipeline-card";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { UpcomingCard } from "@/components/dashboard/upcoming-card";
import { WorkspaceSummaryCard } from "@/components/dashboard/workspace-summary-card";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { getDashboardCharts, getDashboardData } from "@/lib/data/dashboard";
import { requireSession } from "@/lib/data/session";
import { todayIn } from "@/lib/format";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Dashboard" };

function greeting(timeZone: string, now: Date): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone }).format(now),
  );
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default async function DashboardPage() {
  const { t, f } = await getI18n();
  const session = await requireSession();
  const timeZone = session.profile?.timezone || "Africa/Cairo";
  const now = new Date();
  const today = todayIn(timeZone, now);
  const [data, charts] = await Promise.all([getDashboardData(session, today), getDashboardCharts(session, today)]);
  const firstName = session.profile?.full_name?.trim().split(/\s+/)[0];

  const dateLabel = new Intl.DateTimeFormat(f.locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone,
  }).format(now);

  return (
    <>
      <PageHeader
        eyebrow={dateLabel}
        title={`${t(greeting(timeZone, now))}${firstName ? `${t(",")} ${firstName}` : ""}`}
        description={t("Where your Personal Brand and QATFA stand today.")}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label={t("Active projects")}
          value={data.activeProjects}
          hint={t("Content, production, campaigns")}
          icon={FolderKanban}
        />
        <StatCard
          label={t("Pending tasks")}
          value={data.pendingTasks}
          hint={data.overdueTasks > 0 ? t("{n} overdue", { n: data.overdueTasks }) : t("Nothing overdue")}
          icon={CircleDashed}
        />
        <StatCard label={t("Completed tasks")} value={data.completedTasks} hint={t("All time")} icon={CheckCircle2} />
        <StatCard
          label={t("Upcoming shoots")}
          value={data.upcomingFilming.length}
          hint={t("Next 30 days")}
          icon={Video}
        />
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <PipelineCard pipeline={data.pipeline} />
        </div>
        <QuickActions />
      </div>

      <ChartCards charts={charts} />

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <UpcomingCard
          title={t("Upcoming filming")}
          description={t("Shoots planned in the next 30 days")}
          items={data.upcomingFilming}
          today={data.today}
          icon={CalendarClock}
          emptyTitle={t("No shoots scheduled")}
          emptyText={t("Give a content item a filming date and it will show up here.")}
        />
        <UpcomingCard
          title={t("Upcoming publishing")}
          description={t("What goes live in the next 30 days")}
          items={data.upcomingPublishing}
          today={data.today}
          icon={Send}
          emptyTitle={t("Nothing scheduled to publish")}
          emptyText={t("Set a publishing date on any content item to plan your releases.")}
        />
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-5">
        <div className="space-y-3 xl:col-span-3">
          <WorkspaceSummaryCard summary={data.summaries.personal_brand} currency={data.currency} />
          <WorkspaceSummaryCard summary={data.summaries.qatfa} currency={data.currency} />
        </div>
        <div className="xl:col-span-2">
          <ActivityCard activity={data.activity} now={now} />
        </div>
      </div>
    </>
  );
}

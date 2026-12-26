import type { Metadata } from "next";
import { CalendarView, type CalView } from "@/components/calendar/calendar-view";
import { PageHeader } from "@/components/ui/page-header";
import { sharedContext } from "@/lib/data/context";
import { relationOptions } from "@/lib/data/relations";
import { listCalendar } from "@/lib/data/shared";
import { addDays } from "@/lib/format";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Calendar" };

const VIEWS: CalView[] = ["month", "week", "day"];

function range(view: CalView, date: string) {
  const dow = (d: string) => (new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7;
  if (view === "day") return { from: date, to: date };
  if (view === "week") {
    const from = addDays(date, -dow(date));
    return { from, to: addDays(from, 6) };
  }
  const first = `${date.slice(0, 7)}-01`;
  const last = addDays(`${addDays(`${date.slice(0, 7)}-28`, 4).slice(0, 7)}-01`, -1);
  return { from: addDays(first, -dow(first)), to: addDays(last, 6 - dow(last)) };
}

export default async function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  const { t } = await getI18n();
  const [ctx, params] = await Promise.all([sharedContext(), searchParams]);
  const view = VIEWS.find((v) => v === params.view) ?? "month";
  const raw = typeof params.date === "string" ? params.date : "";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw) && !Number.isNaN(Date.parse(raw)) ? raw : ctx.today;
  const { from, to } = range(view, date);
  const [cal, rel] = await Promise.all([listCalendar(ctx.kindOf, from, to), relationOptions(ctx.session, ["content", "production_orders"])]);

  return (
    <>
      <PageHeader title={t("Calendar")} description={t("Shoots, deadlines, publishing, production and meetings across both workspaces.")} />
      <CalendarView
        view={view}
        date={date}
        from={from}
        to={to}
        today={ctx.today}
        timeZone={ctx.timeZone}
        events={cal.events}
        derived={cal.derived}
        content={rel.content ?? []}
        orders={rel.production_orders ?? []}
      />
    </>
  );
}

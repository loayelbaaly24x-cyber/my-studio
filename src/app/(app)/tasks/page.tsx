import type { Metadata } from "next";
import { TasksManager } from "@/components/tasks/tasks-manager";
import { PageHeader } from "@/components/ui/page-header";
import { sharedContext } from "@/lib/data/context";
import { relationOptions } from "@/lib/data/relations";
import { listTasks } from "@/lib/data/shared";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Tasks" };

const VIEWS = ["all", "today", "upcoming", "overdue", "completed"] as const;

export default async function TasksPage({ searchParams }: PageProps<"/tasks">) {
  const { t } = await getI18n();
  const [ctx, params] = await Promise.all([sharedContext(), searchParams]);
  const [tasks, rel] = await Promise.all([listTasks(ctx.kindOf), relationOptions(ctx.session, ["content"])]);
  const view = VIEWS.find((v) => v === params.view) ?? "all";
  return (
    <>
      <PageHeader title={t("Tasks")} description={t("To-dos across Personal Brand and QATFA.")} />
      <TasksManager key={typeof params.open === "string" ? params.open : view} openId={typeof params.open === "string" ? params.open : undefined} tasks={tasks} content={rel.content ?? []} timeZone={ctx.timeZone} today={ctx.today} startNew={params.new === "1"} initialView={view} />
    </>
  );
}

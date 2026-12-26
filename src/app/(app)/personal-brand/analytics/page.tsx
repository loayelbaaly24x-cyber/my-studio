import type { Metadata } from "next";
import { AnalyticsManager } from "@/components/analytics/analytics-manager";
import { PageHeader } from "@/components/ui/page-header";
import { listAnalytics } from "@/lib/data/analytics";
import { workspaceContext } from "@/lib/data/context";
import { relationOptions } from "@/lib/data/relations";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  const { t } = await getI18n();
  const ctx = await workspaceContext("personal_brand");
  const [entries, relations] = await Promise.all([listAnalytics(ctx.ws.id), relationOptions(ctx.session, ["content"])]);
  return (
    <>
      <PageHeader eyebrow={t("Personal Brand")} title={t("Analytics")} description={t("Log how your content performs and see what's working.")} />
      <AnalyticsManager
        entries={entries}
        content={(relations.content ?? []).filter((c) => c.workspace === "personal_brand")}
        workspace="personal_brand"
        timeZone={ctx.timeZone}
        today={ctx.today}
      />
    </>
  );
}

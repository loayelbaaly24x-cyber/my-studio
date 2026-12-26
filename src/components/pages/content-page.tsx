import { ContentManager } from "@/components/content/content-manager";
import { PageHeader } from "@/components/ui/page-header";
import { listContent } from "@/lib/data/content";
import { workspaceContext } from "@/lib/data/context";
import type { WorkspaceKind } from "@/lib/types";
import { getI18n } from "@/lib/i18n/server";

export async function ContentPage({
  kind,
  searchParams,
}: {
  kind: WorkspaceKind;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { t } = await getI18n();
  const [ctx, params] = await Promise.all([workspaceContext(kind), searchParams]);
  const rows = await listContent(ctx.ws.id);
  const label = kind === "qatfa" ? "QATFA" : "Personal Brand";

  return (
    <>
      <PageHeader
        eyebrow={t(label)}
        title={t("Content")}
        description={
          t(kind === "qatfa"
            ? "Every QATFA post, reel and ad, from idea to published."
            : "Plan, write, film, edit and publish every piece.")
        }
      />
      <ContentManager
        rows={rows}
        workspace={kind}
        timeZone={ctx.timeZone}
        today={ctx.today}
        startNew={params.new === "1"}
        openId={typeof params.open === "string" ? params.open : undefined}
        key={typeof params.open === "string" ? params.open : "list"}
      />
    </>
  );
}

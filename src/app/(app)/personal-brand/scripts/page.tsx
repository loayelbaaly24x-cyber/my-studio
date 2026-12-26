import type { Metadata } from "next";
import { ScriptsStudio } from "@/components/content/scripts-studio";
import { PageHeader } from "@/components/ui/page-header";
import { listScripts } from "@/lib/data/content";
import { workspaceContext } from "@/lib/data/context";
import { relationOptions } from "@/lib/data/relations";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Scripts" };

export default async function ScriptsPage({ searchParams }: PageProps<"/personal-brand/scripts">) {
  const { t } = await getI18n();
  const [ctx, params] = await Promise.all([workspaceContext("personal_brand"), searchParams]);
  const [scripts, relations] = await Promise.all([
    listScripts(ctx.ws.id),
    relationOptions(ctx.session, ["content"]),
  ]);
  const content = (relations.content ?? []).filter((c) => c.workspace === "personal_brand");

  return (
    <>
      <PageHeader eyebrow={t("Personal Brand")} title={t("Scripts")} description={t("Write hooks, intros and CTAs in a calm editor that saves as you type.")} />
      <ScriptsStudio
        scripts={scripts}
        content={content}
        workspace="personal_brand"
        initialId={typeof params.id === "string" ? params.id : undefined}
        startNew={params.new === "1"}
      />
    </>
  );
}

import type { Metadata } from "next";
import { ProductionBoard } from "@/components/content/production-board";
import { PageHeader } from "@/components/ui/page-header";
import { listContent } from "@/lib/data/content";
import { workspaceContext } from "@/lib/data/context";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Production" };

export default async function ProductionPage() {
  const { t } = await getI18n();
  const ctx = await workspaceContext("personal_brand");
  const items = await listContent(ctx.ws.id);
  return (
    <>
      <PageHeader
        eyebrow={t("Personal Brand")}
        title={t("Production")}
        description={t("Shoot preparation, locations, equipment, shot lists, editing and final delivery.")}
      />
      <ProductionBoard items={items} timeZone={ctx.timeZone} today={ctx.today} />
    </>
  );
}

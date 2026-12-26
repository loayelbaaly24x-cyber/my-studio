import type { Metadata } from "next";
import { PortfolioManager } from "@/components/portfolio/portfolio-manager";
import { PageHeader } from "@/components/ui/page-header";
import { workspaceContext } from "@/lib/data/context";
import { listPortfolio } from "@/lib/data/portfolio";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Model Portfolio" };

export default async function PortfolioPage({ searchParams }: PageProps<"/personal-brand/portfolio">) {
  const { t } = await getI18n();
  const [ctx, params] = await Promise.all([workspaceContext("personal_brand"), searchParams]);
  const openId = typeof params.open === "string" ? params.open : undefined;
  const items = await listPortfolio(ctx.ws.id);
  return (
    <>
      <PageHeader
        eyebrow={t("Personal Brand")}
        title={t("Model Portfolio")}
        description={t("Fashion, lifestyle, commercial, UGC, product and personal shoots, with photos, videos and links.")}
      />
      <PortfolioManager key={openId ?? "list"} items={items} workspaceId={ctx.ws.id} timeZone={ctx.timeZone} startNew={params.new === "1"} openId={openId} />
    </>
  );
}

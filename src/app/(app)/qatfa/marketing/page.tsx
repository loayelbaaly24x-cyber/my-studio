import type { Metadata } from "next";
import { CampaignsManager } from "@/components/qatfa/campaigns-manager";
import { PageHeader } from "@/components/ui/page-header";
import { workspaceContext } from "@/lib/data/context";
import { listCampaigns, listLedger } from "@/lib/data/qatfa";
import { sumMoney } from "@/lib/money";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Marketing" };

export default async function QatfaMarketingPage({ searchParams }: PageProps<"/qatfa/marketing">) {
  const { t } = await getI18n();
  const [ctx, params] = await Promise.all([workspaceContext("qatfa"), searchParams]);
  const [campaigns, ledger] = await Promise.all([listCampaigns(ctx.ws.id), listLedger(ctx.ws.id)]);
  const spend: Record<string, number> = {};
  for (const c of campaigns) {
    spend[c.id] = sumMoney(ledger.expenses.filter((e) => e.campaign_id === c.id && e.currency === "EGP").map((e) => e.amount));
  }
  return (
    <>
      <PageHeader eyebrow={t("QATFA")} title={t("Marketing")} description={t("Campaigns, launches and ads, with budget against recorded spend.")} />
      <CampaignsManager key={typeof params.open === "string" ? params.open : "list"} openId={typeof params.open === "string" ? params.open : undefined} campaigns={campaigns} spend={spend} timeZone={ctx.timeZone} startNew={params.new === "1"} />
    </>
  );
}

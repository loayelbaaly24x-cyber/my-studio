import type { Metadata } from "next";
import { DealsManager } from "@/components/deals/deals-manager";
import { PageHeader } from "@/components/ui/page-header";
import { workspaceContext } from "@/lib/data/context";
import { listDeals } from "@/lib/data/deals";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Clients" };

export default async function ClientsPage({ searchParams }: PageProps<"/personal-brand/clients">) {
  const { t } = await getI18n();
  const [ctx, params] = await Promise.all([workspaceContext("personal_brand"), searchParams]);
  const deals = await listDeals(ctx.ws.id);
  const openId = typeof params.open === "string" ? params.open : undefined;
  return (
    <>
      <PageHeader
        eyebrow={t("Personal Brand")}
        title={t("Clients & collabs")}
        description={t("Paid work, gifts and collaborations: what was agreed, what was paid, what you owe and when to shoot.")}
      />
      <DealsManager key={openId ?? "list"} deals={deals} timeZone={ctx.timeZone} today={ctx.today} startNew={params.new === "1"} openId={openId} />
    </>
  );
}

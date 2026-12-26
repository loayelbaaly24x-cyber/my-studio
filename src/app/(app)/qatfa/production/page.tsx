import type { Metadata } from "next";
import { OrdersManager } from "@/components/qatfa/orders-manager";
import { PageHeader } from "@/components/ui/page-header";
import { workspaceContext } from "@/lib/data/context";
import { listProductionOrders } from "@/lib/data/qatfa";
import { relationOptions } from "@/lib/data/relations";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Production orders" };

export default async function QatfaProductionPage({ searchParams }: PageProps<"/qatfa/production">) {
  const { t } = await getI18n();
  const [ctx, params] = await Promise.all([workspaceContext("qatfa"), searchParams]);
  const [orders, rel] = await Promise.all([listProductionOrders(ctx.ws.id), relationOptions(ctx.session, ["products"])]);
  return (
    <>
      <PageHeader eyebrow={t("QATFA")} title={t("Production")} description={t("Manufacturing orders with suppliers, quantities, costs and delivery dates.")} />
      <OrdersManager orders={orders} products={rel.products ?? []} timeZone={ctx.timeZone} today={ctx.today} startNew={params.new === "1"} />
    </>
  );
}

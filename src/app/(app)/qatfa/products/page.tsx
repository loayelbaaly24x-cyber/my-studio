import type { Metadata } from "next";
import { ProductsManager } from "@/components/qatfa/products-manager";
import { PageHeader } from "@/components/ui/page-header";
import { workspaceContext } from "@/lib/data/context";
import { listProducts } from "@/lib/data/qatfa";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Products" };

export default async function ProductsPage({ searchParams }: PageProps<"/qatfa/products">) {
  const { t } = await getI18n();
  const [ctx, params] = await Promise.all([workspaceContext("qatfa"), searchParams]);
  const products = await listProducts(ctx.ws.id);
  return (
    <>
      <PageHeader eyebrow={t("QATFA")} title={t("Products")} description={t("Every piece in the collection with sizes, colors, cost, price and images.")} />
      <ProductsManager key={typeof params.open === "string" ? params.open : "list"} openId={typeof params.open === "string" ? params.open : undefined} products={products} workspaceId={ctx.ws.id} timeZone={ctx.timeZone} startNew={params.new === "1"} />
    </>
  );
}

import type { Metadata } from "next";
import { AssetsLibrary } from "@/components/assets/assets-library";
import { PageHeader } from "@/components/ui/page-header";
import { sharedContext } from "@/lib/data/context";
import { relationOptions } from "@/lib/data/relations";
import { listAssets } from "@/lib/data/shared";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Assets" };

export default async function AssetsPage({ searchParams }: PageProps<"/assets">) {
  const { t } = await getI18n();
  const [ctx, params] = await Promise.all([sharedContext(), searchParams]);
  const [assets, rel] = await Promise.all([listAssets(ctx.kindOf), relationOptions(ctx.session, ["content", "products"])]);
  return (
    <>
      <PageHeader title={t("Assets")} description={t("Footage, photos, documents and links for both workspaces, stored privately.")} />
      <AssetsLibrary
        key={typeof params.open === "string" ? params.open : "list"}
        openId={typeof params.open === "string" ? params.open : undefined}
        assets={assets}
        workspaceIds={{ personal_brand: ctx.session.workspaces.personal_brand?.id, qatfa: ctx.session.workspaces.qatfa?.id }}
        content={rel.content ?? []}
        products={rel.products ?? []}
        timeZone={ctx.timeZone}
        startLink={params.new === "link"}
      />
    </>
  );
}

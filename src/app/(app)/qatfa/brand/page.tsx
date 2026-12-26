import type { Metadata } from "next";
import { BrandIdentity } from "@/components/qatfa/brand-identity";
import { PageHeader } from "@/components/ui/page-header";
import { workspaceContext } from "@/lib/data/context";
import { brandIdentity } from "@/lib/data/qatfa";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Brand Identity" };

export default async function BrandIdentityPage() {
  const { t } = await getI18n();
  const ctx = await workspaceContext("qatfa");
  const { brand, logos, references } = await brandIdentity(ctx.ws.id);
  if (!brand) throw new Error("The brand identity record is missing for this workspace.");
  return (
    <>
      <PageHeader eyebrow={t("QATFA")} title={t("Brand Identity")} description={t("The single source of truth for how QATFA looks and speaks.")} />
      <BrandIdentity brand={brand} logos={logos} references={references} workspace="qatfa" workspaceId={ctx.ws.id} timeZone={ctx.timeZone} />
    </>
  );
}

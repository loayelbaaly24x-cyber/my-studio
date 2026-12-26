import type { Metadata } from "next";
import { FinanceManager } from "@/components/qatfa/finance-manager";
import { PageHeader } from "@/components/ui/page-header";
import { workspaceContext } from "@/lib/data/context";
import { listLedger } from "@/lib/data/qatfa";
import { relationOptions } from "@/lib/data/relations";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Finance" };

export default async function QatfaFinancePage({ searchParams }: PageProps<"/qatfa/finance">) {
  const { t } = await getI18n();
  const [ctx, params] = await Promise.all([workspaceContext("qatfa"), searchParams]);
  const [ledger, rel] = await Promise.all([listLedger(ctx.ws.id), relationOptions(ctx.session, ["products", "campaigns"])]);
  const startNew = params.new === "income" || params.new === "expense" ? params.new : params.new === "1" ? "income" : undefined;
  return (
    <>
      <PageHeader eyebrow={t("QATFA")} title={t("Finance")} description={t("Income, expenses and net profit. Every total is summed from your entries.")} />
      <FinanceManager
        income={ledger.income}
        expenses={ledger.expenses}
        products={rel.products ?? []}
        campaigns={rel.campaigns ?? []}
        timeZone={ctx.timeZone}
        today={ctx.today}
        startNew={startNew}
      />
    </>
  );
}

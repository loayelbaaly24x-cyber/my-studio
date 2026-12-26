import Link from "next/link";
import { Clapperboard, FilePlus2, ListPlus, Package, Receipt, Upload } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { getI18n } from "@/lib/i18n/server";

const ACTIONS = [
  { label: "New content", href: "/personal-brand/content?new=1", icon: Clapperboard },
  { label: "Write a script", href: "/personal-brand/scripts?new=1", icon: FilePlus2 },
  { label: "Add a task", href: "/tasks?new=1", icon: ListPlus },
  { label: "Add a product", href: "/qatfa/products?new=1", icon: Package },
  { label: "Log an expense", href: "/qatfa/finance?new=expense", icon: Receipt },
  { label: "Upload an asset", href: "/assets?new=1", icon: Upload },
];

export async function QuickActions() {
  const { t } = await getI18n();
  return (
    <Card>
      <CardHeader title={t("Quick actions")} />
      <div className="grid grid-cols-2 gap-2 p-3">
        {ACTIONS.map(({ label, href, icon: Icon }) => (
          <Link
            key={label}
            href={href}
            className="group flex items-center gap-2.5 rounded-lg border border-line-soft bg-raised/40 px-3 py-2.5 text-[12.5px] text-muted transition-colors hover:border-line hover:bg-raised hover:text-ink"
          >
            <Icon className="size-4 shrink-0 text-faint transition-colors group-hover:text-accent" strokeWidth={1.6} />
            <span className="truncate">{t(label)}</span>
          </Link>
        ))}
      </div>
    </Card>
  );
}

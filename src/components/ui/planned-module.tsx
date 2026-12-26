import type { LucideIcon } from "lucide-react";
import { Check } from "lucide-react";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";

/** Honest placeholder for a module that is scheduled for a later build phase. */
export function PlannedModule({
  eyebrow,
  title,
  description,
  phase,
  icon: Icon,
  features,
}: {
  eyebrow: string;
  title: string;
  description: string;
  phase: number;
  icon: LucideIcon;
  features: string[];
}) {
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} description={description} />
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-6 p-6 sm:flex-row sm:items-start sm:p-8">
          <div className="grid size-11 shrink-0 place-items-center rounded-xl border border-line bg-raised text-accent">
            <Icon className="size-5" strokeWidth={1.6} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[14px] font-medium text-ink">Being built in Phase {phase}</h2>
              <span className="rounded-md border border-accent/25 bg-accent/10 px-1.5 py-0.5 text-[10.5px] font-medium uppercase tracking-[0.1em] text-accent">
                Planned
              </span>
            </div>
            <p className="mt-1 max-w-xl text-[12.5px] text-muted">
              The database for this module is already in place and protected. The screens arrive in
              Phase {phase}. This is what it will cover:
            </p>
            <ul className="mt-5 grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
              {features.map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-[12.5px] text-muted">
                  <Check className="mt-[3px] size-3.5 shrink-0 text-faint" strokeWidth={2} />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Card>
    </>
  );
}

import type { LucideIcon } from "lucide-react";

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
}) {
  return (
    <div className="group rounded-xl border border-line bg-card px-4 py-4 shadow-[var(--shadow-card)] transition-colors duration-150 hover:border-line-strong">
      <div className="flex items-center justify-between">
        <p className="text-[12.5px] text-muted">{label}</p>
        <Icon className="size-4 text-faint transition-colors group-hover:text-accent" strokeWidth={1.6} />
      </div>
      <p className="tabular mt-3 text-[26px] font-semibold leading-none tracking-[-0.03em] text-ink">
        {value}
      </p>
      {hint ? <p className="mt-2 text-[12px] text-faint">{hint}</p> : null}
    </div>
  );
}

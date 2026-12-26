"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/feedback/toaster";
import { patchEntity } from "@/lib/actions/entities";
import type { Option } from "@/lib/entities/options";
import type { EntityKey } from "@/lib/entities/registry";
import { cn } from "@/lib/utils/cn";
import { usePrefs } from "@/components/prefs/prefs-provider";

/** Small select that saves a status immediately, with optimistic UI and rollback on error. */
export function InlineStatus({
  entity,
  id,
  value,
  options,
  label = "Status",
  field = "status",
  className,
}: {
  entity: EntityKey;
  id: string;
  value: string;
  options: Option[];
  label?: string;
  field?: string;
  className?: string;
}) {
  const { t } = usePrefs();
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [current, setCurrent] = useOptimistic(value);

  return (
    <select
      aria-label={t(label)}
      value={current}
      disabled={pending}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => {
        const next = e.target.value;
        start(async () => {
          setCurrent(next);
          const res = await patchEntity(entity, id, { [field]: next });
          if (!res.ok) toast(res.message, "error");
          router.refresh();
        });
      }}
      className={cn(
        "h-7 rounded-md border border-line bg-raised px-2 text-[12px] text-ink outline-none focus-visible:border-accent disabled:opacity-60",
        className,
      )}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {t(o.label)}
        </option>
      ))}
    </select>
  );
}

"use client";

import { useCallback, useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Camera, ExternalLink, Film, ListChecks, MapPin, Pencil } from "lucide-react";
import { EntityDrawer, type Row } from "@/components/forms/entity-drawer";
import { useToast } from "@/components/feedback/toaster";
import { Badge, toneOf } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Segmented } from "@/components/ui/toolbar";
import { patchEntity } from "@/lib/actions/entities";
import { CONTENT_STATUS_OPTIONS, DELIVERY_STATUSES, labelOf } from "@/lib/entities/options";

import type { Tables } from "@/lib/types";
import { cn } from "@/lib/utils/cn";
import { usePrefs } from "@/components/prefs/prefs-provider";

type Item = Tables<"content_items">;
type Step = { label: string; done: boolean };
type Stage = "prep" | "edit" | "delivery";

const STAGES: Record<Stage, Item["status"][]> = {
  prep: ["idea", "script", "pre_production", "filming"],
  edit: ["editing", "review"],
  delivery: ["approved", "published"],
};

function steps(item: Item): Step[] {
  return Array.isArray(item.prep_checklist)
    ? (item.prep_checklist as unknown[]).filter((s): s is Step => typeof s === "object" && s !== null && "label" in s)
    : [];
}

export function ProductionBoard({ items, timeZone, today }: { items: Item[]; timeZone: string; today: string }) {
  const { t, f } = usePrefs();
  const router = useRouter();
  const toast = useToast();
  // Open on the first stage that has work in it.
  const [stage, setStage] = useState<Stage>(() => {
    const inPrep = items.some((i) => STAGES.prep.includes(i.status) && (i.filming_date || i.status === "pre_production" || i.status === "filming"));
    if (inPrep) return "prep";
    if (items.some((i) => STAGES.edit.includes(i.status))) return "edit";
    return items.some((i) => STAGES.delivery.includes(i.status)) ? "delivery" : "prep";
  });
  const [editing, setEditing] = useState<Row | null>(null);
  const [, startTransition] = useTransition();
  const [optimistic, apply] = useOptimistic(items, (state, change: { id: string; patch: Partial<Item> }) =>
    state.map((r) => (r.id === change.id ? { ...r, ...change.patch } : r)),
  );

  const relevant = optimistic.filter((i) =>
    stage === "prep" ? STAGES.prep.includes(i.status) && (i.filming_date || i.status === "pre_production" || i.status === "filming") : STAGES[stage].includes(i.status),
  );
  const sorted = [...relevant].sort((a, b) =>
    (stage === "prep" ? a.filming_date ?? "9" : a.editing_deadline ?? a.publish_date ?? "9").localeCompare(
      stage === "prep" ? b.filming_date ?? "9" : b.editing_deadline ?? b.publish_date ?? "9",
    ),
  );

  const patch = (item: Item, change: Record<string, unknown>, msg: string) =>
    startTransition(async () => {
      apply({ id: item.id, patch: change as Partial<Item> });
      const res = await patchEntity("content", item.id, change);
      toast(res.ok ? msg : res.message, res.ok ? "success" : "error");
      router.refresh();
    });

  const close = useCallback(() => setEditing(null), []);
  const count = (s: Stage) =>
    optimistic.filter((i) => (s === "prep" ? STAGES.prep.includes(i.status) && (i.filming_date || i.status === "pre_production" || i.status === "filming") : STAGES[s].includes(i.status))).length;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Segmented
          label={t("Stage")}
          value={stage}
          onChange={setStage}
          items={[
            { value: "prep", label: "Shoot prep", count: count("prep") },
            { value: "edit", label: "In the edit", count: count("edit") },
            { value: "delivery", label: "Delivery", count: count("delivery") },
          ]}
        />
        <p className="text-[12px] text-faint">
          {t(stage === "prep"
            ? "Content with a filming date, or in pre-production and filming."
            : stage === "edit"
              ? "Content being edited or reviewed."
              : "Approved and published content, with final delivery.")}
        </p>
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-card/50">
          <EmptyState
            icon={stage === "prep" ? Camera : Film}
            title={t(stage === "prep" ? "No shoots planned" : stage === "edit" ? "Nothing in the edit" : "Nothing to deliver yet")}
            description={t("Production follows your content. Give an item a filming date or move it along the board in Content.")}
          />
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {sorted.map((item) => {
            const list = steps(item);
            const done = list.filter((s) => s.done).length;
            const shots = (item.shot_list ?? "").split(/\r?\n/).filter((l) => l.trim()).length;
            return (
              <article key={item.id} className="flex flex-col rounded-xl border border-line bg-card shadow-[var(--shadow-card)]">
                <header className="flex items-start gap-3 border-b border-line-soft px-4 py-3.5">
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-[14px] font-medium text-ink">{item.title}</h3>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted">
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="size-3 text-faint" />
                        {stage === "prep"
                          ? item.filming_date ? t("Filming {when}", { when: f.relativeDay(item.filming_date, today).toLowerCase() }) : t("No filming date")
                          : item.editing_deadline ? t("Edit due {when}", { when: f.relativeDay(item.editing_deadline, today).toLowerCase() }) : item.publish_date ? t("Publishing {when}", { when: f.relativeDay(item.publish_date, today).toLowerCase() }) : t("No deadline")}
                      </span>
                      {item.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="size-3 text-faint" /> {item.location}
                        </span>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditing(item)}
                    className="grid size-8 shrink-0 place-items-center rounded-lg text-faint hover:bg-raised hover:text-ink"
                    aria-label={t("Edit {name}", { name: item.title })}
                  >
                    <Pencil className="size-3.5" />
                  </button>
                </header>

                <div className="grid flex-1 gap-4 px-4 py-4 sm:grid-cols-2">
                  <div>
                    <p className="mb-2 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-faint">
                      <ListChecks className="size-3" /> {t("Preparation")} {list.length > 0 && <span className="tabular normal-case tracking-normal">{done}/{list.length}</span>}
                    </p>
                    {list.length === 0 ? (
                      <p className="text-[12px] text-faint">{t("No checklist yet. Add steps in Edit.")}</p>
                    ) : (
                      <ul className="space-y-1">
                        {list.map((s, i) => (
                          <li key={i}>
                            <label className="flex cursor-pointer items-start gap-2 text-[12.5px]">
                              <input
                                type="checkbox"
                                checked={s.done}
                                onChange={() =>
                                  patch(
                                    item,
                                    { prep_checklist: list.map((x, j) => (j === i ? { ...x, done: !x.done } : x)) },
                                    s.done ? "Step reopened." : "Step done.",
                                  )
                                }
                                className="mt-0.5 size-3.5 accent-[var(--color-accent)]"
                              />
                              <span className={cn(s.done ? "text-faint line-through" : "text-ink")}>{s.label}</span>
                            </label>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="space-y-3">
                    <div>
                      <p className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-faint">{t("Equipment")}</p>
                      {item.equipment.length ? (
                        <div className="flex flex-wrap gap-1">
                          {item.equipment.map((e) => (
                            <Badge key={e}>{e}</Badge>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[12px] text-faint">{t("None listed")}</p>
                      )}
                    </div>
                    <div>
                      <p className="mb-1 text-[11px] font-medium uppercase tracking-[0.12em] text-faint">{t("Shot list")}</p>
                      <p className="text-[12.5px] text-muted">{shots ? t(shots === 1 ? "{n} shot planned" : "{n} shots planned", { n: shots }) : t("Not written yet")}</p>
                    </div>
                  </div>
                </div>

                <footer className="flex flex-wrap items-center gap-2 border-t border-line-soft px-4 py-3">
                  <label className="flex items-center gap-1.5 text-[12px] text-faint">
                    {t("Stage")}
                    <select
                      value={item.status}
                      onChange={(e) => patch(item, { status: e.target.value }, t("Moved to {status}.", { status: t(labelOf(CONTENT_STATUS_OPTIONS, e.target.value)) }))}
                      className="h-7 rounded-md border border-line bg-canvas px-1.5 text-[12px] text-ink"
                    >
                      {CONTENT_STATUS_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {t(o.label)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex items-center gap-1.5 text-[12px] text-faint">
                    {t("Delivery")}
                    <select
                      value={item.delivery_status}
                      onChange={(e) => patch(item, { delivery_status: e.target.value }, "Delivery updated.")}
                      className="h-7 rounded-md border border-line bg-canvas px-1.5 text-[12px] text-ink"
                    >
                      {DELIVERY_STATUSES.map((o) => (
                        <option key={o.value} value={o.value}>
                          {t(o.label)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Badge tone={toneOf(item.delivery_status)} className="ms-auto hidden sm:inline-flex">
                    {t(labelOf(DELIVERY_STATUSES, item.delivery_status))}
                  </Badge>
                  {item.final_video_url && (
                    <a href={item.final_video_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[12px] text-accent hover:underline">
                      {t("Final video")} <ExternalLink className="size-3" />
                    </a>
                  )}
                </footer>
              </article>
            );
          })}
        </div>
      )}

      <EntityDrawer
        entity="content"
        open={editing !== null}
        onClose={close}
        record={editing}
        workspace="personal_brand"
        timeZone={timeZone}
      />
    </>
  );
}

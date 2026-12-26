"use client";

import { useState, type ReactNode } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import type { Field } from "@/lib/entities/registry";
import type { Option } from "@/lib/entities/options";
import { cn } from "@/lib/utils/cn";
import { usePrefs } from "@/components/prefs/prefs-provider";

export const inputClass =
  "h-9 w-full rounded-lg border border-line bg-canvas px-3 text-[13px] text-ink placeholder:text-faint transition-colors focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/15 disabled:opacity-60";
export const textareaClass =
  "w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[13px] leading-relaxed text-ink placeholder:text-faint transition-colors focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/15";

export interface RelationOption {
  value: string;
  label: string;
  workspace: string;
}

export function FieldShell({
  field,
  error,
  children,
}: {
  field: Pick<Field, "name" | "label" | "hint" | "required" | "wide">;
  error?: boolean;
  children: ReactNode;
}) {
  const { t } = usePrefs();
  return (
    <div className={cn("space-y-1.5", field.wide && "sm:col-span-2")}>
      <label htmlFor={`f-${field.name}`} className="flex items-center gap-1 text-[12px] font-medium text-muted">
        {t(field.label)}
        {field.required ? <span className="text-accent">*</span> : null}
      </label>
      {children}
      {field.hint ? <p className={cn("text-[11.5px]", error ? "text-rose" : "text-faint")}>{t(field.hint)}</p> : null}
    </div>
  );
}

type Initial = unknown;

function str(v: Initial): string {
  if (v === null || v === undefined) return "";
  if (Array.isArray(v)) return v.join(", ");
  return String(v);
}

export function FieldInput({
  field,
  initial,
  relations,
  workspace,
  toLocal,
  invalid,
}: {
  field: Field;
  initial: Initial;
  relations: Partial<Record<string, RelationOption[]>>;
  workspace: string;
  toLocal: (iso: string) => string;
  invalid: boolean;
}) {
  const { t } = usePrefs();
  const id = `f-${field.name}`;
  const common = {
    id,
    name: field.name,
    "aria-invalid": invalid || undefined,
    className: cn(inputClass, invalid && "border-rose/60"),
  };

  switch (field.kind) {
    case "text":
      return <input {...common} type="text" defaultValue={str(initial)} required={field.required} maxLength={field.max} placeholder={field.placeholder ? t(field.placeholder) : undefined} />;
    case "url":
      return <input {...common} type="url" inputMode="url" defaultValue={str(initial)} required={field.required} placeholder={field.placeholder ?? "https://"} />;
    case "suggest":
      return (
        <>
          <input {...common} type="text" list={`${id}-list`} defaultValue={str(initial)} required={field.required} maxLength={80} />
          <datalist id={`${id}-list`}>
            {field.suggestions.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </>
      );
    case "textarea":
      return (
        <textarea
          {...common}
          className={cn(textareaClass, invalid && "border-rose/60")}
          rows={field.rows ?? 3}
          defaultValue={str(initial)}
          placeholder={field.placeholder ? t(field.placeholder) : undefined}
        />
      );
    case "date":
      return <input {...common} type="date" defaultValue={str(initial).slice(0, 10)} required={field.required} />;
    case "datetime":
      return (
        <input
          {...common}
          type="datetime-local"
          defaultValue={typeof initial === "string" && initial ? toLocal(initial) : ""}
          required={field.required}
        />
      );
    case "integer":
      return <input {...common} type="number" inputMode="numeric" min={0} step={1} defaultValue={str(initial)} required={field.required} placeholder="0" />;
    case "decimal":
      return <input {...common} type="number" inputMode="decimal" min={0} step="0.01" defaultValue={str(initial)} placeholder="0.00" />;
    case "money":
      return (
        <div className="relative">
          <input {...common} className={cn(common.className, "pe-12 tabular")} type="text" inputMode="decimal" defaultValue={str(initial)} required={field.required} placeholder="0.00" pattern="[0-9,]+(\.[0-9]{1,2})?" />
          <span className="pointer-events-none absolute inset-y-0 end-3 grid place-items-center text-[11.5px] text-faint">{t("EGP")}</span>
        </div>
      );
    case "select":
      return (
        <select {...common} defaultValue={str(initial) || field.default || ""} required={field.required}>
          {!field.required && !field.default ? <option value="">—</option> : null}
          {field.options.map((o) => (
            <option key={o.value} value={o.value}>
              {t(o.label)}
            </option>
          ))}
        </select>
      );
    case "multiselect":
      return <ChipSelect name={field.name} options={field.options} initial={Array.isArray(initial) ? initial.map(String) : []} />;
    case "tags":
      return <input {...common} type="text" defaultValue={Array.isArray(initial) ? initial.join(", ") : str(initial)} placeholder={field.placeholder ? t(field.placeholder) : undefined} />;
    case "lines":
      return (
        <textarea
          {...common}
          className={cn(textareaClass, invalid && "border-rose/60")}
          rows={3}
          defaultValue={Array.isArray(initial) ? initial.join("\n") : str(initial)}
          placeholder={field.urls ? "https://…" : undefined}
        />
      );
    case "relation": {
      const options = (relations[field.source] ?? []).filter((o) => o.workspace === workspace);
      return (
        <select {...common} defaultValue={str(initial)} required={field.required} key={workspace}>
          <option value="">{options.length ? t("None") : t("Nothing to link yet")}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      );
    }
    case "checkbox":
      return (
        <label className="flex h-9 cursor-pointer items-center gap-2.5 text-[13px] text-muted">
          <input id={id} name={field.name} type="checkbox" defaultChecked={initial === true} className="size-4 accent-[var(--color-accent)]" />
          {t("Yes")}
        </label>
      );
    case "checklist":
      return <ChecklistEditor name={field.name} initial={asRows(initial)} />;
    case "pairs":
      return <PairsEditor field={field} initial={asRows(initial)} />;
  }
}

function asRows(v: Initial): Record<string, unknown>[] {
  return Array.isArray(v) ? (v.filter((x) => x && typeof x === "object") as Record<string, unknown>[]) : [];
}

function ChipSelect({ name, options, initial }: { name: string; options: Option[]; initial: string[] }) {
  const { t } = usePrefs();
  const [selected, setSelected] = useState<string[]>(initial);
  const toggle = (v: string) => setSelected((s) => (s.includes(v) ? s.filter((x) => x !== v) : [...s, v]));
  return (
    <div className="flex flex-wrap gap-1.5" role="group">
      {selected.map((v) => (
        <input key={v} type="hidden" name={name} value={v} />
      ))}
      {options.map((o) => {
        const on = selected.includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => toggle(o.value)}
            className={cn(
              "inline-flex h-7 items-center gap-1 rounded-md border px-2.5 text-[12px] transition-colors",
              on ? "border-accent/50 bg-accent/10 text-ink" : "border-line bg-canvas text-muted hover:text-ink",
            )}
          >
            {on && <Check className="size-3 text-accent" strokeWidth={2.2} />}
            {t(o.label)}
          </button>
        );
      })}
    </div>
  );
}

function ChecklistEditor({ name, initial }: { name: string; initial: Record<string, unknown>[] }) {
  const { t } = usePrefs();
  const [items, setItems] = useState(
    initial.map((r) => ({ label: String(r.label ?? ""), done: r.done === true })),
  );
  const [draft, setDraft] = useState("");
  const add = () => {
    const label = draft.trim();
    if (!label) return;
    setItems((i) => [...i, { label, done: false }]);
    setDraft("");
  };
  return (
    <div className="rounded-lg border border-line bg-canvas p-2">
      <input type="hidden" name={name} value={JSON.stringify(items)} />
      {items.length > 0 && (
        <ul className="mb-2 space-y-0.5">
          {items.map((item, i) => (
            <li key={i} className="group flex items-center gap-2 rounded-md px-1.5 py-1 hover:bg-raised">
              <input
                type="checkbox"
                checked={item.done}
                onChange={() => setItems((all) => all.map((x, j) => (j === i ? { ...x, done: !x.done } : x)))}
                className="size-3.5 accent-[var(--color-accent)]"
                aria-label={item.label}
              />
              <span className={cn("flex-1 text-[12.5px]", item.done ? "text-faint line-through" : "text-ink")}>{item.label}</span>
              <button
                type="button"
                onClick={() => setItems((all) => all.filter((_, j) => j !== i))}
                className="text-faint opacity-0 transition-opacity hover:text-rose group-hover:opacity-100 focus:opacity-100"
                aria-label={t("Remove {thing}", { thing: item.label })}
              >
                <Trash2 className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-1.5">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          placeholder={t("Add a step, e.g. Charge batteries")}
          className="h-8 flex-1 rounded-md bg-transparent px-2 text-[12.5px] text-ink placeholder:text-faint focus:outline-none"
          maxLength={200}
        />
        <button type="button" onClick={add} className="grid size-8 place-items-center rounded-md text-faint hover:bg-raised hover:text-ink" aria-label={t("Add step")}>
          <Plus className="size-4" />
        </button>
      </div>
    </div>
  );
}

function PairsEditor({ field, initial }: { field: Extract<Field, { kind: "pairs" }>; initial: Record<string, unknown>[] }) {
  const { t } = usePrefs();
  const [k1, k2] = field.keys;
  const [rows, setRows] = useState(
    initial.map((r) => ({ [k1]: String(r[k1] ?? ""), [k2]: String(r[k2] ?? "") }) as Record<string, string>),
  );
  const update = (i: number, key: string, value: string) =>
    setRows((all) => all.map((r, j) => (j === i ? { ...r, [key]: value } : r)));
  return (
    <div className="space-y-1.5">
      <input type="hidden" name={field.name} value={JSON.stringify(rows)} />
      {rows.map((row, i) => (
        <div key={i} className="flex items-center gap-1.5">
          {field.second === "color" && (
            <input
              type="color"
              value={/^#[0-9a-f]{6}$/i.test(row[k2] ?? "") ? row[k2] : "#c6a66b"}
              onChange={(e) => update(i, k2, e.target.value.toUpperCase())}
              className="h-9 w-10 shrink-0 cursor-pointer rounded-lg border border-line bg-canvas p-1"
              aria-label={t("Pick color")}
            />
          )}
          <input
            value={row[k1] ?? ""}
            onChange={(e) => update(i, k1, e.target.value)}
            placeholder={t(field.labels[0])}
            className={cn(inputClass, "flex-1")}
            maxLength={120}
          />
          <input
            value={row[k2] ?? ""}
            onChange={(e) => update(i, k2, e.target.value)}
            placeholder={field.second === "color" ? "#3B2A20" : field.second === "url" ? "https://" : t(field.labels[1])}
            className={cn(inputClass, field.second === "color" ? "w-28 font-mono" : "flex-1")}
          />
          <button
            type="button"
            onClick={() => setRows((all) => all.filter((_, j) => j !== i))}
            className="grid size-9 shrink-0 place-items-center rounded-lg text-faint hover:bg-raised hover:text-rose"
            aria-label={t("Remove row")}
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => setRows((all) => [...all, { [k1]: "", [k2]: field.second === "color" ? "#C6A66B" : "" }])}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[12.5px] text-muted hover:bg-raised hover:text-ink"
      >
        <Plus className="size-3.5" /> {t("Add {thing}", { thing: t(field.labels[0]).toLowerCase() })}
      </button>
    </div>
  );
}

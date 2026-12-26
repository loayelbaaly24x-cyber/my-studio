"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { Drawer } from "@/components/feedback/drawer";
import { useConfirm } from "@/components/feedback/confirm";
import { useToast } from "@/components/feedback/toaster";
import { Button } from "@/components/ui/button";
import { deleteEntity, saveEntity } from "@/lib/actions/entities";
import { idle, type ActionResult } from "@/lib/actions/result";
import { ENTITIES, type EntityDef, type EntityKey } from "@/lib/entities/registry";
import { WORKSPACE_OPTIONS } from "@/lib/entities/options";
import { utcToZonedLocal } from "@/lib/entities/time";
import type { WorkspaceKind } from "@/lib/types";
import { cn } from "@/lib/utils/cn";
import { FieldInput, FieldShell, type RelationOption } from "./fields";
import { usePrefs } from "@/components/prefs/prefs-provider";

export type Row = Record<string, unknown> & { id?: string };

export interface EntityDrawerProps {
  entity: EntityKey;
  open: boolean;
  onClose: () => void;
  record: Row | null;
  /** fixed workspace, or let the person choose (tasks, events, assets) */
  workspace: WorkspaceKind | "choose";
  defaultWorkspace?: WorkspaceKind;
  relations?: Partial<Record<string, RelationOption[]>>;
  timeZone: string;
  title?: string;
  onSaved?: (result: ActionResult) => void;
  allowDelete?: boolean;
}

export function EntityDrawer(props: EntityDrawerProps) {
  // Remount the form for every record so defaults reset cleanly.
  const formKey = `${props.entity}-${props.record?.id ?? "new"}-${props.open ? 1 : 0}`;
  return props.open ? <EntityDrawerInner key={formKey} {...props} /> : null;
}

function EntityDrawerInner({
  entity,
  open,
  onClose,
  record,
  workspace,
  defaultWorkspace,
  relations = {},
  timeZone,
  title,
  onSaved,
  allowDelete = true,
}: EntityDrawerProps) {
  const { t } = usePrefs();
  const def: EntityDef = ENTITIES[entity];
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const editing = Boolean(record?.id);
  const initialKind =
    workspace === "choose"
      ? ((record?.workspace_kind as WorkspaceKind | undefined) ?? (record?.workspace as WorkspaceKind | undefined) ?? defaultWorkspace ?? "personal_brand")
      : workspace;
  const [kind, setKind] = useState<WorkspaceKind>(initialKind);
  const [deleting, setDeleting] = useState(false);
  const [state, action, pending] = useActionState(saveEntity.bind(null, entity), idle);
  const handled = useRef<ActionResult>(idle);

  useEffect(() => {
    if (state === handled.current || state === idle) return;
    handled.current = state;
    if (state.ok) {
      toast(state.message);
      onSaved?.(state);
      onClose();
      router.refresh();
    } else if (state.field) {
      document.getElementById(`f-${state.field}`)?.focus();
    }
  }, [state, toast, onSaved, onClose, router]);

  async function remove() {
    if (!record?.id) return;
    const ok = await confirm({
      title: t("Delete this {thing}?", { thing: t(def.singular) }),
      message: t("This can't be undone. Linked items stay, but lose the link."),
    });
    if (!ok) return;
    setDeleting(true);
    const res = await deleteEntity(entity, record.id);
    setDeleting(false);
    toast(res.message, res.ok ? "success" : "error");
    if (res.ok) {
      onClose();
      router.refresh();
    }
  }

  const toLocal = (iso: string) => utcToZonedLocal(iso, timeZone);
  const formId = `form-${entity}`;
  const heading = title ?? (editing ? t("Edit {thing}", { thing: t(def.singular) }) : t("New {thing}", { thing: t(def.singular) }));

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={heading}
      width={def.sections.length > 2 ? "lg" : "md"}
      footer={
        <div className="flex items-center gap-2">
          {editing && allowDelete && !def.updateOnly ? (
            <Button type="button" variant="ghost" onClick={remove} disabled={deleting || pending} className="hover:text-rose">
              {deleting ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />} {t("Delete")}
            </Button>
          ) : null}
          <div className="ms-auto flex gap-2">
            <Button type="button" onClick={onClose}>
              {t("Cancel")}
            </Button>
            <Button type="submit" form={formId} variant="primary" disabled={pending}>
              {pending && <Loader2 className="size-3.5 animate-spin" />}
              {editing ? t("Save changes") : t("Create {thing}", { thing: t(def.singular) })}
            </Button>
          </div>
        </div>
      }
    >
      <form id={formId} action={action} noValidate className="space-y-6 px-5 py-5 sm:px-6">
        {record?.id ? <input type="hidden" name="id" value={String(record.id)} /> : null}
        <input type="hidden" name="workspace" value={kind} />

        {workspace === "choose" && (
          <div className="space-y-1.5">
            <p className="text-[12px] font-medium text-muted">{t("Workspace")}</p>
            <div className="inline-flex rounded-lg border border-line bg-canvas p-0.5" role="radiogroup" aria-label={t("Workspace")}>
              {WORKSPACE_OPTIONS.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={kind === o.value}
                  onClick={() => setKind(o.value)}
                  className={cn(
                    "h-8 rounded-md px-3 text-[12.5px] transition-colors",
                    kind === o.value ? "bg-raised text-ink" : "text-muted hover:text-ink",
                  )}
                >
                  {t(o.label)}
                </button>
              ))}
            </div>
          </div>
        )}

        {state.message && !state.ok ? (
          <p role="alert" className="rounded-lg border border-rose/30 bg-rose/10 px-3 py-2 text-[12.5px] text-rose">
            {state.message}
          </p>
        ) : null}

        {def.sections.map((section) => {
          const fields = section.fields.filter(
            (f) => !(f.kind === "relation" && f.source === "production_orders" && kind !== "qatfa"),
          );
          return (
            <fieldset key={section.title} className="space-y-3">
              {def.sections.length > 1 && (
                <legend className="mb-3 text-[10.5px] font-medium uppercase tracking-[0.14em] text-faint">
                  {t(section.title)}
                </legend>
              )}
              <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2">
                {fields.map((field) => (
                  <FieldShell key={field.name} field={field} error={state.field === field.name}>
                    <FieldInput
                      field={field}
                      initial={record?.[field.name] ?? null}
                      relations={relations}
                      workspace={kind}
                      toLocal={toLocal}
                      invalid={state.field === field.name}
                    />
                  </FieldShell>
                ))}
              </div>
            </fieldset>
          );
        })}
      </form>
    </Drawer>
  );
}

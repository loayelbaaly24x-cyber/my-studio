"use client";

import { useState } from "react";
import { Palette, Pencil } from "lucide-react";
import { EntityDrawer } from "@/components/forms/entity-drawer";
import { ButtonLink, Button } from "@/components/ui/button";
import { WORKSPACE_LABELS } from "@/lib/constants";
import type { Workspace } from "@/lib/types";
import { usePrefs } from "@/components/prefs/prefs-provider";

export function WorkspaceSettings({ workspaces, timeZone }: { workspaces: Workspace[]; timeZone: string }) {
  const { t } = usePrefs();
  const [editing, setEditing] = useState<Workspace | null>(null);
  return (
    <>
      <ul className="divide-y divide-line-soft">
        {workspaces.map((w) => (
          <li key={w.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
            <div className="min-w-0 flex-1">
              <p className="text-[13px] text-ink">
                {w.name} <span className="text-faint">· {WORKSPACE_LABELS[w.kind]}</span>
              </p>
              <p className="truncate text-[12px] text-faint">{w.description || "No description"}</p>
            </div>
            <span className="tabular rounded-md border border-line-soft bg-raised px-2 py-0.5 text-[11.5px] text-muted">{w.currency}</span>
            {w.kind === "qatfa" && (
              <ButtonLink href="/qatfa/brand" size="sm" variant="ghost">
                <Palette className="size-3.5" /> {t("Brand identity")}
              </ButtonLink>
            )}
            <Button size="sm" onClick={() => setEditing(w)}>
              <Pencil className="size-3.5" /> {t("Edit")}
            </Button>
          </li>
        ))}
      </ul>
      <EntityDrawer
        key={editing?.id ?? "none"}
        entity="workspace"
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        record={editing}
        workspace={editing?.kind ?? "personal_brand"}
        timeZone={timeZone}
        allowDelete={false}
        title={editing ? `Edit ${WORKSPACE_LABELS[editing.kind]} workspace` : undefined}
      />
    </>
  );
}

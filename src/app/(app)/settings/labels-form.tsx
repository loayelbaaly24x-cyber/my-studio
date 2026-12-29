"use client";

import { useActionState, useMemo } from "react";
import { Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePrefs } from "@/components/prefs/prefs-provider";
import { CUSTOM_LABEL_GROUPS, makeT } from "@/lib/i18n/core";
import { updateLabels, type LabelsFormState } from "./actions";

const initial: LabelsFormState = { status: "idle", message: null };

const inputClass =
  "h-9 w-full rounded-lg border border-line bg-canvas px-3 text-[13px] text-ink placeholder:text-faint transition-colors focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/15";

/** `current` holds only the names the owner changed (keyed by the built-in English label). */
export function LabelsForm({ current }: { current: Record<string, string> }) {
  const { t, lang } = usePrefs();
  const builtIn = useMemo(() => makeT(lang), [lang]); // default names, ignoring overrides
  const [state, action, pending] = useActionState(updateLabels, initial);

  return (
    <form action={action} className="space-y-5 p-5">
      <p className="text-[12.5px] leading-relaxed text-muted">
        {t("Write a new name for anything you want to rename. Leave a box empty to keep the original name.")}
      </p>
      {CUSTOM_LABEL_GROUPS.map((g) => (
        <fieldset key={g.title} className="space-y-2.5">
          <legend className="text-[11.5px] font-medium tracking-wide text-faint">{t(g.title)}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {g.keys.map((key) => (
              <label key={key} className="block space-y-1">
                <span className="block text-[12px] text-muted">{builtIn(key)}</span>
                <input
                  name={`label:${key}`}
                  defaultValue={current[key] ?? ""}
                  placeholder={builtIn(key)}
                  maxLength={40}
                  dir="auto"
                  className={inputClass}
                />
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <p className="text-[11.5px] leading-relaxed text-faint">
        {t("“Overview”, “Content” and “Production” are shared by both workspaces, so a new name shows in both.")}
      </p>
      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line-soft pt-4">
        <p aria-live="polite" className={state.status === "error" ? "text-[12.5px] text-rose" : "text-[12.5px] text-sage"}>
          {state.message}
        </p>
        <Button
          type="button"
          variant="ghost"
          onClick={(e) => {
            const form = e.currentTarget.form;
            form?.querySelectorAll<HTMLInputElement>("input[name^='label:']").forEach((i) => (i.value = ""));
          }}
        >
          <RotateCcw className="size-3.5" /> {t("Clear all")}
        </Button>
        <Button type="submit" variant="primary" disabled={pending}>
          {pending && <Loader2 className="size-3.5 animate-spin" />} {t("Save names")}
        </Button>
      </div>
    </form>
  );
}

"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { updateProfile, type ProfileFormState } from "./actions";
import { usePrefs } from "@/components/prefs/prefs-provider";

const initial: ProfileFormState = { status: "idle", message: null };

const inputClass =
  "h-9 w-full rounded-lg border border-line bg-canvas px-3 text-[13px] text-ink placeholder:text-faint transition-colors focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/15";

const TIMEZONES = ["Africa/Cairo", "Asia/Riyadh", "Asia/Dubai", "Europe/London", "UTC"];

export function ProfileForm({
  fullName,
  title,
  currency,
  timezone,
}: {
  fullName: string;
  title: string;
  currency: string;
  timezone: string;
}) {
  const { t } = usePrefs();
  const [state, action, pending] = useActionState(updateProfile, initial);

  return (
    <form action={action} className="space-y-5 p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("Full name")} htmlFor="full_name">
          <input id="full_name" name="full_name" defaultValue={fullName} maxLength={120} className={inputClass} />
        </Field>
        <Field label={t("Title")} htmlFor="display_title" hint={t("Shown under your name in the sidebar")}>
          <input
            id="display_title"
            name="display_title"
            defaultValue={title}
            maxLength={160}
            placeholder={t("Videographer \u00b7 Editor \u00b7 Model")}
            className={inputClass}
          />
        </Field>
        <Field label={t("Default currency")} htmlFor="default_currency">
          <select id="default_currency" name="default_currency" defaultValue={currency} className={inputClass}>
            {["EGP", "USD", "EUR", "SAR", "AED"].map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("Time zone")} htmlFor="timezone" hint={t("Used for \u201ctoday\u201d, due dates and the calendar")}>
          <select id="timezone" name="timezone" defaultValue={timezone} className={inputClass}>
            {(TIMEZONES.includes(timezone) ? TIMEZONES : [timezone, ...TIMEZONES]).map((tz) => (
              <option key={tz} value={tz}>
                {tz.replace("_", " ")}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="flex items-center justify-end gap-3 border-t border-line-soft pt-4">
        <p
          aria-live="polite"
          className={state.status === "error" ? "text-[12.5px] text-rose" : "text-[12.5px] text-sage"}
        >
          {state.message}
        </p>
        <Button type="submit" variant="primary" disabled={pending}>
          {pending && <Loader2 className="size-3.5 animate-spin" />} {t("Save changes")}
        </Button>
      </div>
    </form>
  );
}

function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-[12.5px] font-medium text-muted">
        {label}
      </label>
      {children}
      {hint ? <p className="text-[11.5px] text-faint">{hint}</p> : null}
    </div>
  );
}

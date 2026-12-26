"use client";

import { useActionState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { signIn, type SignInState } from "./actions";
import { usePrefs } from "@/components/prefs/prefs-provider";

const initial: SignInState = { error: null, email: "" };

export function LoginForm({ next }: { next?: string }) {
  const { t } = usePrefs();
  const [state, action, pending] = useActionState(signIn, initial);

  return (
    <form action={action} className="space-y-4" noValidate>
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <Field label={t("Email")} htmlFor="email">
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.email}
          placeholder="you@example.com"
          className={inputClass}
        />
      </Field>
      <Field label={t("Password")} htmlFor="password">
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
          className={inputClass}
        />
      </Field>

      <div aria-live="polite" className="min-h-5">
        {state.error ? <p className="text-[12.5px] text-rose">{state.error}</p> : null}
      </div>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-accent text-[13px] font-medium text-accent-ink transition-colors hover:bg-accent-strong disabled:opacity-60"
      >
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" /> {t("Signing in")}
          </>
        ) : (
          <>
            {t("Sign in")} <ArrowRight className="size-4 rtl:-scale-x-100" strokeWidth={1.8} />
          </>
        )}
      </button>
    </form>
  );
}

const inputClass =
  "h-10 w-full rounded-lg border border-line bg-canvas px-3 text-[13.5px] text-ink placeholder:text-faint transition-colors focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/15";

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-[12.5px] font-medium text-muted">
        {label}
      </label>
      {children}
    </div>
  );
}

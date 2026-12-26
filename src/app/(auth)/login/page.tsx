import type { Metadata } from "next";
import { Suspense } from "react";
import { PrefsProvider } from "@/components/prefs/prefs-provider";
import { PrefsToggles } from "@/components/prefs/prefs-toggles";
import { getI18n } from "@/lib/i18n/server";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="relative flex min-h-dvh items-center justify-center px-5 py-12">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(var(--color-line-soft) 1px, transparent 1px), linear-gradient(90deg, var(--color-line-soft) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(ellipse at center, black 20%, transparent 70%)",
        }}
        aria-hidden
      />
      <Suspense fallback={<div className="h-[420px] w-full max-w-[380px]" />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function LoginContent({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const [{ t, lang }, params] = await Promise.all([getI18n(), searchParams]);
  const next = typeof params.next === "string" ? params.next : undefined;
  return (
    <PrefsProvider lang={lang}>
      <div className="relative w-full max-w-[380px]">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="mb-5 grid size-11 place-items-center rounded-xl border border-line bg-card shadow-[var(--shadow-card)]">
            <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
              <path d="M5 18V6l7 7 7-7v12" fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <p className="text-[12px] font-semibold tracking-[0.28em] text-ink">MY STUDIO</p>
          <p className="mt-2 text-[13px] text-muted">{t("Personal Brand and QATFA in one place.")}</p>
        </div>

        <div className="rounded-xl border border-line bg-card p-6 shadow-[var(--shadow-pop)]">
          <h1 className="text-[15px] font-medium text-ink">{t("Sign in")}</h1>
          <p className="mb-5 mt-1 text-[12.5px] text-muted">{t("Use the account created for this studio.")}</p>
          <LoginForm next={next} />
        </div>

        <p className="mt-6 text-center text-[11.5px] text-faint">{t("Private workspace. Access is limited to the studio owner.")}</p>
        <PrefsToggles className="mx-auto mt-4 max-w-[220px]" />
      </div>
    </PrefsProvider>
  );
}

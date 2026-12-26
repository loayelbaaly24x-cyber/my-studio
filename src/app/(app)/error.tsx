"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePrefs } from "@/components/prefs/prefs-provider";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = usePrefs();
  return (
    <div className="mx-auto mt-16 max-w-md rounded-xl border border-line bg-card p-8 text-center">
      <div className="mx-auto mb-4 grid size-10 place-items-center rounded-lg border border-rose/30 bg-rose/10 text-rose">
        <AlertTriangle className="size-[18px]" strokeWidth={1.7} />
      </div>
      <h1 className="text-[15px] font-medium text-ink">{t("Something went wrong")}</h1>
      <p className="mt-1.5 text-[12.5px] text-muted">
        {error.message || t("This page could not be loaded.")}
      </p>
      {error.digest ? <p className="mt-1 font-mono text-[11px] text-faint">Ref {error.digest}</p> : null}
      <Button className="mt-5" onClick={reset}>
        <RotateCcw className="size-3.5" /> {t("Try again")}
      </Button>
    </div>
  );
}

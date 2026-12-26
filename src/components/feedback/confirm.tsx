"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePrefs } from "@/components/prefs/prefs-provider";

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
}

const ConfirmContext = createContext<(o: ConfirmOptions) => Promise<boolean>>(async () => false);

export function useConfirm() {
  return useContext(ConfirmContext);
}

/** Promise-based confirmation for destructive actions. */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const { t } = usePrefs();
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<(v: boolean) => void>(() => {});

  const confirm = useCallback((o: ConfirmOptions) => {
    setOpts(o);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const close = (v: boolean) => {
    resolver.current(v);
    setOpts(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {opts && (
        <div className="fixed inset-0 z-[90] grid place-items-center p-4" role="alertdialog" aria-modal="true" aria-label={opts.title}>
          <button type="button" aria-label={t("Cancel")} className="absolute inset-0 bg-black/60" onClick={() => close(false)} />
          <div
            className="relative w-full max-w-sm rounded-xl border border-line bg-card p-5 shadow-[var(--shadow-pop)]"
            onKeyDown={(e) => e.key === "Escape" && close(false)}
          >
            <div className="mb-3 grid size-9 place-items-center rounded-lg border border-rose/30 bg-rose/10 text-rose">
              <AlertTriangle className="size-4" strokeWidth={1.8} />
            </div>
            <h2 className="text-[14.5px] font-medium text-ink">{opts.title}</h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{opts.message}</p>
            <div className="mt-5 flex justify-end gap-2">
              <Button autoFocus onClick={() => close(false)}>
                {t("Cancel")}
              </Button>
              <Button className="border-rose/40 bg-rose/15 text-rose hover:border-rose/60 hover:bg-rose/25" onClick={() => close(true)}>
                {opts.confirmLabel ?? t("Delete")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

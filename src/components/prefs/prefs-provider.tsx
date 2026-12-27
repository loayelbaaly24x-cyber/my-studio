"use client";

import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LANG_COOKIE, THEME_COOKIE, makeFormat, makeT, type Format, type Lang, type T, type Theme, type WorkspaceNames } from "@/lib/i18n/core";

interface Prefs {
  lang: Lang;
  t: T;
  f: Format;
  setLang: (l: Lang) => void;
  theme: Theme;
  setTheme: (t: Theme) => void;
}

const Ctx = createContext<Prefs | null>(null);
const YEAR = 60 * 60 * 24 * 365;

function writeCookie(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=${YEAR}; samesite=lax`;
}

function subscribeTheme(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => obs.disconnect();
}
const readTheme = (): Theme => (document.documentElement.dataset.theme === "light" ? "light" : "dark");

export function PrefsProvider({ lang: initial, names, children }: { lang: Lang; names?: WorkspaceNames; children: ReactNode }) {
  const router = useRouter();
  const [lang, setLangState] = useState<Lang>(initial);
  const theme = useSyncExternalStore(subscribeTheme, readTheme, () => "dark" as Theme);

  const setLang = useCallback(
    (l: Lang) => {
      writeCookie(LANG_COOKIE, l);
      document.documentElement.lang = l;
      document.documentElement.dir = l === "ar" ? "rtl" : "ltr";
      setLangState(l);
      router.refresh(); // server-rendered text follows the cookie
    },
    [router],
  );

  const setTheme = useCallback((next: Theme) => {
    writeCookie(THEME_COOKIE, next);
    document.documentElement.dataset.theme = next;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", next === "light" ? "#f6f5f2" : "#101114");
  }, []);

  const value = useMemo(() => ({ lang, t: makeT(lang, names), f: makeFormat(lang), setLang, theme, setTheme }), [lang, names, setLang, theme, setTheme]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

const fallback: Prefs = { lang: "en", t: makeT("en"), f: makeFormat("en"), setLang: () => {}, theme: "dark", setTheme: () => {} };

export function usePrefs(): Prefs {
  return useContext(Ctx) ?? fallback;
}

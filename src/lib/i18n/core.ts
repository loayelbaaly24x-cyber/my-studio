import { AR } from "./ar";

export type Lang = "en" | "ar";
export type Theme = "dark" | "light";
export const LANG_COOKIE = "studio-lang";
export const THEME_COOKIE = "studio-theme";

export type Vars = Record<string, string | number>;
export type T = (text: string, vars?: Vars) => string;

function fill(text: string, vars?: Vars) {
  return vars ? text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : text;
}

/** English text is the key; Arabic falls back to English when a phrase is missing. */
/** Custom workspace names chosen in Settings, keyed by the default English label. */
export type WorkspaceNames = Partial<Record<"Personal Brand" | "QATFA", string>>;

/** Only names the owner actually changed override the built-in label (and its translation). */
export function workspaceNames(list: { kind: string; name: string }[] | null | undefined): WorkspaceNames {
  const out: WorkspaceNames = {};
  for (const w of list ?? []) {
    const name = w.name?.trim();
    if (!name) continue;
    if (w.kind === "personal_brand" && name !== "Personal Brand") out["Personal Brand"] = name;
    if (w.kind === "qatfa" && name !== "QATFA") out.QATFA = name;
  }
  return out;
}

export function makeT(lang: Lang, names: WorkspaceNames = {}): T {
  return (text, vars) => {
    const custom = names[text as keyof WorkspaceNames];
    if (custom) return custom;
    return fill(lang === "ar" ? (AR[text] ?? AR[text.charAt(0).toUpperCase() + text.slice(1)] ?? text) : text, vars);
  };
}

export function parseLang(v: string | undefined | null): Lang {
  return v === "ar" ? "ar" : "en";
}

const LOCALE: Record<Lang, string> = { en: "en-GB", ar: "ar-EG-u-nu-latn" };

/** Formatting helpers bound to a language. Digits stay Latin in both languages. */
export function makeFormat(lang: Lang) {
  const t = makeT(lang);
  const loc = LOCALE[lang];
  const day = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00Z`);

  const formatDay = (iso: string) =>
    new Intl.DateTimeFormat(loc, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(day(iso));

  const shortDate = (iso: string | null | undefined) =>
    iso ? new Intl.DateTimeFormat(loc, { day: "numeric", month: "short", timeZone: "UTC" }).format(day(iso)) : "—";

  const monthShort = (iso: string) => new Intl.DateTimeFormat(loc, { month: "short", timeZone: "UTC" }).format(day(iso));

  const dateWith = (iso: string, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(loc, { ...opts, timeZone: "UTC" }).format(day(iso));

  const relativeDay = (iso: string, today: string) => {
    const diff = Math.round((Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
    if (diff === 0) return t("Today");
    if (diff === 1) return t("Tomorrow");
    if (diff === -1) return t("Yesterday");
    if (diff > 1 && diff < 7) return t("In {n} days", { n: diff });
    if (diff < -1 && diff > -7) return t("{n} days ago", { n: -diff });
    return formatDay(iso);
  };

  const timeAgo = (timestamp: string, now: Date = new Date()) => {
    const seconds = Math.max(0, Math.round((now.getTime() - Date.parse(timestamp)) / 1000));
    if (seconds < 60) return t("Just now");
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return t("{n}m ago", { n: minutes });
    const hours = Math.round(minutes / 60);
    if (hours < 24) return t("{n}h ago", { n: hours });
    const days = Math.round(hours / 24);
    if (days < 7) return t("{n}d ago", { n: days });
    return new Intl.DateTimeFormat(loc, { day: "numeric", month: "short" }).format(new Date(timestamp));
  };

  const money = (amount: number, currency = "EGP") =>
    new Intl.NumberFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-EG", {
      style: "currency",
      currency,
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);

  const compact = (n: number) => new Intl.NumberFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en", { notation: "compact", maximumFractionDigits: 1 }).format(n);

  const number = (n: number) => n.toLocaleString(lang === "ar" ? "ar-EG-u-nu-latn" : "en");

  return { lang, locale: loc, formatDay, shortDate, monthShort, dateWith, relativeDay, timeAgo, money, compact, number };
}

export type Format = ReturnType<typeof makeFormat>;

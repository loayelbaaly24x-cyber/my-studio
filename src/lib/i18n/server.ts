import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { LANG_COOKIE, makeFormat, makeT, parseLang } from "./core";

/** Language for this request, from the preference cookie. */
export const getI18n = cache(async () => {
  const lang = parseLang((await cookies()).get(LANG_COOKIE)?.value);
  return { lang, t: makeT(lang), f: makeFormat(lang) };
});

import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { LANG_COOKIE, makeFormat, makeT, parseLang, workspaceNames, type WorkspaceNames } from "./core";

/** Workspace and section names the signed-in owner set in Settings ({} when signed out). */
export const getWorkspaceNames = cache(async (): Promise<WorkspaceNames> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return {};
  const [{ data: rows }, { data: profile }] = await Promise.all([
    supabase.from("workspaces").select("kind, name"),
    supabase.from("profiles").select("ui_labels").eq("id", data.claims.sub).maybeSingle(),
  ]);
  return workspaceNames(rows, profile?.ui_labels);
});

/** Language for this request, from the preference cookie. */
export const getI18n = cache(async () => {
  const [jar, names] = await Promise.all([cookies(), getWorkspaceNames()]);
  const lang = parseLang(jar.get(LANG_COOKIE)?.value);
  return { lang, names, t: makeT(lang, names), f: makeFormat(lang) };
});

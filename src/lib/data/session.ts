import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile, Workspace, WorkspaceKind } from "@/lib/types";

export interface StudioSession {
  userId: string;
  email: string;
  profile: Profile | null;
  workspaces: Record<WorkspaceKind, Workspace | undefined>;
}

/**
 * Verified session for Server Components and Actions. Redirects to /login
 * when there is no valid user, so pages never render for signed-out visitors
 * even if the proxy is bypassed.
 */
export const requireSession = cache(async (): Promise<StudioSession> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;
  if (error || !sub) redirect("/login");

  const [{ data: profile }, { data: workspaces }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", sub).maybeSingle(),
    supabase.from("workspaces").select("*").order("kind"),
  ]);

  const byKind: StudioSession["workspaces"] = { personal_brand: undefined, qatfa: undefined };
  for (const ws of workspaces ?? []) byKind[ws.kind] = ws;

  return {
    userId: sub,
    email: typeof data.claims.email === "string" ? data.claims.email : "",
    profile: profile ?? null,
    workspaces: byKind,
  };
});

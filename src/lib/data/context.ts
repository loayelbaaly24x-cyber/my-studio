import "server-only";
import { notFound } from "next/navigation";
import { todayIn } from "@/lib/format";
import type { Workspace, WorkspaceKind } from "@/lib/types";
import { requireSession, type StudioSession } from "./session";

export interface WorkspaceContext {
  session: StudioSession;
  ws: Workspace;
  kind: WorkspaceKind;
  timeZone: string;
  today: string;
}

export async function workspaceContext(kind: WorkspaceKind): Promise<WorkspaceContext> {
  const session = await requireSession();
  const ws = session.workspaces[kind];
  if (!ws) notFound();
  const timeZone = session.profile?.timezone || "Africa/Cairo";
  return { session, ws, kind, timeZone, today: todayIn(timeZone) };
}

export function kindOfWorkspace(session: StudioSession, workspaceId: string): WorkspaceKind {
  return session.workspaces.qatfa?.id === workspaceId ? "qatfa" : "personal_brand";
}

/** For pages that span both workspaces (calendar, tasks, assets). */
export async function sharedContext() {
  const session = await requireSession();
  const timeZone = session.profile?.timezone || "Africa/Cairo";
  return { session, timeZone, today: todayIn(timeZone), kindOf: (id: string) => kindOfWorkspace(session, id) };
}

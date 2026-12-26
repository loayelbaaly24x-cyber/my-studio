"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSession, type StudioSession } from "@/lib/data/session";
import { ENTITIES, allFields, type EntityDef, type EntityKey } from "@/lib/entities/registry";
import { FieldError, formReader, objectReader, parseFields } from "@/lib/entities/parse";
import { createClient } from "@/lib/supabase/server";
import type { WorkspaceKind } from "@/lib/types";
import { getI18n } from "@/lib/i18n/server";
import { friendlyDbError, type ActionResult } from "./result";

const uuid = z.uuid();
const kindSchema = z.enum(["personal_brand", "qatfa"]);

type Row = Record<string, unknown>;
type Db = Awaited<ReturnType<typeof createClient>>;

// The table name comes from the registry, so it's dynamic. This narrow helper
// is the only place the typed client is widened.
function table(db: Db, name: EntityDef["table"]) {
  return db.from(name) as unknown as {
    insert: (row: Row) => { select: (c: string) => { single: () => Promise<{ data: Row | null; error: PgLike | null }> } };
    update: (row: Row) => FilterChain;
    delete: () => FilterChain;
    select: (c: string) => FilterChain;
  };
}
interface PgLike {
  code?: string;
  message?: string;
}
interface FilterChain extends PromiseLike<{ data: Row[] | null; error: PgLike | null }> {
  eq: (col: string, val: string) => FilterChain;
  select: (c: string) => FilterChain;
  maybeSingle: () => Promise<{ data: Row | null; error: PgLike | null }>;
}

function getDef(key: string): EntityDef {
  if (!Object.hasOwn(ENTITIES, key)) throw new Error("Unknown record type.");
  return ENTITIES[key as EntityKey];
}

function resolveWorkspace(session: StudioSession, def: EntityDef, kindRaw: unknown) {
  const kind = kindSchema.safeParse(kindRaw);
  if (!kind.success || !def.workspaces.includes(kind.data)) return null;
  const ws = session.workspaces[kind.data];
  return ws ? { kind: kind.data as WorkspaceKind, ws } : null;
}

function timeZoneOf(session: StudioSession) {
  return session.profile?.timezone || "Africa/Cairo";
}

/** Derived values that are computed on the server, never trusted from the form. */
function finalize(key: EntityKey, values: Row, existing?: Row | null): Row {
  if (key === "analytics") {
    const n = (k: string) => Number(values[k] ?? existing?.[k] ?? 0);
    if ((values.engagement_rate === null || values.engagement_rate === undefined) && n("reach") > 0) {
      const rate = ((n("likes") + n("comments") + n("shares") + n("saves")) / n("reach")) * 100;
      values.engagement_rate = Math.min(1000, Math.round(rate * 100) / 100).toFixed(2);
    }
  }
  if (key === "link") values.kind = "link";
  return values;
}

function refresh() {
  revalidatePath("/", "layout");
}

export async function saveEntity(key: EntityKey, _prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const [session, { t }] = await Promise.all([requireSession(), getI18n()]);
  let def: EntityDef;
  try {
    def = getDef(key);
  } catch {
    return { ok: false, message: t("Unknown record type.") };
  }

  const idRaw = formData.get("id");
  const id = typeof idRaw === "string" && idRaw ? idRaw : null;
  if (id && !uuid.safeParse(id).success) return { ok: false, message: t("Invalid record.") };
  if (def.updateOnly && !id) return { ok: false, message: t("This record can only be edited.") };

  const target = resolveWorkspace(session, def, formData.get("workspace"));
  if (!target) return { ok: false, message: t("Choose a valid workspace.") };

  let values: Row;
  try {
    values = parseFields(allFields(def), formReader(formData), { timeZone: timeZoneOf(session) });
  } catch (e) {
    if (e instanceof FieldError) return { ok: false, message: `${t(e.label)}: ${t(e.detail, e.vars)}`, field: e.field };
    throw e;
  }
  values = finalize(key, values);

  const db = await createClient();

  if (def.noWorkspaceColumn) {
    // workspace settings: id must be the workspace itself
    if (id !== target.ws.id) return { ok: false, message: t("Invalid workspace.") };
    const { error } = await table(db, def.table).update(values).eq("id", id);
    if (error) return { ok: false, message: t(friendlyDbError(error)) };
    refresh();
    return { ok: true, message: t("Workspace saved."), id };
  }

  values.workspace_id = target.ws.id;

  if (id) {
    const { data, error } = await table(db, def.table).update(values).eq("id", id).select("id");
    if (error) return { ok: false, message: t(friendlyDbError(error)) };
    if (!data || data.length === 0) return { ok: false, message: t("This record no longer exists.") };
    refresh();
    return { ok: true, message: t("{thing} saved.", { thing: t(capitalize(def.singular)) }), id };
  }

  const { data, error } = await table(db, def.table).insert(values).select("id").single();
  if (error || !data) return { ok: false, message: t(friendlyDbError(error ?? {})) };
  refresh();
  return { ok: true, message: t("{thing} created.", { thing: t(capitalize(def.singular)) }), id: String(data.id) };
}

export async function deleteEntity(key: EntityKey, id: string): Promise<ActionResult> {
  const [, { t }] = await Promise.all([requireSession(), getI18n()]);
  let def: EntityDef;
  try {
    def = getDef(key);
  } catch {
    return { ok: false, message: t("Unknown record type.") };
  }
  if (def.updateOnly && def.table !== "assets") return { ok: false, message: t("This record can't be deleted.") };
  if (!uuid.safeParse(id).success) return { ok: false, message: t("Invalid record.") };

  const db = await createClient();

  if (def.table === "assets") {
    const { data: asset } = await db.from("assets").select("storage_path").eq("id", id).maybeSingle();
    if (asset?.storage_path) {
      const { error: storageError } = await db.storage.from("studio-assets").remove([asset.storage_path]);
      if (storageError) return { ok: false, message: t("Couldn't remove the file from storage. Try again.") };
    }
  }
  if (def.table === "portfolio_items") {
    const { data: media } = await db.from("assets").select("storage_path").eq("portfolio_item_id", id);
    const paths = (media ?? []).map((m) => m.storage_path).filter((p): p is string => Boolean(p));
    if (paths.length) await db.storage.from("studio-assets").remove(paths);
  }

  const { data, error } = await table(db, def.table).delete().eq("id", id).select("id");
  if (error) return { ok: false, message: t(friendlyDbError(error)) };
  if (!data || data.length === 0) return { ok: false, message: t("This record was already deleted.") };
  refresh();
  return { ok: true, message: t("{thing} deleted.", { thing: t(capitalize(def.singular)) }) };
}

/** Updates a few allowed fields in place (status changes, checklists, autosave). */
export async function patchEntity(key: EntityKey, id: string, patch: Record<string, unknown>): Promise<ActionResult> {
  const [session, { t }] = await Promise.all([requireSession(), getI18n()]);
  let def: EntityDef;
  try {
    def = getDef(key);
  } catch {
    return { ok: false, message: t("Unknown record type.") };
  }
  if (!uuid.safeParse(id).success) return { ok: false, message: t("Invalid record.") };
  const allowed = new Set(def.patchable ?? []);
  const keys = Object.keys(patch);
  if (keys.length === 0 || keys.some((k) => !allowed.has(k))) return { ok: false, message: t("That change isn't allowed.") };

  let values: Row;
  try {
    values = parseFields(
      allFields(def).filter((f) => allowed.has(f.name)),
      objectReader(patch),
      { timeZone: timeZoneOf(session), partial: true },
    );
  } catch (e) {
    if (e instanceof FieldError) return { ok: false, message: `${t(e.label)}: ${t(e.detail, e.vars)}`, field: e.field };
    throw e;
  }
  if (def.table === "scripts" && "title" in values && !values.title) return { ok: false, message: t("A script needs a title.") };

  const db = await createClient();
  const { data, error } = await table(db, def.table).update(values).eq("id", id).select("id");
  if (error) return { ok: false, message: t(friendlyDbError(error)) };
  if (!data || data.length === 0) return { ok: false, message: t("This record no longer exists.") };
  refresh();
  return { ok: true, message: t("Saved.") };
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

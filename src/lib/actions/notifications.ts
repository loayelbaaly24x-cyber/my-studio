"use server";

import { z } from "zod";
import { requireSession } from "@/lib/data/session";
import { createClient } from "@/lib/supabase/server";
import { pushConfigured, sendPush } from "@/lib/push";
import { getI18n } from "@/lib/i18n/server";
import { friendlyDbError, type ActionResult } from "./result";

export interface NotificationItem {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  url: string | null;
  read_at: string | null;
  created_at: string;
}

export async function listNotifications(): Promise<{ items: NotificationItem[]; unread: number }> {
  await requireSession();
  const db = await createClient();
  const { data: unread } = await db.rpc("refresh_my_notifications");
  const { data } = await db
    .from("notifications")
    .select("id, kind, title, body, url, read_at, created_at")
    .order("created_at", { ascending: false })
    .limit(40);
  return { items: data ?? [], unread: unread ?? 0 };
}

export async function markAllNotificationsRead(): Promise<ActionResult> {
  const { userId } = await requireSession();
  const db = await createClient();
  const { error } = await db.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", userId).is("read_at", null);
  if (error) return { ok: false, message: friendlyDbError(error) };
  return { ok: true, message: "" };
}

export async function clearNotifications(): Promise<ActionResult> {
  const { userId } = await requireSession();
  const db = await createClient();
  const { error } = await db.from("notifications").delete().eq("user_id", userId).not("read_at", "is", null);
  if (error) return { ok: false, message: friendlyDbError(error) };
  return { ok: true, message: "" };
}

const Subscription = z.object({
  endpoint: z.url().startsWith("https://").max(1000),
  keys: z.object({ p256dh: z.string().min(20).max(200), auth: z.string().min(8).max(100) }),
  userAgent: z.string().max(300).optional(),
});

export async function savePushSubscription(input: unknown): Promise<ActionResult> {
  const { t } = await getI18n();
  const { userId } = await requireSession();
  const parsed = Subscription.safeParse(input);
  if (!parsed.success) return { ok: false, message: t("This device sent an invalid subscription. Try again.") };
  const db = await createClient();
  const { endpoint, keys, userAgent } = parsed.data;
  const { error } = await db
    .from("push_subscriptions")
    .upsert({ user_id: userId, endpoint, p256dh: keys.p256dh, auth: keys.auth, user_agent: userAgent ?? null }, { onConflict: "endpoint" });
  if (error) return { ok: false, message: t(friendlyDbError(error)) };
  return { ok: true, message: t("Notifications are on for this device.") };
}

export async function removePushSubscription(endpoint: string): Promise<ActionResult> {
  const { t } = await getI18n();
  await requireSession();
  const ep = z.string().max(1000).safeParse(endpoint);
  if (!ep.success) return { ok: false, message: t("One of the values has the wrong format.") };
  const db = await createClient();
  const { error } = await db.from("push_subscriptions").delete().eq("endpoint", ep.data);
  if (error) return { ok: false, message: t(friendlyDbError(error)) };
  return { ok: true, message: t("Notifications are off for this device.") };
}

/** Sends a test push to every device of the signed-in owner. */
export async function sendTestPush(): Promise<ActionResult> {
  const { t } = await getI18n();
  await requireSession();
  if (!pushConfigured()) return { ok: false, message: t("Push keys are missing on the server (Vercel environment variables).") };
  const db = await createClient();
  const { data: subs, error } = await db.from("push_subscriptions").select("endpoint, p256dh, auth");
  if (error) return { ok: false, message: t(friendlyDbError(error)) };
  if (!subs?.length) return { ok: false, message: t("Turn on notifications on this device first.") };
  let sent = 0;
  for (const s of subs) {
    const r = await sendPush(
      { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
      { title: "MY STUDIO", body: t("Test notification: it works ✅"), url: "/settings", tag: "test" },
    );
    if (r.ok) sent++;
    else if (r.gone) await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
  }
  return sent > 0
    ? { ok: true, message: t(sent === 1 ? "Sent to {n} device." : "Sent to {n} devices.", { n: sent }) }
    : { ok: false, message: t("Couldn't deliver the test. Turn notifications off and on again on this device.") };
}

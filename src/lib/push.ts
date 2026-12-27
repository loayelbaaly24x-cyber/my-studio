import "server-only";
import webpush from "web-push";

export interface PushTarget {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export interface PushMessage {
  title: string;
  body: string;
  url: string;
  tag?: string;
}

/** True when the VAPID keys are set in the environment. */
export function pushConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

let ready = false;
function setup() {
  if (ready) return;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) throw new Error("Push is not configured: set NEXT_PUBLIC_VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY.");
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:studio@example.com", pub, priv);
  ready = true;
}

/** Sends one push. `gone` means the phone/browser unsubscribed and the endpoint should be deleted. */
export async function sendPush(target: PushTarget, msg: PushMessage): Promise<{ ok: boolean; gone: boolean; status?: number }> {
  setup();
  try {
    const res = await webpush.sendNotification(target, JSON.stringify(msg), { TTL: 60 * 60 * 12, urgency: "high" });
    return { ok: true, gone: false, status: res.statusCode };
  } catch (err) {
    const status = (err as { statusCode?: number }).statusCode;
    return { ok: false, gone: status === 404 || status === 410, status };
  }
}

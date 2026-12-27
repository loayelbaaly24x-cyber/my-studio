import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import { sendPush } from "@/lib/push";
import { supabasePublishableKey, supabaseUrl } from "@/lib/env";

// Called by the database (pg_net) for each new reminder. Never called by browsers.
const Body = z.object({
  subscription: z.object({
    endpoint: z.url().startsWith("https://").max(1000),
    keys: z.object({ p256dh: z.string().min(20).max(200), auth: z.string().min(8).max(100) }),
  }),
  notification: z.object({
    title: z.string().min(1).max(200),
    body: z.string().max(500),
    url: z.string().startsWith("/").max(300),
    tag: z.string().max(120).optional(),
  }),
});

function authorized(header: string | null, secret: string | undefined): boolean {
  if (!secret || !header?.startsWith("Bearer ")) return false;
  const a = Buffer.from(header.slice(7));
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  const secret = process.env.PUSH_SECRET;
  if (!authorized(request.headers.get("authorization"), secret)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "bad request" }, { status: 400 });

  const { subscription, notification } = parsed.data;
  const result = await sendPush(subscription, notification);

  if (result.gone) {
    const db = createClient(supabaseUrl, supabasePublishableKey, { auth: { persistSession: false } });
    await db.rpc("drop_push_subscription", { p_endpoint: subscription.endpoint, p_secret: secret! });
  }
  return NextResponse.json({ ok: result.ok, gone: result.gone, status: result.status }, { status: result.ok || result.gone ? 200 : 502 });
}

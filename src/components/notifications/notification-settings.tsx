"use client";

import { useEffect, useState, useTransition } from "react";
import { BellOff, BellRing, Send, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/feedback/toaster";
import { usePrefs } from "@/components/prefs/prefs-provider";
import { removePushSubscription, savePushSubscription, sendTestPush } from "@/lib/actions/notifications";

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

type State = "loading" | "unsupported" | "ios-install" | "denied" | "off" | "on";

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function isIos() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}
function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
}

export function NotificationSettings() {
  const { t } = usePrefs();
  const toast = useToast();
  const [state, setState] = useState<State>("loading");
  const [pending, start] = useTransition();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      let next: State;
      if (!supported) next = isIos() && !isStandalone() ? "ios-install" : "unsupported";
      else if (Notification.permission === "denied") next = "denied";
      else {
        const reg = await navigator.serviceWorker.register("/sw.js");
        const sub = await reg.pushManager.getSubscription();
        next = sub && Notification.permission === "granted" ? "on" : "off";
      }
      if (!cancelled) setState(next);
    })().catch(() => !cancelled && setState("unsupported"));
    return () => {
      cancelled = true;
    };
  }, []);

  const enable = () =>
    start(async () => {
      try {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          setState(permission === "denied" ? "denied" : "off");
          return;
        }
        const reg = await navigator.serviceWorker.register("/sw.js");
        await navigator.serviceWorker.ready;
        const sub =
          (await reg.pushManager.getSubscription()) ??
          (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(VAPID) }));
        const json = sub.toJSON();
        const res = await savePushSubscription({
          endpoint: json.endpoint,
          keys: json.keys,
          userAgent: navigator.userAgent.slice(0, 300),
        });
        toast(res.message, res.ok ? "success" : "error");
        if (res.ok) setState("on");
      } catch {
        toast(t("This browser couldn't turn on notifications. Try Chrome on Android or the Home Screen app on iPhone."), "error");
      }
    });

  const disable = () =>
    start(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        const res = await removePushSubscription(sub.endpoint);
        await sub.unsubscribe();
        toast(res.message, res.ok ? "success" : "error");
      }
      setState("off");
    });

  const test = () =>
    start(async () => {
      const res = await sendTestPush();
      toast(res.message, res.ok ? "success" : "error");
    });

  return (
    <div className="space-y-4 p-5">
      <ul className="grid gap-1.5 text-[12.5px] text-muted sm:grid-cols-2">
        <li>• {t("Morning summary of your day (8 AM)")}</li>
        <li>• {t("Shoots and client shoots tomorrow")}</li>
        <li>• {t("Client deliveries due tomorrow or late")}</li>
        <li>• {t("Editing deadlines and publishing days")}</li>
        <li>• {t("Tasks due tomorrow or overdue")}</li>
        <li>• {t("Calendar events an hour before")}</li>
        <li>• {t("QATFA production deliveries and launches")}</li>
      </ul>

      {!VAPID ? (
        <p className="rounded-lg border border-amber/25 bg-amber/10 px-3 py-2 text-[12.5px] text-amber">
          {t("Phone notifications aren't set up on the server yet. The bell inside the studio still works.")}
        </p>
      ) : state === "ios-install" ? (
        <p className="rounded-lg border border-line bg-raised px-3 py-2 text-[12.5px] text-muted">
          <Smartphone className="me-1 inline size-3.5" />
          {t("On iPhone: open the studio in Safari, tap Share → Add to Home Screen, then open it from the new icon and come back here.")}
        </p>
      ) : state === "unsupported" ? (
        <p className="rounded-lg border border-line bg-raised px-3 py-2 text-[12.5px] text-muted">
          {t("This browser doesn't support notifications. Use Chrome on Android or the Home Screen app on iPhone.")}
        </p>
      ) : state === "denied" ? (
        <p className="rounded-lg border border-rose/25 bg-rose/10 px-3 py-2 text-[12.5px] text-rose">
          {t("Notifications are blocked for this site. Allow them from the browser's site settings, then reload.")}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        {state === "on" ? (
          <>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-sage/15 px-2.5 py-1 text-[12px] text-sage">
              <BellRing className="size-3.5" /> {t("On for this device")}
            </span>
            <Button size="sm" onClick={test} disabled={pending}>
              <Send className="size-3.5" /> {t("Send a test")}
            </Button>
            <Button size="sm" variant="ghost" onClick={disable} disabled={pending}>
              <BellOff className="size-3.5" /> {t("Turn off")}
            </Button>
          </>
        ) : (
          <Button variant="primary" onClick={enable} disabled={pending || !VAPID || state !== "off"}>
            <BellRing className="size-3.5" /> {t("Turn on notifications on this device")}
          </Button>
        )}
      </div>
      <p className="text-[11.5px] leading-relaxed text-faint">
        {t("Turn it on once on every phone or computer you want alerts on.")}
      </p>
    </div>
  );
}

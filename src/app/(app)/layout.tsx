import { Suspense } from "react";
import { AppShell } from "@/components/shell/app-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSession } from "@/lib/data/session";
import { getI18n } from "@/lib/i18n/server";
import { PrefsProvider } from "@/components/prefs/prefs-provider";
import { initials } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}

async function Shell({ children }: { children: React.ReactNode }) {
  const [session, { lang, names }] = await Promise.all([requireSession(), getI18n()]);
  const db = await createClient();
  const { data: unread } = await db.rpc("refresh_my_notifications");
  const name = session.profile?.full_name?.trim() || session.email.split("@")[0] || "Studio owner";

  return (
    <PrefsProvider lang={lang} names={names}>
    <AppShell
      unread={unread ?? 0}
      user={{
        name,
        email: session.email,
        initials: initials(name),
        title: session.profile?.display_title ?? null,
      }}
    >
      {children}
    </AppShell>
    </PrefsProvider>
  );
}

function ShellFallback() {
  return (
    <div className="min-h-dvh">
      <aside className="fixed inset-y-0 start-0 hidden w-[var(--sidebar-w)] border-e border-line-soft bg-sidebar lg:block" />
      <div className="lg:ps-[var(--sidebar-w)]">
        <div className="mx-auto max-w-[1320px] space-y-4 px-4 pt-10 sm:px-6 lg:px-10">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-72" />
        </div>
      </div>
    </div>
  );
}

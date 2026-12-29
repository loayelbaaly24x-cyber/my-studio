import type { Metadata } from "next";
import { LogOut } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { requireSession } from "@/lib/data/session";
import { WorkspaceSettings } from "@/components/settings/workspace-settings";
import { NotificationSettings } from "@/components/notifications/notification-settings";
import { ProfileForm } from "./profile-form";
import { LabelsForm } from "./labels-form";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { t, names } = await getI18n();
  const session = await requireSession();
  const p = session.profile;
  const workspaces = [session.workspaces.personal_brand, session.workspaces.qatfa].filter(
    (w): w is NonNullable<typeof w> => Boolean(w),
  );

  return (
    <>
      <PageHeader
        eyebrow={t("Settings")}
        title={t("Studio settings")}
        description={t("Your profile, workspaces and account.")}
      />
      <div className="grid gap-3 xl:grid-cols-3">
        <div className="space-y-3 xl:col-span-2">
          <Card>
            <CardHeader title={t("Profile")} description={t("How you appear across MY STUDIO")} />
            <ProfileForm
              fullName={p?.full_name ?? ""}
              title={p?.display_title ?? ""}
              currency={p?.default_currency ?? "EGP"}
              timezone={p?.timezone ?? "Africa/Cairo"}
            />
          </Card>
          <Card>
            <CardHeader
              title={t("Workspaces")}
              description={t("Two separate workspaces. Their data never mixes. A new name shows everywhere: sidebar, pages and dashboard.")}
            />
            <WorkspaceSettings workspaces={workspaces} timeZone={p?.timezone ?? "Africa/Cairo"} />
          </Card>
          <Card id="names" className="scroll-mt-20">
            <CardHeader
              title={t("Names")}
              description={t("Rename the studio, the two workspaces and any section in the sidebar.")}
            />
            <LabelsForm current={names} />
          </Card>
          <Card id="notifications" className="scroll-mt-20">
            <CardHeader
              title={t("Notifications")}
              description={t("Reminders on your phone, plus the bell inside the studio.")}
            />
            <NotificationSettings />
          </Card>
        </div>
        <Card className="self-start">
          <CardHeader title={t("Account")} />
          <div className="space-y-4 p-5">
            <div>
              <p className="text-[11.5px] text-faint">{t("Signed in as")}</p>
              <p className="mt-0.5 truncate text-[13px] text-ink">{session.email}</p>
            </div>
            <p className="text-[12px] leading-relaxed text-muted">
              {t("Password and email changes are handled in your Supabase project's Authentication settings for now.")}
            </p>
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-line bg-raised text-[13px] text-muted transition-colors hover:border-rose/40 hover:text-rose"
              >
                <LogOut className="size-3.5" strokeWidth={1.7} /> {t("Sign out")}
              </button>
            </form>
          </div>
        </Card>
      </div>
    </>
  );
}

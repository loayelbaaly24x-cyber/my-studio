"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSession } from "@/lib/data/session";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import { CUSTOM_LABEL_KEYS } from "@/lib/i18n/core";

export interface ProfileFormState {
  status: "idle" | "saved" | "error";
  message: string | null;
}

const CURRENCIES = ["EGP", "USD", "EUR", "SAR", "AED"] as const;

const schema = z.object({
  full_name: z.string().trim().max(120, "Name is too long.").transform((v) => v || null),
  display_title: z.string().trim().max(160, "Title is too long.").transform((v) => v || null),
  default_currency: z.enum(CURRENCIES, { message: "Choose a supported currency." }),
  timezone: z
    .string()
    .trim()
    .refine((tz) => {
      try {
        new Intl.DateTimeFormat("en", { timeZone: tz });
        return true;
      } catch {
        return false;
      }
    }, "Unknown time zone."),
});

export async function updateProfile(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const session = await requireSession();
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Check the form." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update(parsed.data).eq("id", session.userId);
  if (error) return { status: "error", message: "Couldn't save your profile. Try again." };

  revalidatePath("/", "layout");
  return { status: "saved", message: "Profile saved." };
}

export interface LabelsFormState {
  status: "idle" | "saved" | "error";
  message: string | null;
}

/** Saves custom names for the studio, the two workspaces and the sidebar sections. */
export async function updateLabels(_prev: LabelsFormState, formData: FormData): Promise<LabelsFormState> {
  const session = await requireSession();
  const { t } = await getI18n();
  const labels: Record<string, string> = {};
  let pb = "Personal Brand";
  let qatfa = "QATFA";
  for (const key of CUSTOM_LABEL_KEYS) {
    const raw = formData.get(`label:${key}`);
    if (typeof raw !== "string") continue;
    const value = raw.trim();
    if (value.length > 40) return { status: "error", message: t("Names can be up to 40 characters.") };
    if (!value) continue;
    if (key === "Personal Brand") pb = value;
    else if (key === "QATFA") qatfa = value;
    else labels[key] = value;
  }

  const supabase = await createClient();
  const [p, w1, w2] = await Promise.all([
    supabase.from("profiles").update({ ui_labels: labels }).eq("id", session.userId),
    session.workspaces.personal_brand
      ? supabase.from("workspaces").update({ name: pb }).eq("id", session.workspaces.personal_brand.id)
      : Promise.resolve({ error: null }),
    session.workspaces.qatfa
      ? supabase.from("workspaces").update({ name: qatfa }).eq("id", session.workspaces.qatfa.id)
      : Promise.resolve({ error: null }),
  ]);
  if (p.error || w1.error || w2.error) return { status: "error", message: t("Couldn't save the names. Try again.") };

  revalidatePath("/", "layout");
  return { status: "saved", message: t("Names saved.") };
}

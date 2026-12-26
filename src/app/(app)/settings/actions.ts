"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSession } from "@/lib/data/session";
import { createClient } from "@/lib/supabase/server";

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

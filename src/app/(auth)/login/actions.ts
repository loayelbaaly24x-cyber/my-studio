"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export interface SignInState {
  error: string | null;
  email: string;
}

const schema = z.object({
  email: z.email("Enter a valid email address.").max(254),
  password: z.string().min(1, "Enter your password.").max(200),
  next: z.string().max(300).optional(),
});

function safeRedirect(target: string | undefined): string {
  if (!target || !target.startsWith("/") || target.startsWith("//") || target.startsWith("/\\")) {
    return "/dashboard";
  }
  return target;
}

export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const parsed = schema.safeParse({
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
    next: formData.get("next")?.toString() || undefined,
  });
  const email = String(formData.get("email") ?? "");

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check your details.", email };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    const message =
      error.code === "invalid_credentials"
        ? "That email and password don't match."
        : error.status === 429
          ? "Too many attempts. Wait a minute and try again."
          : "We couldn't sign you in. Try again in a moment.";
    return { error: message, email };
  }

  redirect(safeRedirect(parsed.data.next));
}

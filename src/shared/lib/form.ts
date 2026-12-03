import "server-only";

import type { z } from "zod";
import { notifyEmail, sendEmail } from "@/shared/lib/email";

/** Reads a text field; anything that is not a string (missing, File) becomes "". */
export function field(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export function fields<const K extends string>(formData: FormData, keys: readonly K[]) {
  return Object.fromEntries(keys.map((key) => [key, field(formData, key)])) as Record<K, string>;
}

/** Honeypot: the hidden "website" input is only filled by bots. */
export const isBot = (formData: FormData) => field(formData, "website").length > 0;

export function firstError(error: z.ZodError) {
  return error.issues[0]?.message ?? "Revisá los datos.";
}

/** Emails Serenella's inbox; a no-op when email is not configured. */
export function notifyOwner(subject: string, body: string) {
  const to = notifyEmail();
  return to ? sendEmail({ to, subject, text: body }) : Promise.resolve(false);
}

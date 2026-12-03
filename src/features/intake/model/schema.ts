import { z } from "zod";
import { optionalEmail, optionalText, requiredName, tokenSchema } from "@/shared/lib/form-schema";
import { referralSources } from "@/shared/lib/referral-sources";

/** Sources a client can pick themself; "hotmart" and "anuncio" are set by the admin/import. */
export const intakeReferralSources = referralSources.filter(
  (source) => source.value !== "hotmart" && source.value !== "anuncio",
);

const referralValues = intakeReferralSources.map((source) => source.value);

export const intakeFields = [
  "token",
  "full_name",
  "phone",
  "email",
  "city",
  "area",
  "birth_date",
  "referral_source",
  "notes",
] as const;

export const intakeSchema = z.object({
  token: tokenSchema,
  full_name: requiredName,
  phone: optionalText(40),
  email: optionalEmail,
  city: optionalText(80),
  area: optionalText(80),
  birth_date: z
    .union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)])
    .transform((value) => value || null),
  referral_source: z
    .string()
    .refine((value) => value === "" || referralValues.some((option) => option === value), {
      message: "Elegí una opción de la lista.",
    })
    .transform((value) => value || null),
  notes: optionalText(4000),
});

export type IntakeInfo = { first_name: string; completed: boolean };

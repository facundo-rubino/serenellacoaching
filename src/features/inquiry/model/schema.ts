import { z } from "zod";
import { optionalEmail, optionalText, requiredName } from "@/shared/lib/form-schema";

export const inquiryFields = [
  "kind",
  "course_id",
  "full_name",
  "phone",
  "email",
  "message",
] as const;

export const inquirySchema = z
  .object({
    kind: z
      .enum(["contacto", "curso", ""])
      .transform((value) => (value === "" ? "contacto" : value)),
    course_id: z.union([z.literal(""), z.string().uuid()]).transform((value) => value || null),
    full_name: requiredName,
    phone: optionalText(40),
    email: optionalEmail,
    message: optionalText(4000),
  })
  .refine(
    (value) => value.phone || value.email,
    "Dejá un WhatsApp o un email para poder responderte.",
  );

export type Inquiry = z.infer<typeof inquirySchema>;

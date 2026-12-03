import { z } from "zod";

/** Optional free text: trimmed, capped, and stored as null when empty. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, "El texto es demasiado largo.")
    .transform((value) => value || null);

export const optionalEmail = z
  .union([z.literal(""), z.string().trim().email("El email no parece válido.")])
  .transform((value) => value || null);

export const requiredName = z.string().trim().min(1, "Escribí tu nombre.").max(120);

/** Public links (intake, survey) carry a random UUID token. */
export const tokenSchema = z.string().uuid();

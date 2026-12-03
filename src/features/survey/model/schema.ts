import { z } from "zod";
import { optionalText, tokenSchema } from "@/shared/lib/form-schema";

export const scoreLabels = ["Nada bien", "Poco", "Bien", "Muy bien", "Excelente"] as const;

export const surveySchema = z.object({
  token: tokenSchema,
  score: z.coerce.number().int().min(1, "Elegí un puntaje.").max(5),
  comment: optionalText(2000),
});

export type SurveyInfo = {
  first_name: string;
  therapy: string | null;
  session_date: string;
  answered: boolean;
};

/** "3 de diciembre" from an ISO date, without timezone drift. */
export function formatSessionDate(isoDate: string) {
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString("es-UY", {
    day: "numeric",
    month: "long",
  });
}

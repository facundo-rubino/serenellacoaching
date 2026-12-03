"use server";

import { field, firstError, isBot, notifyOwner } from "@/shared/lib/form";
import type { FormState } from "@/shared/lib/form-state";
import { allowFormSubmission, RATE_LIMIT_MESSAGE } from "@/shared/lib/rate-limit";
import { getSiteUrl } from "@/shared/lib/site-url";
import { createPublicSupabaseClient } from "@/shared/supabase/public";
import { surveySchema } from "./model/schema";

export async function submitSurveyAction(_: FormState, formData: FormData): Promise<FormState> {
  if (isBot(formData)) return { ok: true };
  if (!(await allowFormSubmission("survey"))) return { error: RATE_LIMIT_MESSAGE };

  const parsed = surveySchema.safeParse({
    token: field(formData, "token"),
    score: field(formData, "score") || 0,
    comment: field(formData, "comment"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const supabase = createPublicSupabaseClient();
  if (!supabase) return { error: "La encuesta no está disponible ahora." };

  const { score, comment } = parsed.data;
  const { data: saved, error } = await supabase.rpc("submit_survey", {
    p_token: parsed.data.token,
    p_score: score,
    p_comment: comment,
  });
  if (error) return { error: "No pudimos guardar tu respuesta. Probá de nuevo." };
  if (!saved) return { error: "Esta encuesta ya fue respondida. ¡Gracias!" };

  await notifyOwner(
    `Nueva opinión: ${"★".repeat(score)}`,
    `Puntaje: ${score}/5${comment ? `\n\n"${comment}"` : ""}\n\n${getSiteUrl()}/admin`,
  );
  return { ok: true };
}

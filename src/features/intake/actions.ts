"use server";

import { fields, firstError, isBot, notifyOwner } from "@/shared/lib/form";
import type { FormState } from "@/shared/lib/form-state";
import { allowFormSubmission, RATE_LIMIT_MESSAGE } from "@/shared/lib/rate-limit";
import { getSiteUrl } from "@/shared/lib/site-url";
import { createPublicSupabaseClient } from "@/shared/supabase/public";
import { intakeFields, intakeSchema } from "./model/schema";

export async function submitIntakeAction(_: FormState, formData: FormData): Promise<FormState> {
  if (isBot(formData)) return { ok: true };
  if (!(await allowFormSubmission("intake"))) return { error: RATE_LIMIT_MESSAGE };
  if (formData.get("consent") !== "on") {
    return { error: "Necesitamos tu consentimiento para guardar tus datos." };
  }

  const parsed = intakeSchema.safeParse(fields(formData, intakeFields));
  if (!parsed.success) return { error: firstError(parsed.error) };

  const supabase = createPublicSupabaseClient();
  if (!supabase) return { error: "El formulario no está disponible ahora." };

  const data = parsed.data;
  const { data: saved, error } = await supabase.rpc("submit_intake", {
    p_token: data.token,
    p_full_name: data.full_name,
    p_phone: data.phone,
    p_email: data.email,
    p_city: data.city,
    p_area: data.area,
    p_birth_date: data.birth_date,
    p_referral_source: data.referral_source,
    p_notes: data.notes,
    p_consent: true,
  });
  if (error) return { error: "No pudimos guardar tus datos. Probá de nuevo." };
  if (!saved) return { error: "Esta ficha ya fue completada. ¡Gracias!" };

  await notifyOwner(
    `${data.full_name} completó su ficha`,
    `${data.full_name} completó su ficha de admisión.\n\n${getSiteUrl()}/admin/clientes`,
  );
  return { ok: true };
}

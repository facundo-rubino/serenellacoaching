import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PublicForm } from "@/components/PublicForm";
import styles from "@/components/PublicForm.module.scss";
import { referralSources } from "@/lib/admin/types";
import { submitIntakeAction } from "@/lib/forms/actions";
import { createPublicSupabaseClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tu ficha",
  robots: { index: false, follow: false },
};

export default async function IntakePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!z.string().uuid().safeParse(token).success) notFound();

  const supabase = createPublicSupabaseClient();
  const { data } = supabase ? await supabase.rpc("get_intake", { p_token: token }) : { data: null };
  const intake = (data as { first_name: string; completed: boolean }[] | null)?.[0];
  if (!intake) notFound();

  if (intake.completed) {
    return (
      <main id="main-content" className={styles.page}>
        <h1>¡Gracias, {intake.first_name}!</h1>
        <p>Tu ficha ya está completa. Nos vemos pronto.</p>
      </main>
    );
  }

  return (
    <main id="main-content" className={styles.page}>
      <h1>Hola {intake.first_name}</h1>
      <p>Completá estos datos antes de nuestro primer encuentro. Toma un minuto.</p>
      <PublicForm
        action={submitIntakeAction}
        submitLabel="Enviar mis datos"
        successTitle="¡Listo, gracias!"
        successText="Recibí tus datos. Nos vemos pronto."
      >
        <input type="hidden" name="token" value={token} />
        <label>
          Nombre y apellido
          <input name="full_name" autoComplete="name" required maxLength={120} />
        </label>
        <label>
          WhatsApp
          <input name="phone" type="tel" autoComplete="tel" inputMode="tel" maxLength={40} />
        </label>
        <label>
          Email
          <input name="email" type="email" autoComplete="email" maxLength={200} />
        </label>
        <label>
          Ciudad
          <input name="city" autoComplete="address-level2" maxLength={80} />
        </label>
        <label>
          Barrio <small>(opcional)</small>
          <input name="area" maxLength={80} />
        </label>
        <label>
          Fecha de nacimiento <small>(opcional)</small>
          <input name="birth_date" type="date" />
        </label>
        <label>
          ¿Cómo me conociste?
          <select name="referral_source" defaultValue="">
            <option value="">Elegí una opción</option>
            {referralSources.map((source) => (
              <option key={source.value} value={source.value}>
                {source.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          ¿Qué te gustaría trabajar? <small>(opcional)</small>
          <textarea name="notes" maxLength={4000} />
        </label>
        <label className={styles.check}>
          <input type="checkbox" name="consent" required />
          <span>Acepto que Serenella guarde estos datos para acompañarme. No se comparten con nadie.</span>
        </label>
      </PublicForm>
    </main>
  );
}

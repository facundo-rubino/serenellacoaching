import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PublicForm } from "@/components/PublicForm";
import styles from "@/components/PublicForm.module.scss";
import { submitSurveyAction } from "@/lib/forms/actions";
import { createPublicSupabaseClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "¿Cómo te sentiste?",
  robots: { index: false, follow: false },
};

const scoreLabels = ["Nada bien", "Poco", "Bien", "Muy bien", "Excelente"];

export default async function SurveyPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!z.string().uuid().safeParse(token).success) notFound();

  const supabase = createPublicSupabaseClient();
  const { data } = supabase ? await supabase.rpc("get_survey", { p_token: token }) : { data: null };
  const survey = (data as { first_name: string; therapy: string | null; session_date: string; answered: boolean }[] | null)?.[0];
  if (!survey) notFound();

  if (survey.answered) {
    return (
      <main id="main-content" className={styles.page}>
        <h1>¡Gracias, {survey.first_name}!</h1>
        <p>Ya recibí tu opinión sobre este encuentro.</p>
      </main>
    );
  }

  const when = new Date(`${survey.session_date}T00:00:00`).toLocaleDateString("es-UY", { day: "numeric", month: "long" });

  return (
    <main id="main-content" className={styles.page}>
      <h1>Hola {survey.first_name}</h1>
      <p>
        ¿Cómo te sentiste en el encuentro{survey.therapy ? ` de ${survey.therapy}` : ""} del {when}?
      </p>
      <PublicForm
        action={submitSurveyAction}
        submitLabel="Enviar"
        successTitle="¡Gracias por contarme!"
        successText="Tu opinión me ayuda a acompañarte mejor."
      >
        <input type="hidden" name="token" value={token} />
        <fieldset className={styles.scale}>
          <legend>Del 1 al 5</legend>
          {scoreLabels.map((label, index) => (
            <label key={label} title={label}>
              <input type="radio" name="score" value={index + 1} required aria-label={`${index + 1}: ${label}`} />
              <span aria-hidden="true">{index + 1}</span>
            </label>
          ))}
        </fieldset>
        <label>
          ¿Querés contarme algo más? <small>(opcional)</small>
          <textarea name="comment" maxLength={2000} />
        </label>
      </PublicForm>
    </main>
  );
}

import { PublicForm } from "@/shared/ui/public-form";
import styles from "@/shared/ui/public-form.module.scss";
import { submitSurveyAction } from "../actions";
import { formatSessionDate, scoreLabels, type SurveyInfo } from "../model/schema";

type SurveyPageProps = {
  survey: SurveyInfo;
  token: string;
};

export function SurveyPage({ survey, token }: SurveyPageProps) {
  if (survey.answered) {
    return (
      <main id="main-content" className={styles.page}>
        <h1>¡Gracias, {survey.first_name}!</h1>
        <p>Ya recibí tu opinión sobre este encuentro.</p>
      </main>
    );
  }

  return (
    <main id="main-content" className={styles.page}>
      <h1>Hola {survey.first_name}</h1>
      <p>
        ¿Cómo te sentiste en el encuentro{survey.therapy ? ` de ${survey.therapy}` : ""} del{" "}
        {formatSessionDate(survey.session_date)}?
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
              <input
                type="radio"
                name="score"
                value={index + 1}
                required
                aria-label={`${index + 1}: ${label}`}
              />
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

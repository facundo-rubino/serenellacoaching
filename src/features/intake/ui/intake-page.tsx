import { PublicForm } from "@/shared/ui/public-form";
import styles from "@/shared/ui/public-form.module.scss";
import { submitIntakeAction } from "../actions";
import { type IntakeInfo, intakeReferralSources } from "../model/schema";

type IntakePageProps = {
  intake: IntakeInfo;
  token: string;
};

export function IntakePage({ intake, token }: IntakePageProps) {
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
            {intakeReferralSources.map((source) => (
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
          <span>
            Acepto que Serenella guarde estos datos para acompañarme. No se comparten con nadie.
          </span>
        </label>
      </PublicForm>
    </main>
  );
}

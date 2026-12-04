import {
  adminUi as ui,
  AdminActionForm,
  AdminSubmitButton,
  FoldCard,
} from "@/features/admin-shell";
import { updateWhatsappSettingsAction } from "../actions";
import { whatsappAutomations, type WhatsappSettingsRow } from "../model/types";
import styles from "./site.module.scss";

type WhatsappSettingsFormProps = {
  settings: WhatsappSettingsRow | null;
  connected: boolean;
};

/** Which messages go out on their own from Serenella's number. */
export function WhatsappSettingsForm({ settings, connected }: WhatsappSettingsFormProps) {
  return (
    <FoldCard
      title="Mensajes automáticos de WhatsApp"
      description="Qué se manda solo desde tu número"
    >
      {connected ? null : (
        <p className={ui.body}>
          Todavía no está conectado a WhatsApp. Lo que actives acá empieza a salir cuando Facundo
          termine la conexión.
        </p>
      )}
      {settings ? (
        <AdminActionForm
          action={updateWhatsappSettingsAction}
          className={ui.form}
          successMessage="Mensajes automáticos guardados"
        >
          {whatsappAutomations.map((automation) => (
            <label key={automation.name} className={styles.toggle}>
              <input
                name={automation.name}
                type="checkbox"
                defaultChecked={settings[automation.name]}
              />
              <span>
                {automation.label}
                <small>{automation.help}</small>
              </span>
            </label>
          ))}
          <label>
            Tu WhatsApp para los avisos
            <input
              name="alert_phone"
              type="tel"
              inputMode="tel"
              defaultValue={settings.alert_phone ?? ""}
              placeholder="099 123 456"
            />
          </label>
          <AdminSubmitButton className={ui.buttonPrimary}>Guardar</AdminSubmitButton>
        </AdminActionForm>
      ) : null}
    </FoldCard>
  );
}

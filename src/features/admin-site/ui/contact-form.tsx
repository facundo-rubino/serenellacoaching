import {
  adminUi as ui,
  AdminActionForm,
  AdminSubmitButton,
  FoldCard,
} from "@/features/admin-shell";
import { updateContactSettingsAction } from "../actions";
import type { ContactSettingsRow } from "../model/types";
import { OwnerField } from "./owner-field";

type ContactFormProps = { contact: ContactSettingsRow | null; isOwner: boolean };

export function ContactForm({ contact, isOwner }: ContactFormProps) {
  return (
    <FoldCard
      title="Mis datos de contacto"
      description="Email, teléfono y dirección que se ven en el sitio"
    >
      {contact ? (
        <AdminActionForm
          action={updateContactSettingsAction}
          className={ui.form}
          successMessage="Datos de contacto guardados"
        >
          <label>
            Email
            <input name="email" type="email" defaultValue={contact.email} required />
          </label>
          <label>
            Teléfono
            <input name="phone" type="tel" defaultValue={contact.phone} required />
          </label>
          <label>
            Dirección
            <input name="address" defaultValue={contact.address} required />
          </label>
          <OwnerField
            isOwner={isOwner}
            name="map_embed_url"
            label="Enlace del mapa"
            defaultValue={contact.map_embed_url}
          />
          <OwnerField
            isOwner={isOwner}
            name="form_url"
            label="Enlace del formulario"
            defaultValue={contact.form_url}
          />
          <AdminSubmitButton className={ui.buttonPrimary}>Guardar</AdminSubmitButton>
        </AdminActionForm>
      ) : (
        <p className={ui.body}>Todavía no hay datos de contacto cargados.</p>
      )}
    </FoldCard>
  );
}

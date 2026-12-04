import {
  adminUi as ui,
  AdminActionForm,
  AdminSubmitButton,
  FoldCard,
} from "@/features/admin-shell";
import { updateSiteSettingsAction } from "../actions";
import type { SiteSettingsRow } from "../model/types";

export function SiteSettingsForm({ site }: { site: SiteSettingsRow | null }) {
  return (
    <FoldCard title="Datos generales" description="Nombre, cómo aparece en Google y medición" open>
      {site ? (
        <AdminActionForm
          action={updateSiteSettingsAction}
          className={ui.form}
          successMessage="Configuración guardada"
        >
          <label>
            Nombre del sitio
            <input name="name" defaultValue={site.name} required />
          </label>
          <label>
            Título en Google
            <input name="title" defaultValue={site.title} required />
          </label>
          <label>
            Descripción en Google
            <textarea name="description" rows={3} defaultValue={site.description} required />
          </label>
          <label>
            Código de Google Analytics
            <input name="analytics_id" defaultValue={site.analytics_id ?? ""} placeholder="G-…" />
          </label>
          <label>
            Dirección del sitio
            <input name="metadata_base" type="url" defaultValue={site.metadata_base} required />
          </label>
          <label>
            Enlace del logo
            <input name="logo_url" defaultValue={site.logo_url} required />
          </label>
          <label>
            Enlace del ícono de la pestaña
            <input name="favicon_url" defaultValue={site.favicon_url} required />
          </label>
          <AdminSubmitButton className={ui.buttonPrimary}>Guardar</AdminSubmitButton>
        </AdminActionForm>
      ) : (
        <p className={ui.body}>Todavía no hay datos generales cargados.</p>
      )}
    </FoldCard>
  );
}

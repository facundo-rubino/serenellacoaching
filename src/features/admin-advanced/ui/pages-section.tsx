import {
  adminUi as ui,
  AdminActionForm,
  AdminSubmitButton,
  FoldCard,
  VisibilitySelect,
} from "@/features/admin-shell";
import { upsertPageSectionAction } from "../actions";
import type { AdminPageRow, AdminPageSectionRow } from "../model/types";

function PageSectionForm({ section }: { section: AdminPageSectionRow }) {
  return (
    <AdminActionForm
      action={upsertPageSectionAction}
      className={ui.form}
      successMessage="Sección guardada"
    >
      <input type="hidden" name="id" value={section.id} />
      <label>
        Texto chico arriba del título
        <input name="eyebrow" defaultValue={section.eyebrow ?? ""} />
      </label>
      <label>
        Título
        <input name="title" defaultValue={section.title ?? ""} />
      </label>
      <label>
        Palabra destacada del título
        <input name="accent" defaultValue={section.accent ?? ""} />
      </label>
      <label>
        Texto
        <textarea name="body" rows={5} defaultValue={section.body ?? ""} />
      </label>
      <label>
        Enlace de la imagen
        <input name="image_url" defaultValue={section.image_url ?? ""} />
      </label>
      <label>
        Qué se ve en la imagen
        <input name="image_alt" defaultValue={section.image_alt ?? ""} />
      </label>
      <label>
        Texto del botón
        <input name="cta_label" defaultValue={section.cta_label ?? ""} />
      </label>
      <label>
        Enlace del botón
        <input name="cta_href" defaultValue={section.cta_href ?? ""} />
      </label>
      <label>
        Orden
        <input name="sort_order" type="number" defaultValue={section.sort_order} />
      </label>
      <VisibilitySelect value={section.status} />
      <AdminSubmitButton className={ui.buttonPrimary}>Guardar sección</AdminSubmitButton>
    </AdminActionForm>
  );
}

/** Texts, images and buttons of each page's sections. */
export function PagesSection({ pages }: { pages: AdminPageRow[] }) {
  return (
    <FoldCard title="Páginas y secciones" description="Textos, imágenes y botones de cada página">
      {pages.length === 0 ? <p className={ui.body}>No hay páginas cargadas.</p> : null}
      {pages.map((page) => (
        <section key={page.id} className={ui.fields} aria-labelledby={`page-${page.id}`}>
          <h3 id={`page-${page.id}`} className={ui.sectionTitle}>
            {page.title}
          </h3>
          {page.sections.map((section) => (
            <FoldCard
              key={section.id}
              nested
              title={section.title || section.section_key}
              description={`Sección “${section.section_key}”`}
            >
              <PageSectionForm section={section} />
            </FoldCard>
          ))}
        </section>
      ))}
    </FoldCard>
  );
}

import {
  adminUi as ui,
  AdminActionForm,
  AdminSubmitButton,
  DeleteButton,
  FoldCard,
} from "@/features/admin-shell";
import {
  deleteContentBlockAction,
  deleteContentItemAction,
  upsertContentItemAction,
} from "../actions";
import type { AdminContentItemRow } from "../model/types";
import { ContentBlockForm } from "./content-block-form";
import { ContentItemFields } from "./content-item-fields";
import styles from "./site.module.scss";

type ContentItemCardProps = { item: AdminContentItemRow; isOwner: boolean };

/** A therapy or course: its card on the site, then the text of its own page. */
export function ContentItemCard({ item, isOwner }: ContentItemCardProps) {
  const visible = item.status === "published";

  return (
    <FoldCard
      nested
      title={item.title}
      description={item.type === "therapy" ? "Terapia" : "Curso"}
      badge={
        <span className={visible ? ui.tagSuccess : ui.tag}>{visible ? "Visible" : "Oculto"}</span>
      }
    >
      <AdminActionForm
        action={upsertContentItemAction}
        className={ui.form}
        successMessage="Cambios guardados"
      >
        <ContentItemFields item={item} position={item.sort_order} isOwner={isOwner} />
        <AdminSubmitButton className={ui.buttonPrimary}>Guardar cambios</AdminSubmitButton>
      </AdminActionForm>

      <section className={styles.blocks} aria-labelledby={`blocks-${item.id}`}>
        <h3 id={`blocks-${item.id}`} className={ui.sectionTitle}>
          Texto de la página
        </h3>
        {item.blocks.map((block, index) => (
          <div key={block.id} className={styles.block}>
            <p className={ui.muted}>Parte {index + 1}</p>
            <ContentBlockForm
              block={block}
              itemId={item.id}
              position={block.sort_order}
              isOwner={isOwner}
            />
            <AdminActionForm
              action={deleteContentBlockAction}
              successMessage="Párrafo eliminado"
              pendingMessage="Eliminando..."
              confirmation={{
                title: "¿Eliminar esta parte?",
                description: "Va a dejar de verse en la página. No se puede deshacer.",
                confirmLabel: "Sí, eliminar",
              }}
            >
              <input type="hidden" name="id" value={block.id} />
              <DeleteButton label="Eliminar esta parte" />
            </AdminActionForm>
          </div>
        ))}
        <div className={styles.block}>
          <p className={ui.muted}>Agregar una parte nueva</p>
          <ContentBlockForm itemId={item.id} position={item.blocks.length} isOwner={isOwner} />
        </div>
      </section>

      <AdminActionForm
        action={deleteContentItemAction}
        successMessage="Eliminado"
        pendingMessage="Eliminando..."
        confirmation={{
          title: `¿Eliminar “${item.title}”?`,
          description:
            "Se borra con todo su texto. Si solo querés que no se vea, elegí “No, oculto”. No se puede deshacer.",
          confirmLabel: "Sí, eliminar",
        }}
      >
        <input type="hidden" name="id" value={item.id} />
        <DeleteButton label={`Eliminar “${item.title}”`} />
      </AdminActionForm>
    </FoldCard>
  );
}

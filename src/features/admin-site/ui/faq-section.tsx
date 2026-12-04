import {
  adminUi as ui,
  AdminActionForm,
  AdminSubmitButton,
  DeleteButton,
  FoldCard,
  VisibilitySelect,
} from "@/features/admin-shell";
import { deleteFaqAction, upsertFaqAction } from "../actions";
import type { AdminFaqRow } from "../model/types";
import { OwnerField } from "./owner-field";

type FaqFormProps = { item?: AdminFaqRow; position: number; isOwner: boolean };

function FaqForm({ item, position, isOwner }: FaqFormProps) {
  return (
    <AdminActionForm
      action={upsertFaqAction}
      className={ui.form}
      successMessage={item ? "Pregunta guardada" : "Pregunta agregada"}
      resetOnSuccess={!item}
    >
      {item ? <input type="hidden" name="id" value={item.id} /> : null}
      <label>
        Pregunta
        <input name="question" defaultValue={item?.question ?? ""} required />
      </label>
      <label>
        Respuesta
        <textarea name="answer" rows={4} defaultValue={item?.answer ?? ""} required />
      </label>
      <VisibilitySelect value={item?.status ?? "published"} />
      <OwnerField
        isOwner={isOwner}
        name="sort_order"
        label="Orden"
        type="number"
        defaultValue={item?.sort_order ?? position}
      />
      <AdminSubmitButton className={item ? ui.buttonSecondary : ui.buttonPrimary}>
        {item ? "Guardar pregunta" : "Agregar pregunta"}
      </AdminSubmitButton>
    </AdminActionForm>
  );
}

/** The questions shown on the home page. */
export function FaqSection({ items, isOwner }: { items: AdminFaqRow[]; isOwner: boolean }) {
  return (
    <FoldCard title="Preguntas frecuentes" description="Se muestran en la portada">
      {items.map((item) => (
        <FoldCard
          key={item.id}
          nested
          title={item.question}
          badge={item.status === "published" ? null : <span className={ui.tag}>Oculta</span>}
        >
          <FaqForm item={item} position={item.sort_order} isOwner={isOwner} />
          <AdminActionForm
            action={deleteFaqAction}
            successMessage="Pregunta eliminada"
            pendingMessage="Eliminando..."
            confirmation={{
              title: "¿Eliminar esta pregunta?",
              description: `Se eliminará “${item.question}”. No se puede deshacer.`,
              confirmLabel: "Sí, eliminar",
            }}
          >
            <input type="hidden" name="id" value={item.id} />
            <DeleteButton label="Eliminar pregunta" />
          </AdminActionForm>
        </FoldCard>
      ))}
      <FoldCard nested title="+ Agregar pregunta">
        <FaqForm position={items.length} isOwner={isOwner} />
      </FoldCard>
    </FoldCard>
  );
}

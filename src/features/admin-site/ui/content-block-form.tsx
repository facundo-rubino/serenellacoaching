import { adminUi as ui, AdminActionForm, AdminSubmitButton } from "@/features/admin-shell";
import { upsertContentBlockAction } from "../actions";
import type { AdminContentBlockRow } from "../model/types";
import { OwnerField } from "./owner-field";

type ContentBlockFormProps = {
  block?: AdminContentBlockRow;
  itemId: string;
  position: number;
  isOwner: boolean;
};

/** One piece of a therapy's or course's page: a paragraph, a subtitle or an image. */
export function ContentBlockForm({ block, itemId, position, isOwner }: ContentBlockFormProps) {
  return (
    <AdminActionForm
      action={upsertContentBlockAction}
      className={ui.form}
      successMessage={block ? "Párrafo guardado" : "Párrafo agregado"}
      resetOnSuccess={!block}
    >
      {block ? <input type="hidden" name="id" value={block.id} /> : null}
      <input type="hidden" name="item_id" value={itemId} />
      <label>
        Tipo
        <select name="block_type" defaultValue={block?.block_type ?? "paragraph"}>
          <option value="paragraph">Párrafo</option>
          <option value="heading">Subtítulo</option>
          <option value="image">Imagen</option>
        </select>
      </label>
      <label>
        Texto
        <textarea name="content" rows={4} defaultValue={block?.content ?? ""} />
      </label>
      <details>
        <summary>Si es una imagen</summary>
        <div className={ui.fields}>
          <label>
            Enlace de la imagen
            <input name="image_url" defaultValue={block?.image_url ?? ""} />
          </label>
          <label>
            Qué se ve en la imagen
            <input name="image_alt" defaultValue={block?.image_alt ?? ""} />
          </label>
        </div>
      </details>
      <OwnerField
        isOwner={isOwner}
        name="sort_order"
        label="Orden"
        type="number"
        defaultValue={block?.sort_order ?? position}
      />
      <div className={ui.buttonRow}>
        <AdminSubmitButton className={block ? ui.buttonSecondary : ui.buttonPrimary}>
          {block ? "Guardar párrafo" : "Agregar párrafo"}
        </AdminSubmitButton>
      </div>
    </AdminActionForm>
  );
}

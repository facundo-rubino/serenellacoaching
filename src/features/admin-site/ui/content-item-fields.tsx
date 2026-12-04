import { VisibilitySelect } from "@/features/admin-shell";
import type { AdminContentItemRow } from "../model/types";
import { OwnerField } from "./owner-field";

type ContentItemFieldsProps = {
  item?: AdminContentItemRow;
  position: number;
  isOwner: boolean;
};

export function ContentItemFields({ item, position, isOwner }: ContentItemFieldsProps) {
  return (
    <>
      {item ? <input type="hidden" name="id" value={item.id} /> : null}
      <label>
        Es una…
        <select name="type" defaultValue={item?.type ?? "therapy"}>
          <option value="therapy">Terapia</option>
          <option value="course">Curso</option>
        </select>
      </label>
      <VisibilitySelect value={item?.status ?? "draft"} />
      <label>
        Título
        <input name="title" defaultValue={item?.title ?? ""} required />
      </label>
      <label>
        Descripción corta
        <textarea name="summary" rows={3} defaultValue={item?.summary ?? ""} required />
      </label>
      <label>
        Dato breve
        <input name="meta" defaultValue={item?.meta ?? ""} placeholder="Ej.: 1 hora, 8 semanas" />
      </label>
      <label>
        Enlace de la foto
        <input name="image_url" defaultValue={item?.image_url ?? ""} required />
      </label>
      <label>
        Qué se ve en la foto
        <input name="image_alt" defaultValue={item?.image_alt ?? ""} required />
        <small>Lo leen las personas que no ven la imagen.</small>
      </label>
      <OwnerField
        isOwner={isOwner}
        name="slug"
        label="Dirección de la página"
        help="Lo que va después de /terapias/ o /cursos/. Vacío: se arma con el título."
        defaultValue={item?.slug ?? ""}
      />
      <OwnerField
        isOwner={isOwner}
        name="sort_order"
        label="Orden"
        type="number"
        defaultValue={item?.sort_order ?? position}
      />
      <OwnerField
        isOwner={isOwner}
        name="seo_title"
        label="Título en Google"
        defaultValue={item?.seo_title ?? ""}
      />
      <OwnerField
        isOwner={isOwner}
        name="seo_description"
        label="Descripción en Google"
        defaultValue={item?.seo_description ?? ""}
      />
    </>
  );
}

import Image from "next/image";
import {
  adminUi as ui,
  AdminActionForm,
  AdminSubmitButton,
  DeleteButton,
  FoldCard,
  VisibilitySelect,
} from "@/features/admin-shell";
import { deleteMediaAssetAction, updateMediaAssetAction, uploadMediaAction } from "../actions";
import type { AdminMediaAssetRow } from "../model/types";
import styles from "./advanced.module.scss";

function MediaCard({ asset }: { asset: AdminMediaAssetRow }) {
  return (
    <article className={styles.media} aria-label={asset.title ?? asset.alt}>
      <Image src={asset.public_url} alt={asset.alt} width={360} height={270} unoptimized />
      <p className={styles.url}>{asset.public_url}</p>
      <AdminActionForm
        action={updateMediaAssetAction}
        className={ui.form}
        successMessage="Imagen guardada"
      >
        <input type="hidden" name="id" value={asset.id} />
        <label>
          Título
          <input name="title" defaultValue={asset.title ?? ""} />
        </label>
        <label>
          Qué se ve en la imagen
          <input name="alt" defaultValue={asset.alt} />
        </label>
        <VisibilitySelect value={asset.status} />
        <AdminSubmitButton className={ui.buttonSecondary}>Guardar</AdminSubmitButton>
      </AdminActionForm>
      <AdminActionForm
        action={deleteMediaAssetAction}
        successMessage="Imagen eliminada"
        pendingMessage="Eliminando imagen..."
        confirmation={{
          title: "¿Eliminar esta imagen?",
          description:
            "Se borra el archivo. Si alguna página la usa, va a dejar de verse. No se puede deshacer.",
          confirmLabel: "Eliminar imagen",
        }}
      >
        <input type="hidden" name="id" value={asset.id} />
        <DeleteButton label="Eliminar imagen" />
      </AdminActionForm>
    </article>
  );
}

/** Upload images and copy their link into the other forms. */
export function MediaLibrary({ assets }: { assets: AdminMediaAssetRow[] }) {
  return (
    <FoldCard title="Imágenes" description="Subí imágenes y copiá su enlace">
      <AdminActionForm
        action={uploadMediaAction}
        className={ui.form}
        successMessage="Imagen subida"
        pendingMessage="Subiendo imagen..."
        resetOnSuccess
      >
        <label>
          Imagen (JPG, PNG, WebP, GIF o SVG, hasta 10 MB)
          <input name="file" type="file" accept="image/*" required />
        </label>
        <label>
          Título
          <input name="title" />
        </label>
        <label>
          Qué se ve en la imagen
          <input name="alt" />
        </label>
        <VisibilitySelect value="published" />
        <AdminSubmitButton className={ui.buttonPrimary} pendingLabel="Subiendo...">
          Subir imagen
        </AdminSubmitButton>
      </AdminActionForm>
      {assets.length > 0 ? (
        <div className={styles.mediaGrid}>
          {assets.map((asset) => (
            <MediaCard key={asset.id} asset={asset} />
          ))}
        </div>
      ) : (
        <p className={ui.empty}>Todavía no subiste imágenes.</p>
      )}
    </FoldCard>
  );
}

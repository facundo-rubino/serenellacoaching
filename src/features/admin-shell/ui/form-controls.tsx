import type { ReactNode } from "react";
import { AdminSubmitButton } from "./action-form";
import ui from "./admin-ui.module.scss";

/** "¿Se ve en el sitio?" for anything that can be hidden from the public site. */
export function VisibilitySelect({ value }: { value: "draft" | "published" }) {
  return (
    <label>
      ¿Se ve en el sitio?
      <select name="status" defaultValue={value}>
        <option value="published">Sí, visible</option>
        <option value="draft">No, oculto</option>
      </select>
    </label>
  );
}

export function DeleteButton({ label = "Eliminar" }: { label?: string }) {
  return (
    <AdminSubmitButton className={ui.buttonDanger} pendingLabel="Eliminando...">
      {label}
    </AdminSubmitButton>
  );
}

type FoldCardProps = {
  title: string;
  description?: string;
  badge?: ReactNode;
  open?: boolean;
  /** A card inside another card: lighter, no shadow. */
  nested?: boolean;
  children: ReactNode;
};

/** A card that opens and closes, so long screens stay one task at a time. */
export function FoldCard({ title, description, badge, open, nested, children }: FoldCardProps) {
  return (
    <details className={nested ? ui.foldItem : ui.foldCard} open={open}>
      <summary className={ui.foldSummary}>
        <span className={ui.rowText}>
          <strong>{title}</strong>
          {description ? <small>{description}</small> : null}
        </span>
        {badge}
        <span className={ui.foldChevron} aria-hidden="true">
          ›
        </span>
      </summary>
      <div className={ui.foldBody}>{children}</div>
    </details>
  );
}

import {
  adminUi as ui,
  AdminActionForm,
  AdminSubmitButton,
  DeleteButton,
  FoldCard,
  VisibilitySelect,
} from "@/features/admin-shell";
import {
  deleteNavigationItemAction,
  deleteSocialLinkAction,
  upsertNavigationItemAction,
  upsertSocialLinkAction,
} from "../actions";
import type { AdminLinkRow, LinkKind } from "../model/types";

const kinds = {
  navigation: {
    save: upsertNavigationItemAction,
    remove: deleteNavigationItemAction,
    noun: "Enlace",
    hrefHelp: "Una sección (/#terapias), una página (/cursos) o una dirección completa.",
  },
  social: {
    save: upsertSocialLinkAction,
    remove: deleteSocialLinkAction,
    noun: "Red social",
    hrefHelp: "La dirección completa del perfil (https://…).",
  },
} as const;

function LinkForm({ item, kind }: { item?: AdminLinkRow; kind: LinkKind }) {
  const { save, noun, hrefHelp } = kinds[kind];

  return (
    <AdminActionForm
      action={save}
      className={ui.form}
      successMessage={item ? `${noun} guardado` : `${noun} agregado`}
      resetOnSuccess={!item}
    >
      {item ? <input type="hidden" name="id" value={item.id} /> : null}
      <label>
        Texto
        <input name="label" defaultValue={item?.label ?? ""} required />
      </label>
      <label>
        Enlace
        <input name="href" defaultValue={item?.href ?? ""} required />
        <small>{hrefHelp}</small>
      </label>
      <label>
        Orden
        <input name="sort_order" type="number" defaultValue={item?.sort_order ?? 0} />
      </label>
      <VisibilitySelect value={item?.status ?? "draft"} />
      <AdminSubmitButton className={item ? ui.buttonSecondary : ui.buttonPrimary}>
        {item ? "Guardar" : "Agregar"}
      </AdminSubmitButton>
    </AdminActionForm>
  );
}

type LinksSectionProps = {
  kind: LinkKind;
  title: string;
  description: string;
  items: AdminLinkRow[];
};

/** The menu links or the social networks: one folded row each, plus "add". */
export function LinksSection({ kind, title, description, items }: LinksSectionProps) {
  const { remove } = kinds[kind];

  return (
    <FoldCard title={title} description={description}>
      {items.map((item) => (
        <FoldCard
          key={item.id}
          nested
          title={item.label}
          description={item.href}
          badge={item.status === "published" ? null : <span className={ui.tag}>Oculto</span>}
        >
          <LinkForm item={item} kind={kind} />
          <AdminActionForm
            action={remove}
            successMessage="Eliminado"
            pendingMessage="Eliminando..."
            confirmation={{
              title: `¿Eliminar “${item.label}”?`,
              description: "Deja de verse en el sitio. No se puede deshacer.",
            }}
          >
            <input type="hidden" name="id" value={item.id} />
            <DeleteButton />
          </AdminActionForm>
        </FoldCard>
      ))}
      <FoldCard nested title="+ Agregar">
        <LinkForm kind={kind} />
      </FoldCard>
    </FoldCard>
  );
}

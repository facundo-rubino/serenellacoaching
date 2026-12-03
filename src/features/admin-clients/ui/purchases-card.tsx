import { adminUi as ui, AdminActionForm } from "@/features/admin-shell";
import { markPurchaseSessionDoneAction } from "../actions";
import type { ClientPurchaseRow, ClientRow } from "../model/types";
import { ClientSubmit } from "./client-fields";

type PurchasesCardProps = { client: ClientRow; purchases: ClientPurchaseRow[] };

/** Courses and sessions bought (mostly through Hotmart). Hidden when there are none. */
export function PurchasesCard({ client, purchases }: PurchasesCardProps) {
  if (purchases.length === 0) return null;
  const totalUsd = purchases.reduce((sum, purchase) => sum + (purchase.amount_usd ?? 0), 0);

  return (
    <section className={ui.card} aria-labelledby="purchases-title">
      <h2 id="purchases-title">Compras</h2>
      <p className={ui.body}>
        {purchases.length} {purchases.length === 1 ? "compra" : "compras"}
        {totalUsd > 0
          ? ` · USD ${totalUsd.toLocaleString("es-UY", { maximumFractionDigits: 2 })} en total`
          : ""}
        {client.acquisition_campaign
          ? ` · llegó por el anuncio “${client.acquisition_campaign}”`
          : ""}
      </p>
      <ul className={ui.list}>
        {purchases.map((purchase) => (
          <li key={purchase.id} className={ui.row}>
            <span className={ui.rowText}>
              <strong>{purchase.product_label}</strong>
              <small>
                {new Date(purchase.purchased_at).toLocaleDateString("es-AR")}
                {purchase.amount_usd !== null ? ` · USD ${purchase.amount_usd}` : ""}
                {purchase.source === "hotmart" ? " · Hotmart" : ""}
              </small>
            </span>
            {purchase.session_id ? (
              <span className={ui.tagSuccess}>Sesión hecha</span>
            ) : (
              <AdminActionForm
                action={markPurchaseSessionDoneAction}
                successMessage="Sesión registrada."
              >
                <input type="hidden" name="id" value={purchase.id} />
                <ClientSubmit label="Marcar sesión hecha" variant="secondary" />
              </AdminActionForm>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

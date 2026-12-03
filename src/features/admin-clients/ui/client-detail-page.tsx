import { adminUi as ui, AdminActionForm } from "@/features/admin-shell";
import { setClientArchivedAction, updateClientAction } from "../actions";
import type {
  ClientPurchaseRow,
  ClientRow,
  ClientSessionRow,
  WhatsappMessageRow,
} from "../model/types";
import { ClientFields, ClientSubmit } from "./client-fields";
import { ClientHeader } from "./client-header";
import { IntakeCard } from "./intake-card";
import { PurchasesCard } from "./purchases-card";
import { SessionsCard } from "./sessions-card";
import { WhatsappCard } from "./whatsapp-card";

export type ClientDetailData = {
  client: ClientRow;
  places: { cities: string[]; areas: string[]; tags: string[] };
  people: { id: string; full_name: string }[];
  therapies: { id: string; title: string }[];
  sessions: ClientSessionRow[];
  purchases: ClientPurchaseRow[];
  whatsappMessages: WhatsappMessageRow[];
  daysSince: number | null;
};

/** A client's file: sessions first (what Serenella does most), then the data and history. */
export function ClientDetailPage(data: ClientDetailData) {
  const { client } = data;
  const archived = Boolean(client.archived_at);

  return (
    <div className={ui.page}>
      <ClientHeader client={client} />

      <SessionsCard
        client={client}
        sessions={data.sessions}
        therapies={data.therapies}
        daysSince={data.daysSince}
      />
      <IntakeCard client={client} />

      <section className={ui.card} aria-labelledby="data-title">
        <h2 id="data-title">Datos</h2>
        <AdminActionForm
          className={ui.form}
          action={updateClientAction}
          successMessage="Cliente guardado."
        >
          <ClientFields
            client={client}
            cities={data.places.cities}
            areas={data.places.areas}
            people={data.people}
            tags={data.places.tags}
          />
          <ClientSubmit label="Guardar cambios" />
        </AdminActionForm>
      </section>

      <PurchasesCard client={client} purchases={data.purchases} />
      <WhatsappCard client={client} messages={data.whatsappMessages} />

      <AdminActionForm
        action={setClientArchivedAction}
        successMessage={archived ? "Cliente restaurado." : "Cliente archivado."}
        confirmation={
          archived
            ? undefined
            : {
                title: `¿Archivar a ${client.full_name}?`,
                description:
                  "Deja de aparecer en la lista, pero no se pierde ningún dato ni su historial.",
                confirmLabel: "Archivar",
              }
        }
      >
        <input type="hidden" name="id" value={client.id} />
        <input type="hidden" name="archive" value={archived ? "false" : "true"} />
        <ClientSubmit
          label={archived ? "Restaurar cliente" : "Archivar cliente"}
          variant={archived ? "secondary" : "danger"}
        />
      </AdminActionForm>
    </div>
  );
}

import Link from "next/link";
import { adminUi as ui } from "@/features/admin-shell";
import { createClientAction, createSessionAndOpenClientAction } from "../actions";
import { ClientFields, ClientSubmit } from "./client-fields";
import { SessionFields } from "./session-fields";

function BackToClients() {
  return (
    <Link className={ui.backLink} href="/admin/clientes">
      <span aria-hidden="true">←</span> Clientes
    </Link>
  );
}

type NewClientPageProps = {
  places: { cities: string[]; areas: string[]; tags: string[] };
  people: { id: string; full_name: string }[];
};

export function NewClientPage({ places, people }: NewClientPageProps) {
  return (
    <div className={ui.page}>
      <header className={ui.pageHeader}>
        <BackToClients />
        <h1>Nuevo cliente</h1>
      </header>
      {/* Plain form: the action opens the new client's file when it's saved. */}
      <form className={`${ui.card} ${ui.form}`} action={createClientAction}>
        <ClientFields
          cities={places.cities}
          areas={places.areas}
          people={people}
          tags={places.tags}
        />
        <ClientSubmit label="Guardar cliente" />
      </form>
    </div>
  );
}

type RegisterSessionPageProps = {
  clients: { id: string; full_name: string }[];
  therapies: { id: string; title: string }[];
};

export function RegisterSessionPage({ clients, therapies }: RegisterSessionPageProps) {
  return (
    <div className={ui.page}>
      <header className={ui.pageHeader}>
        <BackToClients />
        <h1>Registrar sesión</h1>
      </header>
      <form className={`${ui.card} ${ui.form}`} action={createSessionAndOpenClientAction}>
        <SessionFields clients={clients} therapies={therapies} />
        <ClientSubmit label="Guardar sesión" />
      </form>
    </div>
  );
}

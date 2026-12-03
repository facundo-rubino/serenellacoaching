import { requireAdmin } from "@/features/admin-auth";
import {
  ClientsPage,
  daysSinceActivity,
  listClientPlaces,
  listClients,
  listClientSummaries,
  type ClientFilterValues,
} from "@/features/admin-clients";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Clientes",
};

export default async function ClientsRoute({
  searchParams,
}: {
  searchParams: Promise<ClientFilterValues>;
}) {
  const filters = await searchParams;
  const { supabase } = await requireAdmin();
  const [allClients, places, summaries] = await Promise.all([
    listClients(supabase, {
      q: filters.q,
      city: filters.city,
      country: filters.pais,
      source: filters.origen,
      tag: filters.etiqueta,
      archived: filters.estado === "archivados",
    }),
    listClientPlaces(supabase),
    listClientSummaries(supabase),
  ]);

  const clients = allClients.filter((client) => {
    const summary = summaries.get(client.id);
    if (filters.ver === "pendientes") return (summary?.pending_sessions ?? 0) > 0;
    if (filters.ver === "sin-venir") {
      const days = daysSinceActivity(summary);
      return days !== null && days > 90;
    }
    return true;
  });

  return <ClientsPage clients={clients} summaries={summaries} places={places} filters={filters} />;
}

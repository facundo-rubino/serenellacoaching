import { requireAdmin } from "@/features/admin-auth";
import { listClients, listClientSummaries, RecontactPage } from "@/features/admin-clients";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Para volver a contactar",
};

const THRESHOLD_DAYS = 60;

export default async function RecontactRoute() {
  const { supabase } = await requireAdmin();
  const [clients, summaries] = await Promise.all([
    listClients(supabase),
    listClientSummaries(supabase),
  ]);
  const rows = clients
    .map((client) => ({ client, days: summaries.get(client.id)?.days_since_last ?? null }))
    .filter(
      (row): row is { client: (typeof clients)[number]; days: number } =>
        row.days !== null && row.days > THRESHOLD_DAYS,
    )
    .sort((a, b) => b.days - a.days);

  return <RecontactPage rows={rows} thresholdDays={THRESHOLD_DAYS} />;
}

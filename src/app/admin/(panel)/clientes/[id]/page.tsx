import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/features/admin-auth";
import {
  ClientDetailPage,
  getClient,
  listClientNames,
  listClientPlaces,
  listClientPurchases,
  listClientSessions,
  listClientSummaries,
  listTherapies,
  listWhatsappMessages,
} from "@/features/admin-clients";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Cliente",
};

export default async function ClientRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const { supabase } = await requireAdmin();
  const client = await getClient(supabase, id);
  if (!client) notFound();

  const [places, people, therapies, sessions, whatsappMessages, purchases, summaries] =
    await Promise.all([
      listClientPlaces(supabase),
      listClientNames(supabase),
      listTherapies(supabase),
      listClientSessions(supabase, id),
      listWhatsappMessages(supabase, client.phone_wa),
      listClientPurchases(supabase, id),
      listClientSummaries(supabase),
    ]);

  return (
    <ClientDetailPage
      client={client}
      places={places}
      people={people}
      therapies={therapies}
      sessions={sessions}
      purchases={purchases}
      whatsappMessages={whatsappMessages}
      daysSince={summaries.get(id)?.days_since_last ?? null}
    />
  );
}

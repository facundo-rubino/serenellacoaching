import { AgendaPage, listRecentSessions } from "@/features/admin-agenda";
import { requireAdmin } from "@/features/admin-auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Agenda",
};

export default async function SessionsPage() {
  const { supabase } = await requireAdmin();
  return <AgendaPage sessions={await listRecentSessions(supabase)} />;
}

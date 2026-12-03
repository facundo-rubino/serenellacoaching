import { requireAdmin } from "@/features/admin-auth";
import { listClients, listTherapies, RegisterSessionPage } from "@/features/admin-clients";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Registrar sesión",
};

export default async function RegisterSessionRoute() {
  const { supabase } = await requireAdmin();
  const [clients, therapies] = await Promise.all([listClients(supabase), listTherapies(supabase)]);

  return <RegisterSessionPage clients={clients} therapies={therapies} />;
}

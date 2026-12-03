import { requireAdmin } from "@/features/admin-auth";
import { listClientNames, listClientPlaces, NewClientPage } from "@/features/admin-clients";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Nuevo cliente",
};

export default async function NewClientRoute() {
  const { supabase } = await requireAdmin();
  const [places, people] = await Promise.all([
    listClientPlaces(supabase),
    listClientNames(supabase),
  ]);

  return <NewClientPage places={places} people={people} />;
}

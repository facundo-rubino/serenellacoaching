import { AdvancedPage, getAdminAdvancedData } from "@/features/admin-advanced";
import { requireAdmin } from "@/features/admin-auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Avanzado",
};

export default async function AdvancedRoute() {
  const { supabase } = await requireAdmin({ requireOwner: true });
  return <AdvancedPage data={await getAdminAdvancedData(supabase)} />;
}

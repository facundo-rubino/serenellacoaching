import { HomePage } from "@/features/admin-home";
import { requireAdmin } from "@/lib/admin/auth";
import { getHomeData } from "@/lib/admin/dashboard";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Inicio",
};

export default async function AdminHomeRoute() {
  const { profile, supabase } = await requireAdmin();
  const data = await getHomeData(supabase);

  return <HomePage name={profile.display_name} {...data} />;
}

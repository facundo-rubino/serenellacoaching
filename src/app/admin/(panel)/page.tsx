import { requireAdmin } from "@/features/admin-auth";
import { getHomeData, HomePage } from "@/features/admin-home";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Inicio",
};

export default async function AdminHomeRoute() {
  const { profile, supabase } = await requireAdmin();
  const data = await getHomeData(supabase);

  return <HomePage name={profile.display_name} {...data} />;
}

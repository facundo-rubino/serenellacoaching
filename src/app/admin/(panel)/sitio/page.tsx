import { requireAdmin } from "@/features/admin-auth";
import { getAdminSiteData, SitePage } from "@/features/admin-site";
import { whatsappConfigured } from "@/lib/whatsapp/cloud";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Mi sitio",
};

export default async function SiteRoute() {
  const { supabase, isOwner } = await requireAdmin();
  const data = await getAdminSiteData(supabase);

  return <SitePage data={data} isOwner={isOwner} whatsappConnected={whatsappConfigured()} />;
}

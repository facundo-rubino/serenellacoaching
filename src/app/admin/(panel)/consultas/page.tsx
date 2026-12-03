import { requireAdmin } from "@/features/admin-auth";
import { InquiriesPage, listInquiries } from "@/features/admin-inquiries";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Consultas",
};

export default async function InquiriesRoute() {
  const { supabase } = await requireAdmin();
  return <InquiriesPage inquiries={await listInquiries(supabase)} />;
}

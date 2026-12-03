import { AdminShell } from "@/features/admin-shell";
import { requireAdmin } from "@/lib/admin/auth";

export default async function AdminPanelLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { isOwner } = await requireAdmin();

  return <AdminShell isOwner={isOwner}>{children}</AdminShell>;
}

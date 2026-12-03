import type { Metadata } from "next";
import { MorePage } from "@/features/admin-shell";
import { signOutAdminAction } from "@/lib/admin/actions";
import { requireAdmin } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Más" };

export default async function MoreRoute() {
  const { profile, isOwner } = await requireAdmin();

  return (
    <MorePage
      isOwner={isOwner}
      name={profile.display_name}
      email={profile.email}
      signOutAction={signOutAdminAction}
    />
  );
}

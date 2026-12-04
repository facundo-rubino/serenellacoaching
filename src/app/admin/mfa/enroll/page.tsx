import { MfaEnrollPage, requireAdmin } from "@/features/admin-auth";

export const metadata = {
  title: "Protegé tu panel",
};

export const dynamic = "force-dynamic";

export default async function MfaEnrollRoute() {
  await requireAdmin({ requireMfa: false });
  return <MfaEnrollPage />;
}

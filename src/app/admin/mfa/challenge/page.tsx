import { MfaChallengePage, requireAdmin } from "@/features/admin-auth";

export const metadata = {
  title: "Código de seguridad",
};

export const dynamic = "force-dynamic";

export default async function MfaChallengeRoute() {
  await requireAdmin({ requireMfa: false });
  return <MfaChallengePage />;
}

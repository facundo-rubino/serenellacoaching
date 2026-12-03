import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getIntake, IntakePage } from "@/features/intake";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tu ficha",
  robots: { index: false, follow: false },
};

export default async function IntakeRoute({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const intake = await getIntake(token);
  if (!intake) notFound();

  return <IntakePage intake={intake} token={token} />;
}

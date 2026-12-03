import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSurvey, SurveyPage } from "@/features/survey";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "¿Cómo te sentiste?",
  robots: { index: false, follow: false },
};

export default async function SurveyRoute({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const survey = await getSurvey(token);
  if (!survey) notFound();

  return <SurveyPage survey={survey} token={token} />;
}

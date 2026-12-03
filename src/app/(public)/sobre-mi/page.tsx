import type { Metadata } from "next";
import { AboutPage } from "@/features/about";
import { getAbout, getPage } from "@/features/content";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPage("about");
  return { title: page.seoTitle ?? page.title, description: page.seoDescription };
}

export default async function AboutRoute() {
  const [about, page] = await Promise.all([getAbout(), getPage("about")]);
  return <AboutPage about={about} section={page.sections.main} />;
}

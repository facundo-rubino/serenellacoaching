import type { Metadata } from "next";
import { ContentListingPage, getContentList, getPage } from "@/features/content";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPage("courses");
  return { title: page.seoTitle ?? page.title, description: page.seoDescription };
}

export default async function CoursesPage() {
  const [page, items] = await Promise.all([getPage("courses"), getContentList("course")]);
  const hero = page.sections.listing_hero;

  return (
    <ContentListingPage
      eyebrow={hero?.eyebrow ?? "Cursos"}
      title={hero?.title ?? "Formaciones"}
      accent={hero?.accent ?? "disponibles"}
      intro={
        hero?.body ??
        "Cursos actuales y estructura preparada para ampliar cada formación con programa, fechas y modalidad."
      }
      items={items}
    />
  );
}

import type { Metadata } from "next";
import { ContentListingPage, getContentList, getPage } from "@/features/content";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPage("therapies");
  return { title: page.seoTitle ?? page.title, description: page.seoDescription };
}

export default async function TherapiesPage() {
  const [page, items] = await Promise.all([getPage("therapies"), getContentList("therapy")]);
  const hero = page.sections.listing_hero;

  return (
    <ContentListingPage
      eyebrow={hero?.eyebrow ?? "Terapias"}
      title={hero?.title ?? "Todas las"}
      accent={hero?.accent ?? "terapias"}
      intro={
        hero?.body ??
        "Un punto de partida para ampliar cada propuesta con más detalle cuando el contenido específico esté listo."
      }
      items={items}
    />
  );
}

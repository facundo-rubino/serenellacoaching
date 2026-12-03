import type { Metadata } from "next";
import { ContactPage } from "@/features/contact";
import { getContactInfo, getPage } from "@/features/content";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPage("contact");
  return { title: page.seoTitle ?? page.title, description: page.seoDescription };
}

export default async function ContactRoute() {
  const [contactInfo, page] = await Promise.all([getContactInfo(), getPage("contact")]);
  return <ContactPage contact={contactInfo} hero={page.sections.listing_hero} />;
}

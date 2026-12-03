import { ContactSection } from "@/features/contact";
import { getAbout, getContactInfo, getContentList, getFaqItems, getPage } from "@/features/content";
import { FaqSection } from "@/features/faq";
import { AboutSection, ContentSection, Hero, ReviewsSection } from "@/features/home";

export default async function HomePage() {
  const [page, therapies, courses, about, faqItems, contactInfo] = await Promise.all([
    getPage("home"),
    getContentList("therapy"),
    getContentList("course"),
    getAbout(),
    getFaqItems(),
    getContactInfo(),
  ]);
  const home = page.sections;

  return (
    <main id="main-content">
      <Hero section={home.hero} />
      <ContentSection
        id="terapias"
        heading={home.therapies_heading}
        fallback={{ eyebrow: "Terapias", title: "Estas son nuestras", accent: "terapias" }}
        items={therapies}
        columns={4}
      />
      <ReviewsSection heading={home.testimonials_heading} />
      <ContentSection
        id="cursos"
        heading={home.courses_heading}
        fallback={{ eyebrow: "Cursos", title: "Nuestros cursos", accent: "más actuales" }}
        items={courses}
        columns={3}
      />
      <AboutSection about={about} heading={home.about_heading} />
      <FaqSection items={faqItems} heading={home.faq_heading} />
      <ContactSection contact={contactInfo} heading={home.contact_heading} />
    </main>
  );
}

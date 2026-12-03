import type { ContactInfo, PageSection } from "@/features/content";
import { InquiryForm } from "@/features/inquiry";
import { SectionHeading } from "@/shared/ui/section-heading";
import styles from "./contact-page.module.scss";
import { ContactSection } from "./contact-section";

type ContactPageProps = {
  contact: ContactInfo;
  hero?: PageSection;
};

export function ContactPage({ contact, hero }: ContactPageProps) {
  return (
    <main id="main-content">
      <section className={styles.hero}>
        <SectionHeading
          eyebrow={hero?.eyebrow ?? "Contacto"}
          title={hero?.title ?? "Coordinemos"}
          accent={hero?.accent ?? "un encuentro"}
          align="left"
          level={1}
        />
        <p>
          {hero?.body ?? "Escribime o completá el formulario para conversar sobre tus intereses."}
        </p>
        <InquiryForm />
      </section>
      <ContactSection contact={contact} compact />
    </main>
  );
}

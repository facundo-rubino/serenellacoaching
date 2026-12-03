import Image from "next/image";
import type { AboutContent, PageSection } from "@/features/content";
import { SectionHeading } from "@/shared/ui/section-heading";
import styles from "./about-page.module.scss";

type AboutPageProps = {
  about: AboutContent;
  section?: PageSection;
};

export function AboutPage({ about, section }: AboutPageProps) {
  return (
    <main id="main-content" className={styles.page}>
      <section className={styles.inner}>
        <SectionHeading
          eyebrow={section?.eyebrow ?? "Sobre mi"}
          title={section?.title ?? "Hola! Me llamo"}
          accent={section?.accent ?? "Serenella"}
          align="left"
          level={1}
        />
        <div className={styles.grid}>
          <div className={styles.image}>
            <Image
              src={about.image}
              alt={about.imageAlt}
              fill
              priority
              sizes="(max-width: 900px) 100vw, 50vw"
            />
          </div>
          <div className={styles.copy}>
            {about.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

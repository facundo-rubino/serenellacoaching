import Image from "next/image";
import Link from "next/link";
import type { AboutContent, PageSection } from "@/features/content";
import { routes } from "@/shared/lib/routes";
import { SectionHeading } from "@/shared/ui/section-heading";
import styles from "./home.module.scss";

type AboutSectionProps = {
  about: AboutContent;
  heading?: PageSection;
};

export function AboutSection({ about, heading }: AboutSectionProps) {
  return (
    <section id="sobre-mi" className={styles.about}>
      <div className={styles.aboutInner}>
        <SectionHeading
          eyebrow={heading?.eyebrow ?? "Sobre mi"}
          title={heading?.title ?? "Para que me conozcas"}
          accent={heading?.accent ?? "un poco más"}
        />
        <div className={styles.aboutGrid}>
          <div className={styles.aboutImage}>
            <Image
              src={about.image}
              alt={about.imageAlt}
              fill
              sizes="(max-width: 900px) 100vw, 50vw"
            />
          </div>
          <div className={styles.aboutCopy}>
            <h3>{about.title}</h3>
            {about.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <Link href={routes.about}>Conocer más</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

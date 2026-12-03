import { CardGrid, type ContentCard, type PageSection } from "@/features/content";
import { SectionHeading } from "@/shared/ui/section-heading";
import styles from "./home.module.scss";

type ContentSectionProps = {
  id: string;
  heading?: PageSection;
  fallback: { eyebrow: string; title: string; accent: string };
  items: ContentCard[];
  columns: 3 | 4;
};

/** Therapies or courses grid on the home page. */
export function ContentSection({ id, heading, fallback, items, columns }: ContentSectionProps) {
  return (
    <section id={id} className={`${styles.section} ${styles.alt}`}>
      <div className={styles.inner}>
        <SectionHeading
          eyebrow={heading?.eyebrow ?? fallback.eyebrow}
          title={heading?.title ?? fallback.title}
          accent={heading?.accent ?? fallback.accent}
        />
        <CardGrid items={items} columns={columns} />
      </div>
    </section>
  );
}

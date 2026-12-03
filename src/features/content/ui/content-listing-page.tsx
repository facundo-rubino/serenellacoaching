import Link from "next/link";
import type { ContentCard as ContentCardType } from "../model/types";
import { routes } from "@/shared/lib/routes";
import { CardGrid } from "./card-grid";
import { SectionHeading } from "@/shared/ui/section-heading";
import styles from "./content-page.module.scss";

type ContentListingPageProps = {
  eyebrow: string;
  title: string;
  accent: string;
  intro: string;
  items: ContentCardType[];
};

export function ContentListingPage({
  eyebrow,
  title,
  accent,
  intro,
  items,
}: ContentListingPageProps) {
  return (
    <main id="main-content" className={styles.page}>
      <section className={styles.hero}>
        <div>
          <Link className={styles.backLink} href={routes.home}>
            Inicio
          </Link>
          <SectionHeading eyebrow={eyebrow} title={title} accent={accent} align="left" level={1} />
          <p>{intro}</p>
        </div>
      </section>

      <section className={styles.listing}>
        <CardGrid items={items} headingLevel={2} />
      </section>
    </main>
  );
}

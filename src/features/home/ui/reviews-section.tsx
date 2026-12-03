import Link from "next/link";
import type { PageSection } from "@/features/content";
import { GoogleReviewsWidget } from "@/features/reviews";
import { routes } from "@/shared/lib/routes";
import { SectionHeading } from "@/shared/ui/section-heading";
import styles from "./home.module.scss";

export function ReviewsSection({ heading }: { heading?: PageSection }) {
  const widgetRef = process.env.NEXT_PUBLIC_EMBEDSOCIAL_WIDGET_REF?.trim();
  const googleReviewsUrl = process.env.NEXT_PUBLIC_GOOGLE_REVIEWS_URL?.trim();
  const ctaLabel = heading?.ctaLabel ?? "Ver reseñas de Google";

  return (
    <section id="testimonios" className={styles.testimonials}>
      <div className={styles.testimonialOverlay}>
        <div className={styles.inner}>
          <SectionHeading
            eyebrow={heading?.eyebrow ?? "Reseñas"}
            title={heading?.title ?? "Experiencias"}
            accent={heading?.accent ?? "en Google"}
          />
          <div className={styles.testimonialCta}>
            <p>
              {heading?.body ??
                "Conocé las experiencias compartidas por quienes trabajaron con Serenella."}
            </p>
            <div className={styles.testimonialWidget}>
              <GoogleReviewsWidget widgetRef={widgetRef} />
            </div>
            {googleReviewsUrl ? (
              <a
                href={googleReviewsUrl}
                target="_blank"
                rel="noreferrer"
                className={styles.googleReviewsLink}
              >
                {ctaLabel}
              </a>
            ) : (
              <Link
                href={heading?.ctaHref ?? routes.testimonials}
                className={styles.googleReviewsLink}
              >
                {ctaLabel}
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

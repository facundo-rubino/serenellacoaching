"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import styles from "./GoogleReviewsWidget.module.scss";

export type ReviewItem = {
  author: string;
  authorUrl?: string;
  photoUrl?: string;
  rating: number;
  time?: string;
  text: string;
};

const stars = (n: number) => "★".repeat(Math.round(n)) + "☆".repeat(5 - Math.round(n));

// Debe coincidir con los breakpoints de GoogleReviewsWidget.module.scss.
function getPerView() {
  if (window.matchMedia("(max-width: 767px)").matches) return 1;
  if (window.matchMedia("(max-width: 1199px)").matches) return 2;
  return 3;
}

const AUTOPLAY_MS = 10_000;

export function ReviewsCarousel({ reviews }: { reviews: ReviewItem[] }) {
  const n = reviews.length;
  const [per, setPer] = useState(3);
  const [pos, setPos] = useState(n);
  const [animate, setAnimate] = useState(false);
  const [paused, setPaused] = useState(false);
  const busy = useRef(false);
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    const update = () => {
      setPer(getPerView());
      setAnimate(false);
      setPos(n);
    };

    update();
    window.addEventListener("resize", update);

    return () => window.removeEventListener("resize", update);
  }, [n]);

  const looping = n > per;
  // Tres copias: la del medio es la real, las otras permiten el salto invisible.
  const items = looping ? [...reviews, ...reviews, ...reviews] : reviews;
  const start = looping ? pos : 0;

  const goTo = (target: number) => {
    if (busy.current || target === pos) return;
    busy.current = true;
    setAnimate(true);
    setPos(target);
  };
  const go = (dir: 1 | -1) => goTo(pos + dir);

  // Cada cambio de posición reinicia el contador: un click en un punto no se pisa con el autoplay.
  useEffect(() => {
    if (!looping || paused) return;
    const id = setInterval(() => {
      if (!document.hidden) go(1);
    }, AUTOPLAY_MS);

    return () => clearInterval(id);
  });

  const active = ((pos % n) + n) % n;

  const handleTransitionEnd = (e: React.TransitionEvent) => {
    if (e.target !== e.currentTarget) return;
    busy.current = false;

    if (pos >= 2 * n || pos < n) {
      setAnimate(false);
      setPos((p) => (p >= 2 * n ? p - n : p + n));
    }
  };

  return (
    <div
      className={styles.carousel}
      role="region"
      aria-roledescription="carrusel"
      aria-label="Reseñas de Google"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false);
      }}
    >
      <div
        className={styles.viewport}
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current === null || !looping) return;
          const dx = e.changedTouches[0].clientX - touchX.current;

          touchX.current = null;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        }}
      >
        <ul
          className={`${styles.track} ${looping ? "" : styles.static} ${animate ? styles.animate : ""}`}
          style={looping ? { transform: `translateX(calc(${-start} * 100% / var(--per)))` } : undefined}
          onTransitionEnd={looping ? handleTransitionEnd : undefined}
        >
          {items.map((review, i) => {
            const visible = !looping || (i >= start && i < start + per);

            return (
              <li key={i} className={styles.slide} inert={!visible} aria-hidden={!visible}>
                <article className={styles.card}>
                  <div className={styles.author}>
                    {review.photoUrl ? (
                      <Image src={review.photoUrl} alt="" width={48} height={48} className={styles.avatar} />
                    ) : null}
                    <div>
                      <a href={review.authorUrl} target="_blank" rel="noreferrer noopener">
                        {review.author}
                      </a>
                      <span className={styles.meta}>{review.time}</span>
                    </div>
                  </div>
                  <p className={styles.stars} role="img" aria-label={`${review.rating} de 5 estrellas`}>
                    {stars(review.rating)}
                  </p>
                  <p className={styles.text}>{review.text}</p>
                </article>
              </li>
            );
          })}
        </ul>
      </div>
      {looping ? (
        <div className={styles.dots}>
          {reviews.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => goTo(n + i)}
              aria-label={`Ir a la reseña ${i + 1}`}
              aria-current={i === active}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

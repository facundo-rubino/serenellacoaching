import styles from "./page-skeleton.module.scss";

/** Shown while an admin screen loads: soft cards where the content will go (spec 009). */
export function PageSkeleton() {
  return (
    <div className={styles.skeleton} role="status" aria-live="polite">
      <span className={styles.srOnly}>Cargando…</span>
      <div className={styles.title} />
      <div className={styles.row}>
        <div className={styles.button} />
        <div className={styles.button} />
      </div>
      <div className={styles.card} />
      <div className={styles.card} />
      <div className={styles.card} />
    </div>
  );
}

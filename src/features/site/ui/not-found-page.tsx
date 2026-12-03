import Link from "next/link";
import { routes } from "@/shared/lib/routes";
import styles from "./not-found-page.module.scss";

export function NotFoundPage() {
  return (
    <main id="main-content" className={styles.page}>
      <section>
        <p>404</p>
        <h1>Página no encontrada</h1>
        <Link href={routes.home}>Volver al inicio</Link>
      </section>
    </main>
  );
}

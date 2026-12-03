import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { ImportForm } from "./ImportForm";
import styles from "../../../admin.module.scss";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Subir clientes",
};

export default async function ImportClientsPage() {
  await requireAdmin();

  return (
    <section className={styles.dashboardOverview}>
      <header className={styles.adminHeader}>
        <div>
          <h1>Subir clientes desde un archivo</h1>
          <p><Link href="/admin/clientes">← Volver a clientes</Link></p>
        </div>
      </header>
      <ImportForm />
    </section>
  );
}

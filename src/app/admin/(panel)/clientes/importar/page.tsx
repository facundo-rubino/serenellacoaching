import Link from "next/link";
import { requireAdmin } from "@/features/admin-auth";
import { ImportForm } from "@/features/admin-clients";
import { adminUi as ui } from "@/features/admin-shell";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Subir clientes",
};

export default async function ImportClientsRoute() {
  await requireAdmin();

  return (
    <div className={ui.page}>
      <header className={ui.pageHeader}>
        <Link className={ui.backLink} href="/admin/clientes">
          <span aria-hidden="true">←</span> Clientes
        </Link>
        <h1>Subir clientes desde un archivo</h1>
      </header>
      <ImportForm />
    </div>
  );
}

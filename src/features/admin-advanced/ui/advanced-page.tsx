import { adminUi as ui } from "@/features/admin-shell";
import type { AdminAdvancedData } from "../model/types";
import { LinksSection } from "./links-section";
import { MediaLibrary } from "./media-library";
import { PagesSection } from "./pages-section";
import { SiteSettingsForm } from "./site-settings-form";

/** "Avanzado": the technical settings of the site, for the owner only. */
export function AdvancedPage({ data }: { data: AdminAdvancedData }) {
  return (
    <div className={ui.page}>
      <header className={ui.pageHeader}>
        <h1>Avanzado</h1>
        <p>Configuración técnica del sitio. Solo la ve quien administra el sitio.</p>
      </header>

      <SiteSettingsForm site={data.site} />
      <LinksSection
        kind="navigation"
        title="Menú del sitio"
        description="Los enlaces de arriba"
        items={data.navigation}
      />
      <LinksSection
        kind="social"
        title="Redes sociales"
        description="Los íconos del encabezado y del pie"
        items={data.socialLinks}
      />
      <PagesSection pages={data.pages} />
      <MediaLibrary assets={data.mediaAssets} />
    </div>
  );
}

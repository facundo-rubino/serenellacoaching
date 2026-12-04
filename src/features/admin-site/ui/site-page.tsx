import {
  adminUi as ui,
  AdminActionForm,
  AdminSubmitButton,
  FoldCard,
} from "@/features/admin-shell";
import { upsertContentItemAction } from "../actions";
import type { AdminSiteData } from "../model/types";
import { ContactForm } from "./contact-form";
import { ContentItemCard } from "./content-item-card";
import { ContentItemFields } from "./content-item-fields";
import { FaqSection } from "./faq-section";
import { WhatsappSettingsForm } from "./whatsapp-settings-form";

type SitePageProps = {
  data: AdminSiteData;
  isOwner: boolean;
  whatsappConnected: boolean;
};

/** "Mi sitio": what the public site shows, one folded card per topic. */
export function SitePage({ data, isOwner, whatsappConnected }: SitePageProps) {
  return (
    <div className={ui.page}>
      <header className={ui.pageHeader}>
        <h1>Mi sitio</h1>
        <p>Terapias, cursos, preguntas frecuentes y tus datos de contacto.</p>
      </header>

      <FoldCard title="Terapias y cursos" description="Lo que ofrecés y cómo se presenta" open>
        {data.contentItems.map((item) => (
          <ContentItemCard key={item.id} item={item} isOwner={isOwner} />
        ))}
        <FoldCard nested title="+ Agregar terapia o curso" description="Después le sumás el texto">
          <AdminActionForm
            action={upsertContentItemAction}
            className={ui.form}
            successMessage="Agregado"
            resetOnSuccess
          >
            <ContentItemFields position={data.contentItems.length} isOwner={isOwner} />
            <AdminSubmitButton className={ui.buttonPrimary}>Agregar</AdminSubmitButton>
          </AdminActionForm>
        </FoldCard>
      </FoldCard>

      <FaqSection items={data.faqItems} isOwner={isOwner} />
      <ContactForm contact={data.contact} isOwner={isOwner} />
      <WhatsappSettingsForm settings={data.whatsapp} connected={whatsappConnected} />
    </div>
  );
}

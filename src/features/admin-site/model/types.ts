export type Visibility = "draft" | "published";

export type ContactSettingsRow = {
  email: string;
  phone: string;
  address: string;
  map_embed_url: string;
  form_url: string;
};

export type AdminContentBlockRow = {
  id: string;
  item_id: string;
  block_type: "paragraph" | "heading" | "image";
  content: string;
  image_url: string | null;
  image_alt: string | null;
  sort_order: number;
};

export type AdminContentItemRow = {
  id: string;
  type: "therapy" | "course";
  slug: string;
  title: string;
  summary: string;
  meta: string | null;
  image_url: string;
  image_alt: string;
  status: Visibility;
  sort_order: number;
  seo_title: string | null;
  seo_description: string | null;
  blocks: AdminContentBlockRow[];
};

export type AdminFaqRow = {
  id: string;
  question: string;
  answer: string;
  status: Visibility;
  sort_order: number;
};

export type WhatsappSettingsRow = {
  ficha_enabled: boolean;
  encuesta_enabled: boolean;
  acuse_enabled: boolean;
  alerta_enabled: boolean;
  alert_phone: string | null;
};

export type AdminSiteData = {
  contact: ContactSettingsRow | null;
  contentItems: AdminContentItemRow[];
  faqItems: AdminFaqRow[];
  whatsapp: WhatsappSettingsRow | null;
};

export const whatsappAutomations = [
  {
    name: "ficha_enabled",
    label: "Bienvenida con la ficha",
    help: "Cuando cargás un cliente nuevo que todavía no completó su ficha.",
  },
  {
    name: "encuesta_enabled",
    label: "Encuesta después de la sesión",
    help: "Al día siguiente, a las 10 de la mañana.",
  },
  {
    name: "acuse_enabled",
    label: "Respuesta automática a consultas del sitio",
    help: "Avisa que recibiste el mensaje (y por qué curso consultó).",
  },
  {
    name: "alerta_enabled",
    label: "Avisarme si alguien pone 3 estrellas o menos",
    help: "Te llega a tu WhatsApp para que puedas escribirle.",
  },
] as const;

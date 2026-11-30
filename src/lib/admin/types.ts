export type AdminProfile = {
  id: string;
  email: string | null;
  display_name: string | null;
  role: "owner" | "admin" | "editor" | "user";
};

export type SiteSettingsRow = {
  name: string;
  title: string;
  description: string;
  analytics_id: string | null;
  metadata_base: string;
  logo_url: string;
  favicon_url: string;
};

export type ContactSettingsRow = {
  email: string;
  phone: string;
  address: string;
  map_embed_url: string;
  form_url: string;
};

export type AdminLinkRow = {
  id: string;
  label: string;
  href: string;
  status: "draft" | "published";
  sort_order: number;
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
  status: "draft" | "published";
  sort_order: number;
  seo_title: string | null;
  seo_description: string | null;
  blocks: AdminContentBlockRow[];
};

export type AdminFaqRow = {
  id: string;
  question: string;
  answer: string;
  status: "draft" | "published";
  sort_order: number;
};

export type AdminPageSectionRow = {
  id: string;
  page_id: string;
  section_key: string;
  eyebrow: string | null;
  title: string | null;
  accent: string | null;
  body: string | null;
  image_url: string | null;
  image_alt: string | null;
  cta_label: string | null;
  cta_href: string | null;
  status: "draft" | "published";
  sort_order: number;
};

export type AdminPageRow = {
  id: string;
  slug: string;
  title: string;
  seo_title: string | null;
  seo_description: string | null;
  status: "draft" | "published";
  sections: AdminPageSectionRow[];
};

export type AdminMediaAssetRow = {
  id: string;
  bucket: string;
  path: string;
  public_url: string;
  alt: string;
  title: string | null;
  status: "draft" | "published";
  created_at: string;
};

export type AdminSiteData = {
  contact: ContactSettingsRow | null;
  contentItems: AdminContentItemRow[];
  faqItems: AdminFaqRow[];
};

export type AdminAdvancedData = {
  site: SiteSettingsRow | null;
  navigation: AdminLinkRow[];
  socialLinks: AdminLinkRow[];
  pages: AdminPageRow[];
  mediaAssets: AdminMediaAssetRow[];
};

export const referralSources = [
  { value: "recomendacion", label: "Recomendación" },
  { value: "instagram", label: "Instagram" },
  { value: "facebook", label: "Facebook" },
  { value: "google", label: "Google" },
  { value: "sitio_web", label: "Sitio web" },
  { value: "hotmart", label: "Hotmart" },
  { value: "anuncio", label: "Anuncio" },
  { value: "otro", label: "Otro" },
] as const;

// Países más frecuentes primero; el resto se puede escribir con el código de 2 letras al importar.
export const countryOptions = [
  "UY", "AR", "MX", "ES", "US", "CO", "CL", "PE", "EC", "BR", "PY", "BO", "VE", "CR", "DO", "PR", "PA",
  "GT", "CA", "IT", "DE", "FR", "GB", "CH", "BE", "PT", "SE", "FI", "SI", "LU", "AU",
] as const;

export type ClientRow = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  city: string | null;
  area: string | null;
  country: string | null;
  birth_date: string | null;
  referral_source: (typeof referralSources)[number]["value"] | null;
  referred_by: string | null;
  first_visit_date: string | null;
  consent_at: string | null;
  notes: string | null;
  archived_at: string | null;
  intake_token: string;
  intake_completed_at: string | null;
  whatsapp_opt_out: boolean;
  phone_wa: string | null;
  region: string | null;
  acquisition_campaign: string | null;
  marketing_consent_at: string | null;
  marketing_opt_out_at: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
};

export type ClientSessionRow = {
  id: string;
  client_id: string;
  therapy_id: string | null;
  therapy_label: string | null;
  session_date: string;
  modality: "presencial" | "online";
  amount: number | null;
  paid: boolean;
  notes: string | null;
  survey_token: string;
  survey_score: number | null;
  survey_comment: string | null;
  survey_answered_at: string | null;
};

export type WhatsappMessageRow = {
  id: string;
  direction: "in" | "out";
  template: string | null;
  body: string | null;
  status: "received" | "sent" | "delivered" | "read" | "failed";
  error: string | null;
  created_at: string;
};

export type WhatsappSettingsRow = {
  ficha_enabled: boolean;
  encuesta_enabled: boolean;
  acuse_enabled: boolean;
  alerta_enabled: boolean;
  alert_phone: string | null;
};

export type InquiryRow = {
  id: string;
  kind: "contacto" | "curso" | "whatsapp";
  course_label: string | null;
  full_name: string;
  phone: string | null;
  email: string | null;
  message: string | null;
  client_id: string | null;
  handled_at: string | null;
  created_at: string;
};

export type ClientSummaryRow = {
  client_id: string;
  first_visit: string | null;
  last_visit: string | null;
  sessions_count: number;
  days_since_last: number | null;
  purchases_count: number;
  total_usd: number;
  last_purchase: string | null;
  pending_sessions: number;
};

export type ClientPurchaseRow = {
  id: string;
  client_id: string;
  source: "hotmart" | "directo";
  external_id: string | null;
  product_label: string;
  purchased_at: string;
  amount_usd: number | null;
  paid_currency: string | null;
  paid_amount: number | null;
  payment_method: string | null;
  installments: number | null;
  coupon: string | null;
  campaign: string | null;
  session_id: string | null;
  created_at: string;
};

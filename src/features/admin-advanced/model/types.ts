export type Visibility = "draft" | "published";

export type SiteSettingsRow = {
  name: string;
  title: string;
  description: string;
  analytics_id: string | null;
  metadata_base: string;
  logo_url: string;
  favicon_url: string;
};

export type AdminLinkRow = {
  id: string;
  label: string;
  href: string;
  status: Visibility;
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
  status: Visibility;
  sort_order: number;
};

export type AdminPageRow = {
  id: string;
  slug: string;
  title: string;
  seo_title: string | null;
  seo_description: string | null;
  status: Visibility;
  sections: AdminPageSectionRow[];
};

export type AdminMediaAssetRow = {
  id: string;
  bucket: string;
  path: string;
  public_url: string;
  alt: string;
  title: string | null;
  status: Visibility;
  created_at: string;
};

export type AdminAdvancedData = {
  site: SiteSettingsRow | null;
  navigation: AdminLinkRow[];
  socialLinks: AdminLinkRow[];
  pages: AdminPageRow[];
  mediaAssets: AdminMediaAssetRow[];
};

export type LinkKind = "navigation" | "social";

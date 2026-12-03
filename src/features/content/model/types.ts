export type ContentType = "therapy" | "course";

export type ContentBlock = {
  id?: string;
  type: "paragraph" | "heading" | "image";
  content: string;
  image?: string;
  imageAlt?: string;
};

/** A therapy or a course, as shown in cards and detail pages. */
export type ContentCard = {
  id?: string;
  slug: string;
  title: string;
  summary: string;
  description: string[];
  blocks: ContentBlock[];
  image: string;
  imageAlt: string;
  href: string;
  meta?: string;
};

export type FaqItem = {
  id?: string;
  question: string;
  answer: string;
};

export type SocialLink = {
  id?: string;
  label: string;
  href: string;
};

export type ContactInfo = {
  email: string;
  phone: string;
  address: string;
  mapEmbedUrl: string;
  socialLinks: SocialLink[];
};

export type SiteInfo = {
  name: string;
  title: string;
  description: string;
  analyticsId?: string;
  metadataBase: string;
  logoUrl: string;
  faviconUrl: string;
};

export type NavigationItem = {
  id?: string;
  label: string;
  href: string;
};

/** Editable copy of one block of a page (hero, section heading…). Missing fields use the built-in text. */
export type PageSection = {
  eyebrow?: string;
  title?: string;
  accent?: string;
  body?: string;
  image?: string;
  imageAlt?: string;
  ctaLabel?: string;
  ctaHref?: string;
};

export type PageKey = "home" | "therapies" | "courses" | "about" | "contact";

export type PageContent = {
  title: string;
  seoTitle?: string;
  seoDescription?: string;
  sections: Record<string, PageSection>;
};

export type AboutContent = {
  title: string;
  image: string;
  imageAlt: string;
  paragraphs: string[];
};

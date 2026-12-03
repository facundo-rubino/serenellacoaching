import "server-only";

import type { Metadata } from "next";
import { getSiteInfo } from "@/features/content";

/** Default <head> metadata for every page, from the site settings. */
export async function getSiteMetadata(): Promise<Metadata> {
  const site = await getSiteInfo();

  return {
    metadataBase: new URL(site.metadataBase),
    title: {
      default: site.title,
      template: `%s | ${site.name}`,
    },
    description: site.description,
    icons: {
      icon: site.faviconUrl,
      shortcut: site.faviconUrl,
      apple: site.logoUrl,
    },
    openGraph: {
      type: "website",
      locale: "es_UY",
      siteName: site.name,
      title: site.title,
      description: site.description,
      images: [{ url: "/assets/img/hero-bg.jpg", alt: site.name }],
    },
    twitter: {
      card: "summary_large_image",
      title: site.title,
      description: site.description,
      images: ["/assets/img/hero-bg.jpg"],
    },
  };
}

export async function getAnalyticsId() {
  const site = await getSiteInfo();
  return site.analyticsId;
}

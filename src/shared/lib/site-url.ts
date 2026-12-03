/** Public base URL, used for absolute links in emails, the sitemap and robots.txt. */
export function getSiteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL || "https://serenellacoaching.com";
}

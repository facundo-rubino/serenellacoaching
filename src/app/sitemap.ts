import type { MetadataRoute } from "next";
import { getContentList } from "@/features/content";
import { routes } from "@/shared/lib/routes";
import { getSiteUrl } from "@/shared/lib/site-url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const [therapies, courses] = await Promise.all([
    getContentList("therapy"),
    getContentList("course"),
  ]);
  const updatedAt = new Date();
  const paths = [
    routes.home,
    routes.therapies,
    routes.courses,
    routes.about,
    routes.contact,
    ...therapies.map((therapy) => therapy.href),
    ...courses.map((course) => course.href),
  ];

  return paths.map((path) => ({
    url: new URL(path, siteUrl).toString(),
    lastModified: updatedAt,
    changeFrequency: path === routes.home ? "weekly" : "monthly",
    priority: path === routes.home ? 1 : path.split("/").filter(Boolean).length === 1 ? 0.8 : 0.7,
  }));
}

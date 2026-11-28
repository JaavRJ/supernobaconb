import type { MetadataRoute } from "next";
import { getPublicPages, type PublicPage } from "@/lib/seo/public-pages";
import { absoluteUrl } from "@/lib/site-url";

const PRIORITY: Record<PublicPage["kind"], number> = {
  section: 0.8,
  book: 0.9,
  work: 0.8,
  part: 0.6,
  writing: 0.6,
  diary: 0.5,
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = await getPublicPages();
  return [
    { url: absoluteUrl("/"), priority: 1 },
    ...pages
      .filter((p) => p.path !== "/")
      .map((p) => ({
        url: absoluteUrl(p.path),
        ...(p.date ? { lastModified: p.date } : {}),
        priority: PRIORITY[p.kind],
      })),
  ];
}

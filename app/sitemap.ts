import type { MetadataRoute } from "next";
import { projects } from "@/lib/portfolio";
import { publicSiteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!publicSiteUrl) return [];
  return [
    { url: publicSiteUrl },
    ...projects.map(({ slug }) => ({ url: `${publicSiteUrl}/projects/${slug}` })),
  ];
}

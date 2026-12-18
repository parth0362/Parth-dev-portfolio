import type { MetadataRoute } from "next";
import { publicSiteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return publicSiteUrl
    ? {
        rules: { userAgent: "*", allow: "/", disallow: "/api/" },
        sitemap: `${publicSiteUrl}/sitemap.xml`,
      }
    : { rules: { userAgent: "*", disallow: "/" } };
}

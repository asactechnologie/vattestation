import type { MetadataRoute } from "next"

import { SITE_URL } from "@/lib/seo"

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date()

  return [
    { url: SITE_URL, lastModified, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE_URL}/verifier-niu`, lastModified, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/help`, lastModified, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/security`, lastModified, changeFrequency: "yearly", priority: 0.6 },
  ]
}

import type { MetadataRoute } from "next";
import { getNeighbourhoods } from "@/lib/neighbourhoods";
import { slugify } from "@/lib/neighbourhoodTypes";
import { SEED_AREAS } from "@/lib/seedAreas";
import { SITE_URL } from "@/lib/site";

// Rebuilt at most once an hour so new areas get listed.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let areas: { slug: string; lastReviewAt: string | null }[];
  try {
    areas = await getNeighbourhoods();
  } catch {
    // Without the database, still list the seed areas.
    areas = SEED_AREAS.map((a) => ({ slug: slugify(a.name, a.lga), lastReviewAt: null }));
  }

  return [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/neighbourhood`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/form`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    ...areas.map((a) => ({
      url: `${SITE_URL}/neighbourhood/${a.slug}`,
      lastModified: a.lastReviewAt ? new Date(a.lastReviewAt) : undefined,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}

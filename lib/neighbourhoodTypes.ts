// Shared types and constants for neighbourhood scores. Safe to import from
// client components (no database code here).

export const SCORE_KEYS = [
  "power",
  "security",
  "flooding",
  "roads",
  "transport",
  "market",
  "network",
] as const;

export type ScoreKey = (typeof SCORE_KEYS)[number];
export type NeighbourhoodScores = Record<ScoreKey, number>;

export const CARRIERS = [
  { key: "mtn", label: "MTN" },
  { key: "airtel", label: "Airtel" },
  { key: "glo", label: "Glo" },
  { key: "mobile9", label: "9mobile" },
] as const;
export type CarrierKey = (typeof CARRIERS)[number]["key"];

import type { AccessInfo } from "@/lib/placeCategories";

export interface NeighbourhoodSummary {
  slug: string;
  name: string;
  lga: string;
  /** Null for a listed area that nobody has reviewed yet. */
  scores: NeighbourhoodScores | null;
  overall: number | null;
  /** Average rating per carrier, or null where nobody rated it. */
  carriers: Record<CarrierKey, number | null>;
  bestCarrier: string | null;
  /** Residents' average emergency access rating (newer reviews only). */
  emergencyRating: number | null;
  /** Emergency access and amenities from OpenStreetMap + Mapbox, if computed. */
  access: AccessInfo | null;
  reviews: number;
  /** Change in overall score: last 30 days vs. everything before. Null if not enough data. */
  trend: number | null;
  /** Average [lng, lat] of reviews that came with a location, if any. */
  center: [number, number] | null;
  lastReviewAt: string | null;
}

export interface ReviewComment {
  id: string;
  comment: string;
  street: string;
  tenureYears: string;
  transportCostRange: string;
  createdAt: string;
}

export interface NeighbourhoodDetail extends NeighbourhoodSummary {
  comments: ReviewComment[];
}

/** Below this many reviews a neighbourhood's scores are shown as provisional. */
export const MIN_RELIABLE_REVIEWS = 3;

export function slugify(estate: string, lga: string): string {
  return `${estate} ${lga}`
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

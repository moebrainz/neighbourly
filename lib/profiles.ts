import type { NeighbourhoodSummary } from "@/lib/neighbourhoodTypes";

// "Best for" views: each one weights the categories that matter most to a
// kind of visitor. Client-safe.

export type FactorKey =
  | "power"
  | "security"
  | "flooding"
  | "roads"
  | "transport"
  | "market"
  | "network"
  | "emergency"
  | "amenities";

export type ProfileId = "relocating" | "buying" | "business";

export interface Profile {
  id: ProfileId;
  label: string;
  icon: string;
  blurb: string;
  weights: Partial<Record<FactorKey, number>>;
}

export const PROFILES: Profile[] = [
  {
    id: "relocating",
    label: "Relocating",
    icon: "📦",
    blurb: "Moving or renting: everyday safety, power, getting around and staying connected.",
    weights: {
      security: 0.2,
      power: 0.2,
      transport: 0.15,
      network: 0.1,
      flooding: 0.1,
      emergency: 0.1,
      market: 0.1,
      roads: 0.05,
    },
  },
  {
    id: "buying",
    label: "Buying a home",
    icon: "🏡",
    blurb: "Long-term: flood risk, security, roads, power and how fast help can reach you.",
    weights: {
      flooding: 0.25,
      security: 0.2,
      emergency: 0.15,
      roads: 0.15,
      power: 0.15,
      amenities: 0.1,
    },
  },
  {
    id: "business",
    label: "Business location",
    icon: "🏪",
    blurb: "Customers and operations: transport, network, power, nearby amenities and foot traffic.",
    weights: {
      transport: 0.2,
      network: 0.2,
      power: 0.2,
      amenities: 0.15,
      market: 0.1,
      roads: 0.1,
      security: 0.05,
    },
  },
];

export const getProfile = (id: string | null | undefined) =>
  PROFILES.find((p) => p.id === id) ?? null;

/** The value of one factor for a neighbourhood, or null if there's no data. */
export function factorValue(n: NeighbourhoodSummary, key: FactorKey): number | null {
  if (key === "emergency") return n.access?.emergencyScore ?? n.emergencyRating ?? null;
  if (key === "amenities") return n.access?.amenityScore ?? null;
  return n.scores?.[key] ?? null;
}

/**
 * Weighted 1–5 score for a profile. Factors with no data are left out and the
 * remaining weights scaled up, so an area isn't punished for missing data.
 * Null if the area has no resident reviews (one or two map-derived factors
 * alone would make an unreviewed area look better or worse than it is).
 */
export function profileScore(
  n: NeighbourhoodSummary,
  profile: Profile,
): number | null {
  if (!n.scores) return null;
  let total = 0;
  let weight = 0;
  for (const [key, w] of Object.entries(profile.weights)) {
    const v = factorValue(n, key as FactorKey);
    if (v == null || !w) continue;
    total += v * w;
    weight += w;
  }
  return weight ? Math.round((total / weight) * 10) / 10 : n.overall;
}

// Numbers and labels for the home page, worked out from the live
// neighbourhood list so nothing on the page is typed in by hand. Client-safe.

import {
  CARRIERS,
  MIN_RELIABLE_REVIEWS,
  SCORE_KEYS,
  type NeighbourhoodSummary,
  type ScoreKey,
} from "@/lib/neighbourhoodTypes";
import type { IconName } from "@/components/explore/Icon";

export const SCORE_LABEL: Record<ScoreKey, string> = {
  power: "Power",
  security: "Safety",
  flooding: "Flood safety",
  roads: "Roads",
  transport: "Transport",
  market: "Markets",
  network: "Network",
};

export const SCORE_ICON: Record<ScoreKey, IconName> = {
  power: "zap",
  security: "shield",
  flooding: "droplets",
  roads: "route",
  transport: "bus",
  market: "shopping-basket",
  network: "signal",
};

/** Things scored: the resident ratings plus emergency access and amenities from map data. */
export const MAP_SCORES = 2;
export const THINGS_SCORED = SCORE_KEYS.length + MAP_SCORES;

export type Tone = "good" | "ok" | "bad";
export const tone = (v: number): Tone => (v >= 4 ? "good" : v >= 3 ? "ok" : "bad");
export const toneWord = (v: number) => (v >= 4 ? "Good" : v >= 3 ? "Fair" : "Poor");

export type Confidence = { key: "none" | "early" | "established"; label: string };
/** Same rule as the explore page: fewer than MIN_RELIABLE_REVIEWS reviews is an early signal. */
export function confidence(n: NeighbourhoodSummary): Confidence {
  if (n.reviews === 0) return { key: "none", label: "Not reviewed yet" };
  if (n.reviews < MIN_RELIABLE_REVIEWS) return { key: "early", label: "Early signal" };
  return { key: "established", label: "Established" };
}

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
export const f1 = (v: number) => v.toFixed(1);
/** Area names as stored can start lower case (e.g. "ikorodu"). */
export const displayName = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);
export const centreOf = (n: NeighbourhoodSummary) => n.center ?? n.access?.center ?? null;

export function formatDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" });
}

/** The two strongest categories and the weakest, for a short summary. */
export function keyIndicators(n: NeighbourhoodSummary): [ScoreKey, number][] {
  if (!n.scores) return [];
  const sorted = SCORE_KEYS.map((k) => [k, n.scores![k]] as [ScoreKey, number]).sort((a, b) => b[1] - a[1]);
  return [sorted[0], sorted[1], sorted[sorted.length - 1]];
}

export interface HomeData {
  all: NeighbourhoodSummary[];
  /** Reviewed areas, best overall first. */
  reviewed: NeighbourhoodSummary[];
  listedOnly: NeighbourhoodSummary[];
  featured: NeighbourhoodSummary | null;
  totalReviews: number;
  lgaCount: number;
  lastReviewAt: string | null;
  lastMapDataAt: string | null;
  /** Per LGA: areas listed and how many of them have reviews, most reviewed first. */
  byLga: { lga: string; listed: number; reviewed: number }[];
  carriers: string[];
}

export function homeData(all: NeighbourhoodSummary[]): HomeData {
  const reviewed = all.filter((n) => n.overall != null).sort((a, b) => b.overall! - a.overall!);
  const lgas = new Map<string, { listed: number; reviewed: number }>();
  for (const n of all) {
    const row = lgas.get(n.lga) ?? { listed: 0, reviewed: 0 };
    row.listed++;
    if (n.reviews > 0) row.reviewed++;
    lgas.set(n.lga, row);
  }
  const latest = (xs: (string | null | undefined)[]) =>
    xs.filter((x): x is string => !!x).sort().pop() ?? null;
  return {
    all,
    reviewed,
    listedOnly: all.filter((n) => n.overall == null),
    featured: reviewed[0] ?? null,
    totalReviews: all.reduce((s, n) => s + n.reviews, 0),
    lgaCount: lgas.size,
    lastReviewAt: latest(all.map((n) => n.lastReviewAt)),
    lastMapDataAt: latest(all.map((n) => n.access?.computedAt)),
    byLga: Array.from(lgas.entries())
      .map(([lga, v]) => ({ lga, ...v }))
      .sort((a, b) => b.reviewed - a.reviewed || b.listed - a.listed || a.lga.localeCompare(b.lga)),
    carriers: CARRIERS.map((c) => c.label),
  };
}

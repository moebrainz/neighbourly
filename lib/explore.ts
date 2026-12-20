// Score helpers for the explore page. Client-safe.
//
// Scores are 1–5 and 5 is always best. For flooding that means 5 = "never
// floods" (the review form's wording), so the page calls it "Flood safety".

import type { IconName } from "@/components/explore/Icon";
import {
  CARRIERS,
  MIN_RELIABLE_REVIEWS,
  POWER_BANDS,
  type NeighbourhoodSummary,
} from "@/lib/neighbourhoodTypes";
import { factorValue, profileScore, type FactorKey, type Profile } from "@/lib/profiles";

export type Area = NeighbourhoodSummary;

export interface Category {
  key: FactorKey;
  label: string;
  short: string;
  icon: IconName;
  /** "res" = rated by residents (part of Overall), "map" = OpenStreetMap + Mapbox. */
  source: "res" | "map";
  good: string;
  poor: string;
}

export const CATEGORIES: Category[] = [
  { key: "power", label: "Power", short: "Power", icon: "zap", source: "res", good: "Steady supply", poor: "Frequent outages" },
  { key: "security", label: "Security", short: "Security", icon: "shield", source: "res", good: "Feels safe", poor: "Safety concerns" },
  { key: "flooding", label: "Flood safety", short: "Flood", icon: "droplets", source: "res", good: "Rarely floods", poor: "Floods often" },
  { key: "roads", label: "Roads", short: "Roads", icon: "route", source: "res", good: "Good roads", poor: "Poor roads" },
  { key: "transport", label: "Transport", short: "Transp.", icon: "bus", source: "res", good: "Easy to get around", poor: "Hard to get around" },
  { key: "market", label: "Markets", short: "Markets", icon: "shopping-basket", source: "res", good: "Markets close by", poor: "Markets far away" },
  { key: "network", label: "Network", short: "Network", icon: "signal", source: "res", good: "Strong signal", poor: "Weak signal" },
  { key: "emergency", label: "Emergency access", short: "Emerg.", icon: "ambulance", source: "map", good: "Help is close", poor: "Help is far" },
  { key: "amenities", label: "Amenities", short: "Amen.", icon: "building-2", source: "map", good: "Plenty nearby", poor: "Few nearby" },
];

export const value = (n: Area, key: FactorKey): number | null => factorValue(n, key);

/** Overall, or the weighted score for the chosen intent. */
export const intentScore = (n: Area, profile: Profile | null): number | null =>
  profile ? profileScore(n, profile) : n.overall;

export type Band = "good" | "fair" | "poor" | "none";
export const band = (v: number | null): Band =>
  v == null ? "none" : v >= 4 ? "good" : v >= 3 ? "fair" : "poor";
export const BAND_COLOR: Record<Band, string> = {
  good: "#57B12D",
  fair: "#D9AE1A",
  poor: "#D64545",
  none: "#B5B5B5",
};

export const interpret = (c: Category, v: number | null): string =>
  v == null ? "No data yet" : v >= 4 ? c.good : v >= 3 ? "Average" : c.poor;

export type Confidence = "none" | "low" | "ok";
export const confidence = (n: Area): Confidence =>
  n.reviews === 0 ? "none" : n.reviews < MIN_RELIABLE_REVIEWS ? "low" : "ok";
export const confidenceLabel = (n: Area): string =>
  n.reviews === 0
    ? "No reviews yet"
    : n.reviews < MIN_RELIABLE_REVIEWS
      ? `Early signal · ${n.reviews} review${n.reviews === 1 ? "" : "s"}`
      : `${n.reviews} reviews`;

/** Carriers tied for the highest average rating in the area (empty when nobody rated one). */
export function bestNetworks(n: Area): string[] {
  const rated: { label: string; v: number }[] = [];
  for (const c of CARRIERS) {
    const v = n.carriers?.[c.key];
    if (v != null) rated.push({ label: c.label, v });
  }
  if (!rated.length) return [];
  const top = Math.max(...rated.map((c) => c.v));
  return rated.filter((c) => c.v === top).map((c) => c.label);
}

/**
 * Tariff band(s) residents reported, most picked first: "Band A", or
 * "Band A (2) · B (1)" when reviewers differ. Null when nobody said.
 */
export function powerBandText(n: Area): string | null {
  const counts = POWER_BANDS.map((b) => ({ key: b.key, c: n.powerBands?.[b.key] ?? 0 }))
    .filter((b) => b.c > 0)
    .sort((a, b) => b.c - a.c);
  if (!counts.length) return null;
  if (counts.length === 1) return `Band ${counts[0].key}`;
  return "Band " + counts.map((b) => `${b.key} (${b.c})`).join(" · ");
}

export const fmt = (v: number | null) => (v == null ? "–" : v.toFixed(1));

/** Names are stored as residents typed them ("ikorodu"), so tidy for display. */
export const displayName = (s: string) =>
  s.replace(/(^|[\s-])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());

export const areaCenter = (n: Area): [number, number] | null =>
  n.center ?? n.access?.center ?? null;

const avg = (vals: (number | null)[]): number | null => {
  const v = vals.filter((x): x is number => x != null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
};

export type SortId = "rated" | "flood" | "infra" | "access" | "reviews" | "az";
export const SORTS: { id: SortId; label: string; hint?: string }[] = [
  { id: "rated", label: "Highest rated" },
  { id: "flood", label: "Lowest flood risk", hint: "Highest flood safety score" },
  { id: "infra", label: "Best infrastructure", hint: "Average of power and roads" },
  { id: "access", label: "Best accessibility", hint: "Average of transport and emergency access" },
  { id: "reviews", label: "Most reviewed" },
  { id: "az", label: "Alphabetical" },
];

export function sortKey(n: Area, sort: SortId, profile: Profile | null): number | null {
  switch (sort) {
    case "rated": return intentScore(n, profile);
    case "flood": return value(n, "flooding");
    case "infra": return n.scores ? avg([value(n, "power"), value(n, "roads")]) : null;
    case "access": return n.scores ? avg([value(n, "transport"), value(n, "emergency")]) : null;
    case "reviews": return n.reviews;
    default: return null;
  }
}

export function sortAreas(list: Area[], sort: SortId, profile: Profile | null): Area[] {
  return [...list].sort((a, b) => {
    if (sort === "az") return displayName(a.name).localeCompare(displayName(b.name));
    // Areas with no value go last, then alphabetical.
    const d = (sortKey(b, sort, profile) ?? -1) - (sortKey(a, sort, profile) ?? -1);
    return d || displayName(a.name).localeCompare(displayName(b.name));
  });
}

export type FloodFilter = "any" | "low" | "moderate" | "high";
export const FLOOD_FILTERS: { id: FloodFilter; label: string }[] = [
  { id: "any", label: "Any" },
  { id: "low", label: "Low (4+)" },
  { id: "moderate", label: "Moderate (3–3.9)" },
  { id: "high", label: "High (under 3)" },
];

export interface Filters {
  lga: string;
  minRating: number;
  flood: FloodFilter;
  reviewedOnly: boolean;
  query: string;
}
export const NO_FILTERS: Filters = { lga: "", minRating: 0, flood: "any", reviewedOnly: false, query: "" };

export function matches(n: Area, f: Filters, profile: Profile | null): boolean {
  const q = f.query.trim().toLowerCase();
  if (q && !n.name.toLowerCase().includes(q) && !n.lga.toLowerCase().includes(q)) return false;
  if (f.lga && n.lga !== f.lga) return false;
  if (f.reviewedOnly && n.reviews === 0) return false;
  if (f.minRating) {
    const s = intentScore(n, profile);
    if (s == null || s < f.minRating) return false;
  }
  if (f.flood !== "any") {
    const v = value(n, "flooding");
    if (v == null) return false;
    if (f.flood === "low" && v < 4) return false;
    if (f.flood === "moderate" && (v < 3 || v >= 4)) return false;
    if (f.flood === "high" && v >= 3) return false;
  }
  return true;
}

export const reviewFormUrl = (n: Area) =>
  `/form?estate=${encodeURIComponent(n.name)}&lga=${encodeURIComponent(n.lga)}`;

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

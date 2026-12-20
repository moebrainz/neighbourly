import connectToDatabase from "@/lib/mongodb";
import Review from "@/models/Review";
import { ensureAccess, getCachedAccess } from "@/lib/access";
import { SEED_AREAS } from "@/lib/seedAreas";
import type { PipelineStage } from "mongoose";

import {
  CARRIERS,
  POWER_BANDS,
  SCORE_KEYS,
  slugify,
  type CarrierKey,
  type NeighbourhoodDetail,
  type NeighbourhoodScores,
  type NeighbourhoodSummary,
  type PowerBand,
} from "@/lib/neighbourhoodTypes";

export * from "@/lib/neighbourhoodTypes";

const round1 = (n: number) => Math.round(n * 10) / 10;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface GroupRow {
  _id: { estate: string; lga: string };
  name: string;
  reviews: number;
  power: number;
  security: number;
  flooding: number;
  roads: number;
  transport: number;
  market: number;
  emergency: number | null;
  mtn: number | null;
  airtel: number | null;
  glo: number | null;
  mobile9: number | null;
  bandA?: number;
  bandB?: number;
  bandC?: number;
  bandD?: number;
  recentOverall: number | null;
  olderOverall: number | null;
  lng: number | null;
  lat: number | null;
  lastReviewAt: Date;
}

// Overall rating of a single review, before grouping: the six required
// ratings plus that reviewer's best network rating.
const reviewOverallExpr = {
  $divide: [
    {
      $add: [
        "$power",
        "$security",
        "$flooding",
        "$roads",
        "$transport",
        "$marketAccess",
        { $max: ["$mtn", "$airtel", "$glo", "$mobile9"] },
      ],
    },
    7,
  ],
};

// Averages a carrier rating, ignoring reviews that left it at 0 (not rated).
const carrierAvg = (field: string) => ({
  $avg: { $cond: [{ $gt: [`$${field}`, 0] }, `$${field}`, null] },
});

// Counts the reviews in a group that picked this tariff band.
const bandCount = (band: PowerBand) => ({
  $sum: { $cond: [{ $eq: ["$powerBand", band] }, 1, 0] },
});

/** The MongoDB pipeline that turns raw reviews into one row per neighbourhood. */
export function buildPipeline(
  match: Record<string, unknown>,
  now = new Date(),
): PipelineStage[] {
  const cutoff = new Date(now.getTime() - 30 * DAY_MS);
  const isRecent = { $gte: ["$createdAt", cutoff] };
  return [
    { $match: match },
    { $sort: { createdAt: -1 } },
    {
      $group: {
        // Group case-insensitively so "Lekki Phase 1" and "lekki phase 1 "
        // count as the same place.
        _id: { estate: { $toLower: { $trim: { input: "$estate" } } }, lga: "$lga" },
        name: { $first: { $trim: { input: "$estate" } } },
        reviews: { $sum: 1 },
        power: { $avg: "$power" },
        security: { $avg: "$security" },
        flooding: { $avg: "$flooding" },
        roads: { $avg: "$roads" },
        transport: { $avg: "$transport" },
        market: { $avg: "$marketAccess" },
        emergency: { $avg: "$emergency" },
        mtn: carrierAvg("mtn"),
        airtel: carrierAvg("airtel"),
        glo: carrierAvg("glo"),
        mobile9: carrierAvg("mobile9"),
        bandA: bandCount("A"),
        bandB: bandCount("B"),
        bandC: bandCount("C"),
        bandD: bandCount("D"),
        recentOverall: { $avg: { $cond: [isRecent, reviewOverallExpr, null] } },
        olderOverall: { $avg: { $cond: [isRecent, null, reviewOverallExpr] } },
        lng: { $avg: { $arrayElemAt: ["$location.coordinates", 0] } },
        lat: { $avg: { $arrayElemAt: ["$location.coordinates", 1] } },
        lastReviewAt: { $max: "$createdAt" },
      },
    },
  ];
}

async function aggregate(match: Record<string, unknown> = {}) {
  await connectToDatabase();
  const rows: GroupRow[] = await Review.aggregate(buildPipeline(match));
  return rows.map(toSummary);
}

export function toSummary(row: GroupRow): NeighbourhoodSummary {
  const carriers = {} as Record<CarrierKey, number | null>;
  let best: { label: string; value: number } | null = null;
  for (const c of CARRIERS) {
    const v = row[c.key];
    carriers[c.key] = v == null ? null : round1(v);
    if (v != null && (!best || v > best.value)) best = { label: c.label, value: v };
  }

  const scores: NeighbourhoodScores = {
    power: round1(row.power),
    security: round1(row.security),
    flooding: round1(row.flooding),
    roads: round1(row.roads),
    transport: round1(row.transport),
    market: round1(row.market),
    // The network score is the best carrier in the area: people can choose
    // which SIM to use, so what matters is whether *any* network works well.
    network: best ? round1(best.value) : 0,
  };

  const values = SCORE_KEYS.map((k) => scores[k]);
  const overall = round1(values.reduce((a, b) => a + b, 0) / values.length);

  const trend =
    row.recentOverall != null && row.olderOverall != null
      ? round1(row.recentOverall - row.olderOverall)
      : null;

  return {
    slug: slugify(row._id.estate, row._id.lga),
    name: row.name,
    lga: row._id.lga,
    scores,
    overall,
    carriers,
    bestCarrier: best?.label ?? null,
    powerBands: Object.fromEntries(
      POWER_BANDS.map((b) => [b.key, row[`band${b.key}`] ?? 0]),
    ) as Record<PowerBand, number>,
    emergencyRating: row.emergency == null ? null : round1(row.emergency),
    access: null,
    reviews: row.reviews,
    trend,
    center: row.lng != null && row.lat != null ? [row.lng, row.lat] : null,
    lastReviewAt: new Date(row.lastReviewAt).toISOString(),
  };
}

/** A listed area that has no reviews yet. */
function emptySummary(seed: (typeof SEED_AREAS)[number]): NeighbourhoodSummary {
  return {
    slug: slugify(seed.name, seed.lga),
    name: seed.name,
    lga: seed.lga,
    scores: null,
    overall: null,
    carriers: { mtn: null, airtel: null, glo: null, mobile9: null },
    bestCarrier: null,
    emergencyRating: null,
    access: null,
    reviews: 0,
    trend: null,
    center: seed.center,
    lastReviewAt: null,
  };
}

/**
 * Adds the seed areas to the reviewed ones. A seed that already has reviews
 * keeps its review data and only lends its map position if reviews had none.
 */
export function withSeeds(reviewed: NeighbourhoodSummary[]): NeighbourhoodSummary[] {
  const bySlug = new Map(reviewed.map((n) => [n.slug, n]));
  for (const seed of SEED_AREAS) {
    const slug = slugify(seed.name, seed.lga);
    const existing = bySlug.get(slug);
    if (!existing) bySlug.set(slug, emptySummary(seed));
    else if (!existing.center) existing.center = seed.center;
  }
  return Array.from(bySlug.values());
}

/**
 * All neighbourhoods: those with reviews (best overall first), then listed
 * areas nobody has reviewed yet.
 */
export async function getNeighbourhoods(): Promise<NeighbourhoodSummary[]> {
  const list = withSeeds(await aggregate());
  try {
    const access = await getCachedAccess(list.map((n) => n.slug));
    for (const n of list) n.access = access.get(n.slug) ?? null;
  } catch (e) {
    console.error("Error loading access data:", e);
  }
  return list.sort(
    (a, b) =>
      (b.overall ?? -1) - (a.overall ?? -1) ||
      b.reviews - a.reviews ||
      a.name.localeCompare(b.name),
  );
}

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** One neighbourhood with its recent written comments, or null if not found. */
export async function getNeighbourhood(
  slug: string,
): Promise<NeighbourhoodDetail | null> {
  const all = withSeeds(await aggregate());
  const summary = all.find((n) => n.slug === slug);
  if (!summary) return null;

  const docs = summary.reviews === 0 ? [] : await Review.find({
    lga: summary.lga,
    estate: { $regex: `^\\s*${escapeRegex(summary.name)}\\s*$`, $options: "i" },
    overallComment: { $nin: ["", null] },
  })
    .sort({ createdAt: -1 })
    .limit(20)
    .select("overallComment street tenureYears transportCostRange anonymous createdAt")
    .lean<
      {
        _id: unknown;
        overallComment: string;
        street?: string;
        tenureYears?: string;
        transportCostRange?: string;
        anonymous?: boolean;
        createdAt: Date;
      }[]
    >();

  let access = null;
  try {
    // Computes and caches on first view if the scripts haven't run yet.
    access = await ensureAccess(summary);
  } catch (e) {
    console.error("Error computing access:", e);
  }

  return {
    ...summary,
    access,
    comments: docs.map((d) => ({
      id: String(d._id),
      comment: d.overallComment,
      // Street names are only shown for reviews that opted out of anonymity.
      street: d.anonymous === false ? (d.street ?? "") : "",
      tenureYears: d.tenureYears ?? "",
      transportCostRange: d.transportCostRange ?? "",
      createdAt: new Date(d.createdAt).toISOString(),
    })),
  };
}

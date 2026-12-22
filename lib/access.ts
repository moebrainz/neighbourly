import { cityOfUnit } from "@/lib/cities";
import connectToDatabase from "@/lib/mongodb";
import NeighbourhoodAccess from "@/models/NeighbourhoodAccess";
import Place from "@/models/Place";
import {
  AMENITY_CATEGORIES,
  AMENITY_RADIUS_KM,
  EMERGENCY_CATEGORIES,
  type AccessInfo,
  type AmenityCategory,
  type EmergencyCategory,
  type NearestPlace,
} from "@/lib/placeCategories";
import {
  amenityScore,
  emergencyScore,
  estimateDriveMinutes,
  haversineKm,
} from "@/lib/scoring";

const MAPBOX_TOKEN =
  process.env.MAPBOX_ACCESS_TOKEN || process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;

/** Cached results older than this are recomputed. */
export const ACCESS_MAX_AGE_DAYS = 30;

// How many straight-line-nearest candidates of each kind to compare by drive
// time. 3 + 3 + 3 + the origin = 10, the Mapbox driving-traffic limit.
const CANDIDATES = 3;
// Don't look further than this for an emergency centre.
const MAX_SEARCH_KM = 30;

interface Candidate {
  category: EmergencyCategory;
  name: string;
  coords: [number, number];
  distanceKm: number;
}

/** Finds a point for a neighbourhood with no located reviews. */
export async function geocodeArea(
  name: string,
  lga: string,
): Promise<[number, number] | null> {
  if (!MAPBOX_TOKEN) return null;
  const city = cityOfUnit(lga);
  const q = encodeURIComponent(`${name}, ${lga}, ${city.name}, Nigeria`);
  const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${q}.json?country=ng&limit=1&proximity=${city.center.join(",")}&access_token=${MAPBOX_TOKEN}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = await res.json();
  const c = data.features?.[0]?.center;
  return Array.isArray(c) && c.length === 2 ? [c[0], c[1]] : null;
}

/** Drive times in minutes from origin to each destination via Mapbox, or null. */
async function driveMinutes(
  origin: [number, number],
  destinations: [number, number][],
): Promise<(number | null)[] | null> {
  if (!MAPBOX_TOKEN || destinations.length === 0) return null;
  const coords = [origin, ...destinations]
    .map(([lng, lat]) => `${lng.toFixed(6)},${lat.toFixed(6)}`)
    .join(";");
  const url = `https://api.mapbox.com/directions-matrix/v1/mapbox/driving-traffic/${coords}?sources=0&annotations=duration&access_token=${MAPBOX_TOKEN}`;
  try {
    const res = await fetch(url);
    if (!res.ok) {
      console.error("Mapbox matrix failed:", res.status, await res.text());
      return null;
    }
    const data = await res.json();
    const row: (number | null)[] | undefined = data.durations?.[0];
    if (!row) return null;
    return row.slice(1).map((s) => (s == null ? null : Math.round(s / 60)));
  } catch (e) {
    console.error("Mapbox matrix error:", e);
    return null;
  }
}

async function nearestCandidates(
  center: [number, number],
  category: EmergencyCategory,
): Promise<Candidate[]> {
  const docs = await Place.find({
    category,
    location: {
      $near: {
        $geometry: { type: "Point", coordinates: center },
        $maxDistance: MAX_SEARCH_KM * 1000,
      },
    },
  })
    .limit(CANDIDATES)
    .select("name location")
    .lean<{ name: string; location: { coordinates: [number, number] } }[]>();

  return docs.map((d) => ({
    category,
    name: d.name,
    coords: d.location.coordinates,
    distanceKm: haversineKm(center, d.location.coordinates),
  }));
}

async function countAmenities(
  center: [number, number],
): Promise<Record<AmenityCategory, number>> {
  const radians = AMENITY_RADIUS_KM / 6378.1;
  const counts = await Promise.all(
    AMENITY_CATEGORIES.map((category) =>
      Place.countDocuments({
        category,
        location: { $geoWithin: { $centerSphere: [center, radians] } },
      }),
    ),
  );
  return Object.fromEntries(
    AMENITY_CATEGORIES.map((c, i) => [c, counts[i]]),
  ) as Record<AmenityCategory, number>;
}

/** Works out emergency access and amenities around a point. */
export async function computeAccessAt(center: [number, number]) {
  await connectToDatabase();

  const groups = await Promise.all(
    EMERGENCY_CATEGORIES.map((c) => nearestCandidates(center, c)),
  );
  const candidates = groups.flat();
  const minutes = await driveMinutes(
    center,
    candidates.map((c) => c.coords),
  );

  const nearest = {} as Record<EmergencyCategory, NearestPlace | null>;
  for (const category of EMERGENCY_CATEGORIES) {
    let best: NearestPlace | null = null;
    candidates.forEach((c, i) => {
      if (c.category !== category) return;
      const m = minutes?.[i];
      const place: NearestPlace = {
        name: c.name,
        distanceKm: Math.round(c.distanceKm * 10) / 10,
        driveMinutes: m ?? estimateDriveMinutes(c.distanceKm),
        estimated: m == null,
        coords: c.coords,
      };
      if (!best || place.driveMinutes < best.driveMinutes) best = place;
    });
    nearest[category] = best;
  }

  const amenities = await countAmenities(center);

  return {
    center,
    nearest,
    amenities,
    emergencyScore: emergencyScore(nearest),
    amenityScore: amenityScore(amenities),
  };
}

function toInfo(doc: any): AccessInfo {
  const amenities =
    doc.amenities instanceof Map
      ? Object.fromEntries(doc.amenities)
      : (doc.amenities ?? {});
  return {
    center: doc.center,
    nearest: {
      hospital: doc.nearest?.hospital ?? null,
      police: doc.nearest?.police ?? null,
      fire: doc.nearest?.fire ?? null,
    },
    amenities: Object.fromEntries(
      AMENITY_CATEGORIES.map((c) => [c, amenities[c] ?? 0]),
    ) as Record<AmenityCategory, number>,
    emergencyScore: doc.emergencyScore,
    amenityScore: doc.amenityScore,
    computedAt: new Date(doc.computedAt).toISOString(),
  };
}

/** Cached access results for many neighbourhoods, keyed by slug. */
export async function getCachedAccess(
  slugs: string[],
): Promise<Map<string, AccessInfo>> {
  await connectToDatabase();
  const docs = await NeighbourhoodAccess.find({ slug: { $in: slugs } }).lean();
  return new Map(docs.map((d: any) => [d.slug as string, toInfo(d)]));
}

/**
 * Returns access info for a neighbourhood, computing and caching it when it's
 * missing or older than ACCESS_MAX_AGE_DAYS. Returns null if the area can't
 * be located or no places have been imported yet.
 */
export async function ensureAccess(n: {
  slug: string;
  name: string;
  lga: string;
  center: [number, number] | null;
}, { force = false } = {}): Promise<AccessInfo | null> {
  await connectToDatabase();
  if (!force) {
    const cached: any = await NeighbourhoodAccess.findOne({ slug: n.slug }).lean();
    const fresh =
      cached &&
      Date.now() - new Date(cached.computedAt).getTime() <
        ACCESS_MAX_AGE_DAYS * 86_400_000;
    if (fresh) return toInfo(cached);
  }

  if ((await Place.estimatedDocumentCount()) === 0) return null;

  const center = n.center ?? (await geocodeArea(n.name, n.lga));
  if (!center) return null;

  const result = await computeAccessAt(center);
  const doc = await NeighbourhoodAccess.findOneAndUpdate(
    { slug: n.slug },
    { ...result, slug: n.slug, computedAt: new Date() },
    { upsert: true, new: true, lean: true },
  );
  return toInfo(doc);
}

import {
  AMENITY_CATEGORIES,
  type AmenityCategory,
  type EmergencyCategory,
  type NearestPlace,
} from "@/lib/placeCategories";

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Drive time to a 1–5 score: 5 minutes or less scores 5, 25 minutes or more
 * scores 1, and anything in between is scaled evenly.
 */
export function minutesToScore(minutes: number): number {
  return round1(clamp(5 - ((minutes - 5) * 4) / 20, 1, 5));
}

// Hospitals matter most in an emergency, then police, then fire service.
const EMERGENCY_WEIGHTS: Record<EmergencyCategory, number> = {
  hospital: 0.5,
  police: 0.3,
  fire: 0.2,
};

export function emergencyScore(
  nearest: Record<EmergencyCategory, NearestPlace | null>,
): number {
  let total = 0;
  for (const [cat, w] of Object.entries(EMERGENCY_WEIGHTS)) {
    const p = nearest[cat as EmergencyCategory];
    total += w * (p ? minutesToScore(p.driveMinutes) : 1);
  }
  return round1(total);
}

/**
 * Amenities to a 1–5 score. Each kind of amenity counts up to 3 places
 * within the radius, so an area needs a spread of amenities, not just many
 * of one kind, to score well.
 */
export function amenityScore(counts: Record<AmenityCategory, number>): number {
  const parts = AMENITY_CATEGORIES.map((c) => Math.min(counts[c] ?? 0, 3) / 3);
  const avg = parts.reduce((a, b) => a + b, 0) / parts.length;
  return round1(1 + 4 * avg);
}

/** Great-circle distance in km between two [lng, lat] points. */
export function haversineKm(a: [number, number], b: [number, number]): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLng = toRad(b[0] - a[0]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * Fallback when Mapbox isn't available: Lagos roads average roughly 20 km/h
 * (3 minutes per km) once traffic is counted, and roads are ~1.4x longer
 * than a straight line.
 */
export function estimateDriveMinutes(straightLineKm: number): number {
  return Math.round(straightLineKm * 1.4 * 3);
}

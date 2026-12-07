// Kinds of places imported from OpenStreetMap, and how they are recognised.
// Client-safe: no database code.

export const EMERGENCY_CATEGORIES = ["hospital", "police", "fire"] as const;
export const AMENITY_CATEGORIES = [
  "market",
  "supermarket",
  "pharmacy",
  "clinic",
  "school",
  "bank",
  "fuel",
] as const;

export type EmergencyCategory = (typeof EMERGENCY_CATEGORIES)[number];
export type AmenityCategory = (typeof AMENITY_CATEGORIES)[number];
export type PlaceCategory = EmergencyCategory | AmenityCategory;

export const PLACE_LABELS: Record<PlaceCategory, { label: string; icon: string }> = {
  hospital: { label: "Hospital", icon: "🏥" },
  police: { label: "Police station", icon: "🚓" },
  fire: { label: "Fire station", icon: "🚒" },
  market: { label: "Markets", icon: "🛒" },
  supermarket: { label: "Supermarkets & malls", icon: "🏬" },
  pharmacy: { label: "Pharmacies", icon: "💊" },
  clinic: { label: "Clinics", icon: "🩺" },
  school: { label: "Schools", icon: "🏫" },
  bank: { label: "Banks", icon: "🏦" },
  fuel: { label: "Filling stations", icon: "⛽" },
};

/** Maps an OpenStreetMap element's tags to one of our categories, if any. */
export function categorise(tags: Record<string, string>): PlaceCategory | null {
  const a = tags.amenity;
  if (a === "hospital" || tags.healthcare === "hospital") return "hospital";
  if (a === "police") return "police";
  if (a === "fire_station") return "fire";
  if (a === "marketplace") return "market";
  if (tags.shop === "supermarket" || tags.shop === "mall") return "supermarket";
  if (a === "pharmacy" || tags.healthcare === "pharmacy") return "pharmacy";
  if (a === "clinic" || a === "doctors" || tags.healthcare === "clinic") return "clinic";
  if (a === "school") return "school";
  if (a === "bank") return "bank";
  if (a === "fuel") return "fuel";
  return null;
}

/** Radius used to count amenities around a neighbourhood. */
export const AMENITY_RADIUS_KM = 1.5;

export interface NearestPlace {
  name: string;
  distanceKm: number;
  driveMinutes: number;
  /** True when drive time was estimated from distance, not from Mapbox. */
  estimated: boolean;
  /** [lng, lat] of the place. Missing in results cached before step 3. */
  coords?: [number, number];
}

export interface AccessInfo {
  center: [number, number];
  nearest: Record<EmergencyCategory, NearestPlace | null>;
  amenities: Record<AmenityCategory, number>;
  emergencyScore: number;
  amenityScore: number;
  computedAt: string;
}

// Compares the device location a reviewer chose to share with the area they
// are reviewing. Used by the form (to tell them the result) and by the API,
// which works the result out again itself. A browser's location can be faked,
// so a match is good evidence, not proof. Client-safe.

import { haversineKm } from "@/lib/scoring";
import { findListedArea, SEED_AREAS } from "@/lib/seedAreas";

type LngLat = [number, number];

/**
 * - at_area: the device was in or right by the area
 * - elsewhere: it was somewhere else
 * - unsure: the reading was too rough, or we don't know where the area is
 * - not_shared: the reviewer didn't share their location
 */
export const LOCATION_STATUSES = ["at_area", "elsewhere", "unsure", "not_shared"] as const;
export type LocationStatus = (typeof LOCATION_STATUSES)[number];

/** What the browser reports. */
export interface DeviceLocation {
  lng: number;
  lat: number;
  /** The browser's own estimate of how far off the point could be, in metres. */
  accuracyM: number;
}

export interface LocationCheck {
  status: LocationStatus;
  /** From the device to the area's map point, if we have one. */
  distanceKm?: number;
  device?: DeviceLocation;
}

/** Decimal places kept: 3 is about 110 m, enough to tell areas apart but not houses. */
const LOCATION_DECIMALS = 3;

// Area map points are approximate centres and most areas are 1 to 3 km from
// the next one, so "in the area" can't be tighter than this.
const NEAR_KM = 2;
/** Bigger areas: still a match this far out if no other listed area is closer. */
const NEAREST_KM = 6;
/** Readings rougher than this (often a computer without GPS) prove nothing. */
const MAX_ACCURACY_M = 2000;

const round = (n: number, decimals: number) => Number(n.toFixed(decimals));

/** Cleans up a reading, or returns null if it isn't a real point on the map. */
export function cleanDevice(v: unknown): DeviceLocation | null {
  if (!v || typeof v !== "object") return null;
  const { lng, lat, accuracyM } = v as Record<string, unknown>;
  const ok = (n: unknown, min: number, max: number): n is number =>
    typeof n === "number" && Number.isFinite(n) && n >= min && n <= max;
  if (!ok(lng, -180, 180) || !ok(lat, -90, 90) || !ok(accuracyM, 0, 1e8)) return null;
  return { lng: round(lng, LOCATION_DECIMALS), lat: round(lat, LOCATION_DECIMALS), accuracyM: Math.round(accuracyM) };
}

/** `picked` is the point chosen from the map search, for areas we don't list. */
export function checkLocation(
  device: DeviceLocation | null,
  area: { lga: string; estate: string; picked?: LngLat },
): LocationCheck {
  if (!device) return { status: "not_shared" };
  const listed = findListedArea(area.lga, area.estate);
  const target = listed?.center ?? area.picked;
  if (!target) return { status: "unsure", device };

  const me: LngLat = [device.lng, device.lat];
  const km = haversineKm(me, target);
  const result = { distanceKm: round(km, 1), device };
  if (device.accuracyM > MAX_ACCURACY_M) return { status: "unsure", ...result };

  const near = km <= NEAR_KM;
  const nearest = !!listed && km <= NEAREST_KM && SEED_AREAS.every((a) => haversineKm(me, a.center) >= km);
  return { status: near || nearest ? "at_area" : "elsewhere", ...result };
}

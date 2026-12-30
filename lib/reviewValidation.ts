import { CITY_LIST } from "@/lib/cities";
import { checkLocation, cleanDevice, type LocationCheck } from "@/lib/locationCheck";
import { isPowerBand, type PowerBand } from "@/lib/neighbourhoodTypes";

export interface ValidReview {
  lga: string;
  estate: string;
  street: string;
  tenureYears: string;
  power: number;
  powerBand?: PowerBand;
  flooding: number;
  roads: number;
  security: number;
  emergency: number;
  marketAccess: number;
  transport: number;
  transportCostRange: string;
  mtn: number;
  airtel: number;
  glo: number;
  mobile9: number;
  overallComment: string;
  anonymous: boolean;
  location?: { type: "Point"; coordinates: [number, number] };
  locationCheck: LocationCheck;
}

type Result = { ok: true; data: ValidReview } | { ok: false; errors: string[] };

const REQUIRED_RATINGS = [
  "power",
  "flooding",
  "roads",
  "security",
  "emergency",
  "marketAccess",
  "transport",
] as const;
const NETWORK_RATINGS = ["mtn", "airtel", "glo", "mobile9"] as const;

const text = (v: unknown, max: number): string =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

/**
 * Checks a review submitted from the form and returns a clean copy that only
 * contains known fields. Anything unexpected in the request body is dropped.
 */
export function validateReview(body: unknown): Result {
  if (!body || typeof body !== "object") {
    return { ok: false, errors: ["Request body must be a JSON object."] };
  }
  const b = body as Record<string, unknown>;
  const errors: string[] = [];

  const lga = text(b.lga, 60);
  if (!CITY_LIST.some((c) => c.units.includes(lga))) {
    errors.push("Please choose a valid LGA or area council.");
  }

  const estate = text(b.estate, 120);
  if (estate.length < 2) {
    errors.push("Please enter your estate or area name.");
  }

  const ratings: Record<string, number> = {};
  for (const key of REQUIRED_RATINGS) {
    const v = b[key];
    if (typeof v !== "number" || !Number.isInteger(v) || v < 1 || v > 5) {
      errors.push(`${key} must be a whole number from 1 to 5.`);
    } else {
      ratings[key] = v;
    }
  }

  for (const key of NETWORK_RATINGS) {
    const v = b[key] ?? 0;
    if (typeof v !== "number" || !Number.isInteger(v) || v < 0 || v > 5) {
      errors.push(`${key} must be a whole number from 0 to 5.`);
    } else {
      ratings[key] = v;
    }
  }
  if (NETWORK_RATINGS.every((k) => !ratings[k])) {
    errors.push("Please rate at least one mobile network.");
  }

  // Optional: "" or missing means the reviewer didn't know their band.
  const powerBand = b.powerBand;
  if (powerBand !== undefined && powerBand !== "" && powerBand !== null && !isPowerBand(powerBand)) {
    errors.push("powerBand must be A, B, C or D.");
  }

  let location: ValidReview["location"];
  if (b.lng !== undefined || b.lat !== undefined) {
    const lng = b.lng;
    const lat = b.lat;
    // Accept coordinates only if they fall inside Nigeria.
    if (
      typeof lng === "number" &&
      typeof lat === "number" &&
      lng >= 2.6 &&
      lng <= 14.7 &&
      lat >= 4.2 &&
      lat <= 13.9
    ) {
      location = { type: "Point", coordinates: [lng, lat] };
    }
  }

  if (errors.length) return { ok: false, errors };

  return {
    ok: true,
    data: {
      lga,
      estate,
      street: text(b.street, 120),
      tenureYears: text(b.tenureYears, 20),
      power: ratings.power,
      ...(isPowerBand(powerBand) ? { powerBand } : {}),
      flooding: ratings.flooding,
      roads: ratings.roads,
      security: ratings.security,
      emergency: ratings.emergency,
      marketAccess: ratings.marketAccess,
      transport: ratings.transport,
      transportCostRange: text(b.transportCostRange, 40),
      mtn: ratings.mtn,
      airtel: ratings.airtel,
      glo: ratings.glo,
      mobile9: ratings.mobile9,
      overallComment: text(b.overallComment, 1000),
      anonymous: b.anonymous !== false,
      ...(location ? { location } : {}),
      // Worked out here, so a result sent by the browser is never trusted.
      locationCheck: checkLocation(cleanDevice(b.device), { lga, estate, picked: location?.coordinates }),
    },
  };
}

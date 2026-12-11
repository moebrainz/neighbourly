import { LAGOS_BOUNDS } from "@/lib/lagos";
import { categorise, PLACE_LABELS, type PlaceCategory } from "@/lib/placeCategories";

export const OVERPASS_URLS = (
  process.env.OVERPASS_URL
    ? [process.env.OVERPASS_URL]
    : [
      "https://overpass-api.de/api/interpreter",
      "https://overpass.kumi.systems/api/interpreter",
      "https://overpass.private.coffee/api/interpreter",
    ]
);

const RETRYABLE_STATUS = new Set([429, 502, 503, 504]);

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Overpass query for every place type we use, inside the Lagos bounding box. */
export function buildOverpassQuery(bounds = LAGOS_BOUNDS): string {
  const bbox = `${bounds.south},${bounds.west},${bounds.north},${bounds.east}`;
  return `[out:json][timeout:180];
(
  nwr["amenity"~"^(hospital|police|fire_station|marketplace|pharmacy|clinic|doctors|school|bank|fuel)$"](${bbox});
  nwr["healthcare"~"^(hospital|clinic|pharmacy)$"](${bbox});
  nwr["shop"~"^(supermarket|mall)$"](${bbox});
);
out center tags;`;
}

interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

export interface ParsedPlace {
  osmId: string;
  category: PlaceCategory;
  name: string;
  location: { type: "Point"; coordinates: [number, number] };
}

/** Turns an Overpass JSON response into places we can store. */
export function parseOverpass(json: { elements?: OverpassElement[] }): ParsedPlace[] {
  const out = new Map<string, ParsedPlace>();
  for (const el of json.elements ?? []) {
    const tags = el.tags ?? {};
    const category = categorise(tags);
    if (!category) continue;
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (typeof lat !== "number" || typeof lon !== "number") continue;
    const osmId = `${el.type}/${el.id}`;
    const name =
      tags.name || tags["name:en"] || tags.operator || `Unnamed ${PLACE_LABELS[category].label.toLowerCase()}`;
    out.set(osmId, {
      osmId,
      category,
      name: name.trim().slice(0, 160),
      location: { type: "Point", coordinates: [lon, lat] },
    });
  }
  return Array.from(out.values());
}

export async function fetchOverpass(query = buildOverpassQuery()) {
  const maxAttempts = Number(process.env.OVERPASS_ATTEMPTS || 8);

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const url = OVERPASS_URLS[(attempt - 1) % OVERPASS_URLS.length];

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": "neighbourly-places-import/1.0",
          Accept: "application/json",
        },
        body: new URLSearchParams({ data: query }).toString(),
        signal: AbortSignal.timeout(240_000),
      });

      if (!response.ok) {
        const body = await response.text();
        const retryable = RETRYABLE_STATUS.has(response.status);

        if (retryable && attempt < maxAttempts) {
          const delay = Math.min(5_000 * 2 ** (attempt - 1), 120_000);
          const jitter = Math.floor(Math.random() * 1_000);
          console.warn(
            `Overpass ${url} returned ${response.status}; retrying in ${(delay + jitter) / 1000}s (${attempt}/${maxAttempts})...`,
          );
          await sleep(delay + jitter);
          continue;
        }

        throw new Error(`Overpass request failed: ${response.status} ${body}`);
      }

      const body = await response.text();
      if (body.trimStart().startsWith("<")) {
        if (attempt < maxAttempts) {
          const delay = Math.min(5_000 * 2 ** (attempt - 1), 120_000);
          const jitter = Math.floor(Math.random() * 1_000);
          console.warn(
            `Overpass ${url} returned an XML error page; retrying in ${(delay + jitter) / 1000}s (${attempt}/${maxAttempts})...`,
          );
          await sleep(delay + jitter);
          continue;
        }
        throw new Error(`Overpass returned an unexpected XML response: ${body.slice(0, 500)}`);
      }

      return JSON.parse(body);
    } catch (error) {
      const retryable =
        error instanceof Error &&
        (error.name === "AbortError" || error.name === "TimeoutError" || (error as NodeJS.ErrnoException).code === "ECONNREFUSED");

      if (retryable && attempt < maxAttempts) {
        const delay = Math.min(5_000 * 2 ** (attempt - 1), 120_000);
        const jitter = Math.floor(Math.random() * 1_000);
        console.warn(`Overpass ${url} failed; retrying in ${(delay + jitter) / 1000}s (${attempt}/${maxAttempts})...`);
        await sleep(delay + jitter);
        continue;
      }

      throw error;
    }
  }

  throw new Error("Overpass request failed after all retry attempts.");
}

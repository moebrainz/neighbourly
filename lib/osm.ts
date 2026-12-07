import { LAGOS_BOUNDS } from "@/lib/lagos";
import { categorise, PLACE_LABELS, type PlaceCategory } from "@/lib/placeCategories";

export const OVERPASS_URL =
  process.env.OVERPASS_URL || "https://overpass-api.de/api/interpreter";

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
  const res = await fetch(OVERPASS_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "neighbourly-places-import/1.0",
    },
    body: new URLSearchParams({ data: query }).toString(),
  });
  if (!res.ok) {
    throw new Error(`Overpass request failed: ${res.status} ${await res.text()}`);
  }
  return res.json();
}

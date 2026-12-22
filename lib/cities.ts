// The cities CheckArea covers. Everything that differs between them (names,
// local government units, map position, the drawn map) lives here, so adding a
// city means adding an entry plus its areas in lib/seedAreas.ts. Client-safe.

import { LAGOS_BOUNDS, LAGOS_LGAS } from "@/lib/lagos";

export type CityId = "lagos" | "abuja";
type LngLat = [number, number];
export interface Bounds {
  west: number;
  east: number;
  south: number;
  north: number;
}

/** The 6 area councils of the Federal Capital Territory (its equivalent of LGAs). */
export const FCT_AREA_COUNCILS = ["Abaji", "Abuja Municipal", "Bwari", "Gwagwalada", "Kuje", "Kwali"] as const;

export interface City {
  id: CityId;
  name: string;
  /** What a local government unit is called here. */
  unit: "LGA" | "Area Council";
  /** The same, for the middle of a sentence. */
  unitText: string;
  units: readonly string[];
  /** Whole state or territory: is a point in this city? */
  bounds: Bounds;
  /** Where the map opens. */
  center: LngLat;
  /** Built-up part of the city, shown first and drawn by CitySketch. */
  core: Bounds;
  /** A few well-known areas, for the city choice. */
  known: string;
  /** Example for the review form's area box. */
  example: string;
  sketch: {
    water: LngLat[][];
    hills: LngLat[][];
    roads: LngLat[][];
    labels: { text: string; at: LngLat; kind: "water" | "hill" }[];
  };
}

const LAGOS: City = {
  id: "lagos",
  name: "Lagos",
  unit: "LGA",
  unitText: "LGA",
  units: LAGOS_LGAS,
  bounds: LAGOS_BOUNDS,
  center: [3.42, 6.52],
  core: { west: 3.2, east: 3.62, south: 6.4, north: 6.68 },
  known: "Lekki, Yaba, Ikeja, Surulere",
  example: "e.g. Iyana Ipaja Estate, Magodo Phase 2",
  sketch: {
    water: [
      // Lagos Lagoon
      [[3.40,6.505],[3.43,6.53],[3.47,6.545],[3.52,6.565],[3.57,6.57],[3.62,6.565],[6.0,6.565],[6.0,6.475],[3.62,6.475],[3.58,6.488],[3.53,6.47],[3.49,6.465],[3.455,6.47],[3.44,6.475],[3.415,6.48],[3.395,6.488]],
      // Atlantic
      [[1.0,6.415],[3.20,6.415],[3.30,6.425],[3.37,6.43],[3.40,6.418],[3.44,6.41],[3.50,6.425],[3.56,6.435],[3.62,6.44],[6.0,6.44],[6.0,5.0],[1.0,5.0]],
      // Harbour
      [[3.37,6.43],[3.385,6.455],[3.40,6.47],[3.395,6.488],[3.41,6.462],[3.405,6.44],[3.40,6.418]],
      // Badagry creek
      [[1.0,6.455],[3.20,6.455],[3.25,6.462],[3.30,6.452],[3.34,6.445],[3.37,6.43],[3.30,6.425],[3.20,6.415],[1.0,6.415]],
    ],
    hills: [],
    roads: [
      [[3.20,6.56],[3.27,6.55],[3.33,6.535],[3.36,6.525],[3.38,6.51]],
      [[3.33,6.68],[3.34,6.62],[3.35,6.58],[3.36,6.54],[3.38,6.51],[3.39,6.47]],
      [[3.42,6.68],[3.40,6.60],[3.39,6.556],[3.38,6.51]],
      [[3.42,6.44],[3.47,6.445],[3.52,6.455],[3.57,6.468],[3.62,6.47]],
      [[3.39,6.47],[3.42,6.44]],
      [[3.40,6.60],[3.46,6.61],[3.51,6.62],[3.56,6.63]],
      [[3.26,6.465],[3.30,6.47],[3.35,6.49],[3.38,6.505]],
    ],
    labels: [
      { text: "Lagos Lagoon", at: [3.5, 6.52], kind: "water" },
      { text: "Atlantic Ocean", at: [3.27, 6.428], kind: "water" },
    ],
  },
};

const ABUJA: City = {
  id: "abuja",
  name: "Abuja",
  unit: "Area Council",
  unitText: "area council",
  units: FCT_AREA_COUNCILS,
  bounds: { west: 6.74, east: 7.75, south: 8.4, north: 9.35 },
  center: [7.46, 9.06],
  core: { west: 7.25, east: 7.65, south: 8.94, north: 9.207 },
  known: "Wuse, Maitama, Gwarinpa, Kubwa",
  example: "e.g. Gwarinpa Estate, Sunnyvale Estate",
  // Drawn by eye, like the Lagos one: approximate shapes for orientation only.
  sketch: {
    water: [
      // Jabi Lake
      [[7.409,9.083],[7.416,9.087],[7.422,9.08],[7.424,9.071],[7.418,9.066],[7.413,9.072]],
      // Lower Usuma Dam
      [[7.415,9.19],[7.43,9.2],[7.445,9.215],[7.455,9.205],[7.44,9.188],[7.428,9.178]],
    ],
    hills: [
      // Aso Rock and the hills behind Asokoro and Maitama
      [[7.515,9.075],[7.522,9.1],[7.535,9.125],[7.555,9.13],[7.575,9.11],[7.578,9.08],[7.56,9.06],[7.538,9.056]],
      // Katampe hills
      [[7.462,9.118],[7.475,9.135],[7.495,9.135],[7.5,9.12],[7.485,9.11]],
    ],
    roads: [
      // Kubwa Expressway
      [[7.0,9.21],[7.25,9.18],[7.33,9.142],[7.40,9.1],[7.45,9.088],[7.485,9.07]],
      // Airport Road
      [[7.0,8.97],[7.25,8.98],[7.36,8.988],[7.42,9.012],[7.46,9.036],[7.49,9.052]],
      // Nyanya–Keffi Road
      [[7.49,9.052],[7.52,9.035],[7.55,9.03],[7.6,9.018],[8.0,9.0]],
      // Ring Road 1
      [[7.485,9.07],[7.455,9.058],[7.46,9.036],[7.488,9.02],[7.515,9.03],[7.51,9.055],[7.485,9.07]],
      // Outer Southern Expressway
      [[7.42,9.012],[7.47,8.995],[7.52,9.0],[7.55,9.03]],
      // Bwari Road
      [[7.36,9.135],[7.38,9.17],[7.39,9.3]],
    ],
    labels: [
      { text: "Aso Hill", at: [7.527, 9.098], kind: "hill" },
      { text: "Usuma Dam", at: [7.462, 9.196], kind: "water" },
    ],
  },
};

export const CITIES: Record<CityId, City> = { lagos: LAGOS, abuja: ABUJA };
export const CITY_LIST: City[] = [LAGOS, ABUJA];

export const isCityId = (v: unknown): v is CityId => v === "lagos" || v === "abuja";

/** Which city an LGA or area council belongs to. No name is used by both. */
export const cityOfUnit = (unit: string): City => (ABUJA.units.includes(unit) ? ABUJA : LAGOS);

/** "Eti-Osa LGA", "Bwari Area Council". */
export const unitLabel = (unit: string): string => `${unit} ${cityOfUnit(unit).unit}`;

const inside = ([lng, lat]: LngLat, b: Bounds) =>
  lng >= b.west && lng <= b.east && lat >= b.south && lat <= b.north;

/** The city a point is in, if we cover it. */
export const cityAt = (p: LngLat): City | null => CITY_LIST.find((c) => inside(p, c.bounds)) ?? null;

/** Remembers the visitor's choice (set in middleware.ts). */
export const CITY_COOKIE = "checkarea-city";

/** The city from the URL, else the remembered one, else null (ask). */
export const pickCity = (param: string | undefined, saved: string | undefined): City | null =>
  isCityId(param) ? CITIES[param] : isCityId(saved) ? CITIES[saved] : null;

/** Only the areas in one city. */
export const inCity = <T extends { lga: string }>(areas: T[], city: City): T[] =>
  areas.filter((n) => cityOfUnit(n.lga).id === city.id);

// The 20 official Local Government Areas of Lagos State.
export const LAGOS_LGAS = [
  "Agege",
  "Ajeromi-Ifelodun",
  "Alimosho",
  "Amuwo-Odofin",
  "Apapa",
  "Badagry",
  "Epe",
  "Eti-Osa",
  "Ibeju-Lekki",
  "Ifako-Ijaye",
  "Ikeja",
  "Ikorodu",
  "Kosofe",
  "Lagos Island",
  "Lagos Mainland",
  "Mushin",
  "Ojo",
  "Oshodi-Isolo",
  "Shomolu",
  "Surulere",
] as const;

export type LagosLga = (typeof LAGOS_LGAS)[number];

// Rough bounding box of Lagos State, used to place pins on the dashboard's
// schematic map until it is replaced with a real Mapbox map.
export const LAGOS_BOUNDS = {
  west: 2.7,
  east: 4.35,
  south: 6.37,
  north: 6.7,
};

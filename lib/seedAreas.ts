// Well-known Lagos neighbourhoods listed on the site before anyone has
// reviewed them, so visitors can already compare emergency access and
// amenities. Coordinates are approximate centres of each area, [lng, lat].
// Names must match how residents type them in the review form so that
// reviews merge into the same area (matching ignores case and spacing).
export interface SeedArea {
  name: string;
  lga: string;
  center: [number, number];
}

export const SEED_AREAS: SeedArea[] = [
  { name: "Lekki Phase 1", lga: "Eti-Osa", center: [3.4746, 6.4478] },
  { name: "Victoria Island", lga: "Eti-Osa", center: [3.4219, 6.4281] },
  { name: "Ikoyi", lga: "Eti-Osa", center: [3.4360, 6.4520] },
  { name: "Ajah", lga: "Eti-Osa", center: [3.5650, 6.4680] },
  { name: "Ikeja GRA", lga: "Ikeja", center: [3.3500, 6.5800] },
  { name: "Ogba", lga: "Ikeja", center: [3.3410, 6.6280] },
  { name: "Ojodu", lga: "Ikeja", center: [3.3800, 6.6400] },
  { name: "Yaba", lga: "Lagos Mainland", center: [3.3790, 6.5095] },
  { name: "Ebute Metta", lga: "Lagos Mainland", center: [3.3800, 6.4880] },
  { name: "Surulere", lga: "Surulere", center: [3.3540, 6.5000] },
  { name: "Gbagada", lga: "Kosofe", center: [3.3900, 6.5560] },
  { name: "Magodo", lga: "Kosofe", center: [3.3850, 6.6170] },
  { name: "Ogudu", lga: "Kosofe", center: [3.3960, 6.5770] },
  { name: "Festac Town", lga: "Amuwo-Odofin", center: [3.2830, 6.4660] },
  { name: "Isolo", lga: "Oshodi-Isolo", center: [3.3240, 6.5270] },
  { name: "Mushin", lga: "Mushin", center: [3.3500, 6.5300] },
  { name: "Agege", lga: "Agege", center: [3.3240, 6.6180] },
  { name: "Egbeda", lga: "Alimosho", center: [3.2900, 6.5950] },
  { name: "Ikotun", lga: "Alimosho", center: [3.2650, 6.5500] },
  { name: "Ikorodu", lga: "Ikorodu", center: [3.5100, 6.6190] },
];

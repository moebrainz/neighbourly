// Well-known neighbourhoods listed on the site before anyone has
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

  // Abuja (FCT). Approximate centres: check each one on the map before launch.
  { name: "Maitama", lga: "Abuja Municipal", center: [7.494, 9.089] },
  { name: "Asokoro", lga: "Abuja Municipal", center: [7.524, 9.044] },
  { name: "Wuse", lga: "Abuja Municipal", center: [7.466, 9.062] },
  { name: "Wuse 2", lga: "Abuja Municipal", center: [7.474, 9.079] },
  { name: "Garki", lga: "Abuja Municipal", center: [7.488, 9.034] },
  { name: "Utako", lga: "Abuja Municipal", center: [7.443, 9.066] },
  { name: "Jabi", lga: "Abuja Municipal", center: [7.424, 9.058] },
  { name: "Jahi", lga: "Abuja Municipal", center: [7.437, 9.096] },
  { name: "Katampe", lga: "Abuja Municipal", center: [7.464, 9.107] },
  { name: "Gwarinpa", lga: "Abuja Municipal", center: [7.404, 9.112] },
  { name: "Life Camp", lga: "Abuja Municipal", center: [7.392, 9.078] },
  { name: "Gudu", lga: "Abuja Municipal", center: [7.474, 9.004] },
  { name: "Apo", lga: "Abuja Municipal", center: [7.496, 8.986] },
  { name: "Lokogoma", lga: "Abuja Municipal", center: [7.456, 8.972] },
  { name: "Lugbe", lga: "Abuja Municipal", center: [7.369, 8.979] },
  { name: "Karu", lga: "Abuja Municipal", center: [7.563, 9.004] },
  { name: "Nyanya", lga: "Abuja Municipal", center: [7.585, 9.031] },
  { name: "Kubwa", lga: "Bwari", center: [7.324, 9.155] },
  { name: "Dutse Alhaji", lga: "Bwari", center: [7.378, 9.163] },
  { name: "Bwari", lga: "Bwari", center: [7.381, 9.285] },
  { name: "Gwagwalada", lga: "Gwagwalada", center: [7.084, 8.943] },
  { name: "Kuje", lga: "Kuje", center: [7.227, 8.880] },
];

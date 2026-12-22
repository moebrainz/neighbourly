import type { Metadata } from "next";
import { cookies } from "next/headers";
import ExplorePage from "@/components/explore/ExplorePage";
import { CITIES, CITY_COOKIE, cityOfUnit, inCity, pickCity } from "@/lib/cities";
import { getNeighbourhoods, type NeighbourhoodSummary } from "@/lib/neighbourhoods";

// Scores change whenever a review comes in, so render on each request.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Lagos and Abuja Neighbourhood Scores | CheckArea",
  description:
    "Find your place in Lagos or Abuja. Compare neighbourhoods on safety, power, flooding, roads, transport, markets, mobile network and emergency access, rated by residents.",
};

export default async function NeighbourhoodPage({
  searchParams,
}: {
  searchParams: { city?: string; for?: string; area?: string };
}) {
  let neighbourhoods: NeighbourhoodSummary[] = [];
  let loadError = false;
  try {
    neighbourhoods = await getNeighbourhoods();
  } catch (error) {
    console.error("Error loading neighbourhoods:", error);
    loadError = true;
  }

  // A link to one area wins over the remembered city.
  const linked = neighbourhoods.find((n) => n.slug === searchParams.area);
  const city =
    pickCity(searchParams.city, undefined) ??
    (linked && cityOfUnit(linked.lga)) ??
    pickCity(undefined, cookies().get(CITY_COOKIE)?.value) ??
    CITIES.lagos;

  return (
    <ExplorePage
      key={city.id}
      city={city}
      neighbourhoods={inCity(neighbourhoods, city)}
      loadError={loadError}
      initialProfile={searchParams.for ?? null}
      initialArea={searchParams.area ?? null}
    />
  );
}

import { unstable_cache } from "next/cache";
import { cookies } from "next/headers";
import CityChooser from "@/components/home/CityChooser";
import HomePage from "@/components/home/HomePage";
import { CITIES, CITY_COOKIE, inCity, pickCity } from "@/lib/cities";
import { getNeighbourhoods, withSeeds, type NeighbourhoodSummary } from "@/lib/neighbourhoods";

// The page depends on the visitor's city, so only the numbers are cached:
// they are worked out again at most every 10 minutes.
const cachedNeighbourhoods = unstable_cache(getNeighbourhoods, ["home-neighbourhoods"], { revalidate: 600 });

export default async function Home({ searchParams }: { searchParams: { city?: string } }) {
  let neighbourhoods: NeighbourhoodSummary[];
  try {
    neighbourhoods = await cachedNeighbourhoods();
  } catch (error) {
    // Without the database the page still lists the seeded areas, unscored.
    console.error("Error loading neighbourhoods for the home page:", error);
    neighbourhoods = withSeeds([]);
  }
  const city = pickCity(searchParams.city, cookies().get(CITY_COOKIE)?.value);
  if (!city) {
    return (
      <CityChooser
        areas={{ lagos: inCity(neighbourhoods, CITIES.lagos), abuja: inCity(neighbourhoods, CITIES.abuja) }}
      />
    );
  }
  return <HomePage city={city} neighbourhoods={inCity(neighbourhoods, city)} />;
}

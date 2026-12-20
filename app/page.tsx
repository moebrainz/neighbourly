import HomePage from "@/components/home/HomePage";
import { getNeighbourhoods, withSeeds, type NeighbourhoodSummary } from "@/lib/neighbourhoods";

// Rebuild the home page's numbers at most every 10 minutes.
export const revalidate = 600;

export default async function Home() {
  let neighbourhoods: NeighbourhoodSummary[];
  try {
    neighbourhoods = await getNeighbourhoods();
  } catch (error) {
    // Without the database the page still lists the seeded areas, unscored.
    console.error("Error loading neighbourhoods for the home page:", error);
    neighbourhoods = withSeeds([]);
  }
  return <HomePage neighbourhoods={neighbourhoods} />;
}

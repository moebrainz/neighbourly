import { Jost, Source_Sans_3 } from "next/font/google";
import HomePage from "@/components/home/HomePage";
import { getNeighbourhoods, withSeeds, type NeighbourhoodSummary } from "@/lib/neighbourhoods";

// Rebuild the home page's numbers at most every 10 minutes.
export const revalidate = 600;

const jost = Jost({ subsets: ["latin"], weight: ["500", "700", "800", "900"], variable: "--hp-head" });
const sourceSans = Source_Sans_3({ subsets: ["latin"], weight: ["400", "600", "700"], variable: "--hp-body" });

export default async function Home() {
  let neighbourhoods: NeighbourhoodSummary[];
  try {
    neighbourhoods = await getNeighbourhoods();
  } catch (error) {
    // Without the database the page still lists the seeded areas, unscored.
    console.error("Error loading neighbourhoods for the home page:", error);
    neighbourhoods = withSeeds([]);
  }
  return (
    <div className={`${jost.variable} ${sourceSans.variable}`}>
      <HomePage neighbourhoods={neighbourhoods} />
    </div>
  );
}

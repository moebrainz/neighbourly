import type { Metadata } from "next";
import ExplorePage from "@/components/explore/ExplorePage";
import { getNeighbourhoods, type NeighbourhoodSummary } from "@/lib/neighbourhoods";

// Scores change whenever a review comes in, so render on each request.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Lagos Neighbourhood Scores | CheckArea",
  description:
    "Find your place in Lagos. Compare neighbourhoods on safety, power, flooding, roads, transport, markets, mobile network and emergency access, rated by residents.",
};

export default async function NeighbourhoodPage({
  searchParams,
}: {
  searchParams: { for?: string; area?: string };
}) {
  let neighbourhoods: NeighbourhoodSummary[] = [];
  let loadError = false;
  try {
    neighbourhoods = await getNeighbourhoods();
  } catch (error) {
    console.error("Error loading neighbourhoods:", error);
    loadError = true;
  }

  return (
    <ExplorePage
      neighbourhoods={neighbourhoods}
      loadError={loadError}
      initialProfile={searchParams.for ?? null}
      initialArea={searchParams.area ?? null}
    />
  );
}

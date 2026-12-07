import type { Metadata } from "next";
import NeighbourhoodDashboard from "@/components/NeighbourhoodDashboard";
import { getNeighbourhoods, type NeighbourhoodSummary } from "@/lib/neighbourhoods";

// Scores change whenever a review comes in, so render on each request.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Lagos Neighbourhood Scores | NeighbourlyNG",
  description:
    "Compare Lagos neighbourhoods on power, security, flooding, roads, transport, markets and mobile network, rated by residents.",
};

export default async function NeighbourhoodPage({
  searchParams,
}: {
  searchParams: { for?: string };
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
    <NeighbourhoodDashboard
      neighbourhoods={neighbourhoods}
      loadError={loadError}
      initialProfile={searchParams.for ?? null}
    />
  );
}

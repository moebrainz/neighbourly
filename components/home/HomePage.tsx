import "./HomePage.css";
import SiteFooter from "@/components/site/SiteFooter";
import SiteNav from "@/components/site/SiteNav";
import HomeHero from "@/components/home/HomeHero";
import { HomeStats, HomeSteps } from "@/components/home/HomeNumbers";
import { HomeCoverage, HomeMeasure, HomeSpotlights, HomeWho } from "@/components/home/HomeStory";
import { HomeReviewCta, HomeSources } from "@/components/home/HomeTrust";
import type { City } from "@/lib/cities";
import { homeData } from "@/lib/home";
import type { NeighbourhoodSummary } from "@/lib/neighbourhoodTypes";

/** The home page ("Map first" design): sells CheckArea and sends people to explore or review. */
export default function HomePage({ city, neighbourhoods }: { city: City; neighbourhoods: NeighbourhoodSummary[] }) {
  const data = homeData(neighbourhoods);
  return (
    <div className="hp">
      <SiteNav active="home" city={city} />
      <main>
        <HomeHero key={city.id} city={city} areas={data.all} featured={data.featured} />
        <HomeStats city={city} data={data} />
        <HomeSteps city={city} areaCount={data.all.length} />
        <HomeMeasure />
        <HomeWho />
        <HomeSpotlights data={data} />
        <HomeCoverage city={city} data={data} />
        <HomeSources data={data} />
        <HomeReviewCta city={city} data={data} />
      </main>
      <SiteFooter />
    </div>
  );
}

import "./HomePage.css";
import SiteFooter from "@/components/site/SiteFooter";
import SiteNav from "@/components/site/SiteNav";
import HomeHero from "@/components/home/HomeHero";
import { HomeStats, HomeSteps } from "@/components/home/HomeNumbers";
import { HomeCoverage, HomeMeasure, HomeSpotlights, HomeWho } from "@/components/home/HomeStory";
import { HomeReviewCta, HomeSources } from "@/components/home/HomeTrust";
import { homeData } from "@/lib/home";
import type { NeighbourhoodSummary } from "@/lib/neighbourhoodTypes";

/** The home page ("Map first" design): sells CheckArea and sends people to explore or review. */
export default function HomePage({ neighbourhoods }: { neighbourhoods: NeighbourhoodSummary[] }) {
  const data = homeData(neighbourhoods);
  return (
    <div className="hp">
      <SiteNav active="home" />
      <main>
        <HomeHero areas={data.all} featured={data.featured} />
        <HomeStats data={data} />
        <HomeSteps areaCount={data.all.length} />
        <HomeMeasure />
        <HomeWho />
        <HomeSpotlights data={data} />
        <HomeCoverage data={data} />
        <HomeSources data={data} />
        <HomeReviewCta data={data} />
      </main>
      <SiteFooter />
    </div>
  );
}

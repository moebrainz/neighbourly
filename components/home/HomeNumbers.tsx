import { MAP_SCORES, THINGS_SCORED, formatDate, type HomeData } from "@/lib/home";
import type { City } from "@/lib/cities";
import { SCORE_KEYS } from "@/lib/neighbourhoodTypes";

/** The platform in numbers, all worked out from the live area list. */
export function HomeStats({ city, data }: { city: City; data: HomeData }) {
  const last = formatDate(data.lastReviewAt);
  const stats: [string | number, string, string][] = [
    [data.all.length, "Neighbourhoods listed", `Across ${data.lgaCount} ${city.unitText}${data.lgaCount === 1 ? "" : "s"}`],
    [data.totalReviews, "Resident reviews", last ? `Latest ${last}` : "Be the first to add one"],
    [data.reviewed.length, "Areas with reviews", `${data.listedOnly.length} still waiting`],
    [THINGS_SCORED, "Things scored", `${SCORE_KEYS.length} resident ratings + ${MAP_SCORES} from map data`],
    [data.carriers.length, "Mobile networks rated", data.carriers.join(", ")],
    ["100%", "Free to use", "No sign-up needed"],
  ];
  return (
    <section className="hp-stats" aria-label="CheckArea in numbers">
      {stats.map(([value, label, note]) => (
        <div key={label} className="hp-stat">
          <b>{value}</b>
          <span>{label}</span>
          <small>{note}</small>
        </div>
      ))}
    </section>
  );
}

/** Three steps from search to decision. Each one describes something the site does today. */
export function HomeSteps({ city, areaCount }: { city: City; areaCount: number }) {
  const steps = [
    ["Search", `Type an area or ${city.unitText}. ${areaCount} ${city.name} areas are listed.`],
    ["Compare", "Put up to 4 areas side by side, ranked for what you're doing."],
    ["Decide", "See what residents say, how far help is, and how many reviews it rests on."],
  ];
  return (
    <section className="hp-steps" aria-labelledby="hp-steps-title">
      <h2 id="hp-steps-title" className="hp-sr">
        How CheckArea works
      </h2>
      <ol>
        {steps.map(([title, text], i) => (
          <li key={title}>
            <b aria-hidden>{i + 1}</b>
            <span>
              <h3>{title}</h3>
              <p>{text}</p>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

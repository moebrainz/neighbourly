import "./CityChooser.css";
import Icon from "@/components/explore/Icon";
import CitySketch from "@/components/home/CitySketch";
import { CITY_LIST, type City, type CityId } from "@/lib/cities";
import { centreOf, displayName, plural } from "@/lib/home";
import type { NeighbourhoodSummary } from "@/lib/neighbourhoodTypes";

/** First thing a new visitor sees: which city do you want to check? */
export default function CityChooser({ areas }: { areas: Record<CityId, NeighbourhoodSummary[]> }) {
  return (
    <div className="hp cc">
      <header className="cc-top">
        <span className="hp-brand">
          <i>C</i>CheckArea
        </span>
        <h1 className="hp-h1">
          Which city are you <span className="hp-hl">checking?</span>
        </h1>
        <p>See what power, safety, flooding and roads are like before you move, buy or open a business.</p>
      </header>
      <main>
        <div className="cc-grid">
        {CITY_LIST.map((c) => (
          <CityPanel key={c.id} city={c} areas={areas[c.id]} />
        ))}
        </div>
      </main>
      <p className="cc-foot">You can switch city at any time from the top of the page.</p>
    </div>
  );
}

function CityPanel({ city, areas }: { city: City; areas: NeighbourhoodSummary[] }) {
  const reviews = areas.reduce((s, n) => s + n.reviews, 0);
  const pins = areas.flatMap((n) => {
    const center = centreOf(n);
    return center ? [{ slug: n.slug, name: displayName(n.name), center, label: "", established: true }] : [];
  });
  return (
    <a href={`/?city=${city.id}`} className="cc-city" aria-label={`Check areas in ${city.name}`}>
      {/* Decorative: the whole panel is one link, so the pins aren't. */}
      <span className="cc-map" aria-hidden>
        <CitySketch city={city} pins={pins} decorative />
      </span>
      <span className="cc-body">
        <b>{city.name}</b>
        <span className="cc-known">{city.known} and more</span>
        <small>
          {plural(areas.length, "area")} · {reviews ? plural(reviews, "resident review") : "waiting for first reviews"}
        </small>
      </span>
      <span className="cc-go" aria-hidden>
        <Icon name="arrow-right" size={26} />
      </span>
    </a>
  );
}

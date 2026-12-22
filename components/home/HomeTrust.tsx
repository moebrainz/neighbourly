import Link from "next/link";
import Icon, { type IconName } from "@/components/explore/Icon";
import { SectionHead } from "@/components/home/HomeStory";
import type { City } from "@/lib/cities";
import { MIN_RELIABLE_REVIEWS, SCORE_KEYS } from "@/lib/neighbourhoodTypes";
import { formatDate, type HomeData } from "@/lib/home";

const SOURCES: [IconName, string, string][] = [
  ["users", "Resident feedback", `People who live in an area rate ${SCORE_KEYS.length} things from 1 to 5: power, safety, flooding, roads, transport, markets and network.`],
  ["map", "OpenStreetMap", "Hospitals, police and fire stations, markets, schools, banks and pharmacies come from open map data, where they have been mapped."],
  ["navigation", "Mapbox road routing", "Drive times to emergency services are worked out on the real road network, not as the crow flies."],
];

const METHOD: [string, string][] = [
  ["Overall score", `The plain average of the ${SCORE_KEYS.length} resident ratings. All of them count the same.`],
  ["Emergency access", "Hospital 50%, police 30%, fire station 20%. 5 minutes or less scores 5; 25 minutes or more scores 1. Not part of Overall."],
  ["Review threshold", `Fewer than ${MIN_RELIABLE_REVIEWS} reviews is an early signal. ${MIN_RELIABLE_REVIEWS} or more is established.`],
  ["Missing data", "Areas nobody has reviewed show “Not reviewed yet”, never a made-up score."],
  ["Best for", "The relocating, buying and business views re-weight the same ratings."],
];

export function HomeSources({ data }: { data: HomeData }) {
  const lastReview = formatDate(data.lastReviewAt);
  const lastMap = formatDate(data.lastMapDataAt);
  return (
    <section className="hp-sec hp-src" id="how" aria-labelledby="hp-src-title">
      <SectionHead
        id="hp-src-title"
        eyebrow="How it works"
        title={<>Where our neighbourhood <span className="hp-hl">data comes from.</span></>}
        sub="CheckArea combines what residents tell us with open map data. Reviews are not independently checked, and we say so."
      />
      <ol className="hp-srcgrid">
        {SOURCES.map(([icon, title, text]) => (
          <li key={title} className="hp-srccard">
            <span className="hp-micon">
              <Icon name={icon} size={22} />
            </span>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
      <div className="hp-method">
        <h3>How scores are worked out</h3>
        <dl>
          {METHOD.map(([term, text]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
        <p className="hp-updated">
          <Icon name="clock" size={15} />
          {lastReview && <span>Latest review {lastReview}</span>}
          {lastMap && <span>Map data worked out {lastMap}</span>}
          <Link href="/about#scores">Read the full method</Link>
        </p>
      </div>
    </section>
  );
}

const RATE: [IconName, string][] = [
  ["zap", "Power"],
  ["shield", "Safety"],
  ["droplets", "Flooding"],
  ["route", "Roads"],
  ["bus", "Transport"],
  ["shopping-basket", "Markets"],
  ["signal", "Network"],
  ["ambulance", "Emergency access"],
];

export function HomeReviewCta({ city, data }: { city: City; data: HomeData }) {
  return (
    <section className="hp-sec hp-cta" aria-labelledby="hp-cta-title">
      <div>
        <p className="hp-eyebrow">Lived in {city.name}?</p>
        <h2 id="hp-cta-title" className="hp-h2">
          You know your neighbourhood <span className="hp-hl">better than anyone.</span>
        </h2>
        <p className="hp-sub">
          Your everyday experience can help someone else decide where to live. Share what you know
          about power, safety, flooding, roads, transport and more.
        </p>
        <div className="hp-ctas">
          <Link href="/form" className="hp-btn">
            Share your neighbourhood experience <Icon name="arrow-right" size={16} />
          </Link>
          <small className="hp-note">
            <Icon name="clock" size={14} /> Takes a few minutes. No account needed.
          </small>
        </div>
      </div>
      <div className="hp-cta-panel">
        <h3>What you&apos;ll rate</h3>
        <ul>
          {RATE.map(([icon, label]) => (
            <li key={label}>
              <Icon name={icon} size={16} /> {label}
            </li>
          ))}
        </ul>
        {data.listedOnly.length > 0 && (
          <p>
            {data.listedOnly.length} of {data.all.length} listed areas have no reviews yet.
          </p>
        )}
      </div>
    </section>
  );
}

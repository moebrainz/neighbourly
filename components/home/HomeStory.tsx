import Link from "next/link";
import type { ReactNode } from "react";
import Icon, { type IconName } from "@/components/explore/Icon";
import CitySketch, { type SketchPin } from "@/components/home/CitySketch";
import { MIN_RELIABLE_REVIEWS, type NeighbourhoodSummary } from "@/lib/neighbourhoodTypes";
import { AMENITY_RADIUS_KM } from "@/lib/placeCategories";
import { cityOfUnit, unitLabel, type City } from "@/lib/cities";
import {
  SCORE_ICON,
  SCORE_LABEL,
  centreOf,
  confidence,
  displayName,
  f1,
  keyIndicators,
  plural,
  tone,
  type HomeData,
} from "@/lib/home";

export function SectionHead({ id, eyebrow, title, sub }: { id: string; eyebrow: string; title: ReactNode; sub?: ReactNode }) {
  return (
    <div className="hp-shead">
      <p className="hp-eyebrow">{eyebrow}</p>
      <h2 id={id} className="hp-h2">
        {title}
      </h2>
      {sub && <p className="hp-sub">{sub}</p>}
    </div>
  );
}

const MEASURE: { group: string; items: [IconName, string, string][] }[] = [
  {
    group: "Living conditions",
    items: [
      ["zap", "Power", "Daily supply, outages and your electricity band (A to D)."],
      ["shield", "Safety", "How safe the streets and estates feel to the people who live there."],
      ["droplets", "Flooding", "How often the area floods in the rainy season."],
      ["route", "Roads", "The state of the roads you'd use every day."],
      ["bus", "Transport", "How easy it is to get around, and what it costs."],
    ],
  },
  {
    group: "Everyday access",
    items: [
      ["ambulance", "Emergency access", "Drive time by road to the nearest hospital, police and fire station."],
      ["shopping-basket", "Markets and amenities", `Markets, pharmacies, schools and banks within ${AMENITY_RADIUS_KM} km.`],
      ["signal", "Mobile network", "MTN, Airtel, Glo and 9mobile signal, rated by residents."],
    ],
  },
];

export function HomeMeasure() {
  return (
    <section className="hp-sec hp-measure" id="measure" aria-labelledby="hp-measure-title">
      <SectionHead
        id="hp-measure-title"
        eyebrow="What we measure"
        title={<>Understand what <span className="hp-hl">everyday life</span> looks like.</>}
        sub="The things that shape how a neighbourhood works for the people who live there."
      />
      {MEASURE.map(({ group, items }) => (
        <div key={group} className="hp-mgroup">
          <h3 className="hp-glabel">{group}</h3>
          <ul className="hp-mgrid">
            {items.map(([icon, title, text]) => (
              <li key={title} className="hp-mcard">
                <span className="hp-micon">
                  <Icon name={icon} size={22} />
                </span>
                <div>
                  <b>{title}</b>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

const WHO: [IconName, string, string, string, string][] = [
  ["house", "Relocating", "Find an area that supports your everyday life.", "Explore areas", "/neighbourhood?for=relocating"],
  ["key-round", "Buying a home", "Check flood risk, security and roads before a property decision.", "Compare areas", "/neighbourhood?for=buying#compare"],
  ["store", "Business location", "Understand access, infrastructure and nearby amenities.", "Find locations", "/neighbourhood?for=business"],
];

export function HomeWho() {
  return (
    <section className="hp-sec hp-who" id="who" aria-labelledby="hp-who-title">
      <SectionHead
        id="hp-who-title"
        eyebrow="Who it's for"
        title={<>What brings you to <span className="hp-hl">CheckArea?</span></>}
        sub="Areas are re-ranked by what matters most to you."
      />
      <div className="hp-wgrid">
        {WHO.map(([icon, title, text, cta, href]) => (
          <Link key={title} href={href} className="hp-wcard">
            <span className="hp-micon">
              <Icon name={icon} size={26} />
            </span>
            <h3>{title}</h3>
            <p>{text}</p>
            <span className="hp-more">
              {cta} <Icon name="arrow-right" size={16} />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function SpotCard({ area }: { area: NeighbourhoodSummary }) {
  const conf = confidence(area);
  const centre = centreOf(area);
  const hospital = area.access?.nearest.hospital;
  const name = displayName(area.name);
  return (
    <li className="hp-spot">
      {centre && (
        <div className="hp-spot-map">
          {/* Lime pin, as on the other maps. */}
          <CitySketch city={cityOfUnit(area.lga)} focus={centre} pins={[{ slug: area.slug, name, center: centre, label: "", established: true }]} />
        </div>
      )}
      <div className="hp-spot-body">
        <div className="hp-spot-top">
          <div>
            <h3>
              <Link href={`/neighbourhood/${area.slug}`} className="hp-spot-link">
                {name}
              </Link>
            </h3>
            <small>{unitLabel(area.lga)}</small>
          </div>
          {area.overall != null && (
            <p className="hp-spot-score" aria-label={`Overall ${f1(area.overall)} out of 5`}>
              <b>{f1(area.overall)}</b>
              <small>/5</small>
            </p>
          )}
        </div>
        <p className={`hp-conf hp-conf-${conf.key}`}>
          <Icon name="info" size={14} /> {conf.label} · {plural(area.reviews, "review")}
        </p>
        <ul className="hp-spot-ind" aria-label="Strongest and weakest ratings">
          {keyIndicators(area).map(([k, v]) => (
            <li key={k} className={`hp-t-${tone(v)}`}>
              <Icon name={SCORE_ICON[k]} size={15} /> {SCORE_LABEL[k]} <b>{v}/5</b>
            </li>
          ))}
        </ul>
        {hospital && (
          <p className="hp-spot-near">
            <Icon name="hospital" size={15} /> Nearest hospital {hospital.driveMinutes} min by road
          </p>
        )}
        <span className="hp-more" aria-hidden>
          View neighbourhood <Icon name="arrow-right" size={16} />
        </span>
      </div>
    </li>
  );
}

export function HomeSpotlights({ data }: { data: HomeData }) {
  const spots = data.reviewed.slice(0, 3);
  if (!spots.length) return null;
  const allEarly = spots.every((n) => n.reviews < MIN_RELIABLE_REVIEWS);
  return (
    <section className="hp-sec hp-spots" id="areas" aria-labelledby="hp-spots-title">
      <SectionHead
        id="hp-spots-title"
        eyebrow="Neighbourhood spotlights"
        title={<>Get to know <span className="hp-hl">the neighbourhoods.</span></>}
        sub={
          allEarly
            ? `The highest-scoring reviewed areas so far. Each has fewer than ${MIN_RELIABLE_REVIEWS} reviews, so treat these scores as an early signal.`
            : "The highest-scoring reviewed areas so far, with how many reviews each score rests on."
        }
      />
      <ul className="hp-sgrid">
        {spots.map((n) => (
          <SpotCard key={n.slug} area={n} />
        ))}
      </ul>
      <Link href="/neighbourhood" className="hp-more hp-link-all">
        View all {data.all.length} neighbourhoods <Icon name="arrow-right" size={16} />
      </Link>
    </section>
  );
}

export function HomeCoverage({ city, data }: { city: City; data: HomeData }) {
  const early = data.reviewed.filter((n) => n.reviews < MIN_RELIABLE_REVIEWS).length;
  const established = data.reviewed.length - early;
  const pins: SketchPin[] = data.all.flatMap((n) => {
    const center = centreOf(n);
    if (!center) return [];
    return [{
      slug: n.slug,
      name: displayName(n.name),
      center,
      label: n.overall == null ? "listed, not reviewed yet" : `${f1(n.overall)} from ${plural(n.reviews, "review")}`,
      muted: n.overall == null,
      established: n.reviews >= MIN_RELIABLE_REVIEWS,
    }];
  });
  return (
    <section className="hp-sec hp-cover" id="coverage" aria-labelledby="hp-cover-title">
      <div className="hp-cover-text">
        <SectionHead
          id="hp-cover-title"
          eyebrow="Coverage"
          title={<>Help us build a better picture <span className="hp-hl">of {city.name}.</span></>}
          sub="Some neighbourhoods have resident feedback. Others are listed and waiting for people like you to share what everyday life is really like."
        />
        <ul className="hp-legend" aria-label="Map key">
          <li>
            <i className="hp-lg-rev" aria-hidden /> Reviewed, early signal (1–{MIN_RELIABLE_REVIEWS - 1} reviews) <b>{early}</b>
          </li>
          <li>
            <i className="hp-lg-est" aria-hidden /> Reviewed, {MIN_RELIABLE_REVIEWS}+ reviews <b>{established}</b>
          </li>
          <li>
            <i className="hp-lg-listed" aria-hidden /> Listed, waiting for residents <b>{data.listedOnly.length}</b>
          </li>
        </ul>
        <ul className="hp-lgas" aria-label={`Areas reviewed per ${city.unit}`}>
          {data.byLga.slice(0, 6).map((l) => (
            <li key={l.lga}>
              <span>{l.lga}</span>
              <span className="hp-lbar" aria-hidden>
                <i style={{ width: `${(l.reviewed / l.listed) * 100}%` }} />
              </span>
              <small>
                {l.reviewed} of {l.listed} reviewed
              </small>
            </li>
          ))}
        </ul>
        <div className="hp-ctas">
          <Link href="/neighbourhood" className="hp-btn">
            Explore {city.name} coverage
          </Link>
          <Link href="/form" className="hp-btn hp-btn-ghost">
            Review your neighbourhood
          </Link>
        </div>
      </div>
      <div className="hp-cover-map">
        <CitySketch city={city} pins={pins} showNames label={`Map of ${city.name}: ${data.reviewed.length} reviewed areas and ${data.listedOnly.length} listed areas`} />
      </div>
    </section>
  );
}

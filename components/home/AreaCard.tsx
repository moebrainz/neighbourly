import Link from "next/link";
import Icon from "@/components/explore/Icon";
import type { NeighbourhoodSummary, ScoreKey } from "@/lib/neighbourhoodTypes";
import { SCORE_ICON, SCORE_LABEL, confidence, displayName, f1, plural, tone, toneWord } from "@/lib/home";

const SHOWN: ScoreKey[] = ["power", "security", "flooding"];

/** One reviewed area's headline numbers, as shown over the hero map. */
export default function AreaCard({ area }: { area: NeighbourhoodSummary }) {
  if (!area.scores || area.overall == null) return null;
  const conf = confidence(area);
  const hospital = area.access?.nearest.hospital;
  const name = displayName(area.name);
  return (
    <article className="hp-ac" aria-label={`${name} at a glance`}>
      <div className="hp-ac-top">
        <div>
          <small>{area.lga} LGA</small>
          <p className="hp-ac-name">{name}</p>
        </div>
        <p className="hp-ac-score">
          <b>{f1(area.overall)}</b>
          <small>/5 overall</small>
        </p>
      </div>
      <p className={`hp-conf hp-conf-${conf.key}`}>
        <Icon name="info" size={14} /> {conf.label} · {plural(area.reviews, "review")}
      </p>
      <ul className="hp-ac-rows">
        {SHOWN.map((k) => {
          const v = area.scores![k];
          return (
            <li key={k}>
              <Icon name={SCORE_ICON[k]} size={16} />
              <span>{SCORE_LABEL[k]}</span>
              <span className="hp-bar" aria-hidden>
                <i className={`hp-t-${tone(v)}`} style={{ width: `${v * 20}%` }} />
              </span>
              <b className={`hp-t-${tone(v)}`}>
                {v}/5 <em>{toneWord(v)}</em>
              </b>
            </li>
          );
        })}
      </ul>
      <div className="hp-ac-foot">
        {hospital && (
          <span>
            <Icon name="hospital" size={15} /> Hospital {hospital.driveMinutes} min by road
          </span>
        )}
        {area.bestCarrier && (
          <span>
            <Icon name="signal" size={15} /> Best network: {area.bestCarrier}
          </span>
        )}
      </div>
      <Link className="hp-more" href={`/neighbourhood/${area.slug}`}>
        View {name} <Icon name="arrow-right" size={15} />
      </Link>
    </article>
  );
}

import Link from "next/link";
import type { ReactNode } from "react";
import Icon from "@/components/explore/Icon";
import type { NeighbourhoodSummary, ScoreKey } from "@/lib/neighbourhoodTypes";
import { unitLabel } from "@/lib/cities";
import { SCORE_ICON, SCORE_LABEL, confidence, displayName, f1, plural, tone, toneWord } from "@/lib/home";

const SHOWN: ScoreKey[] = ["power", "security", "flooding"];

/**
 * One area's headline numbers, as shown over the hero map. An area nobody has
 * reviewed shows what we know from map data and asks for a review instead of a score.
 */
export default function AreaCard({
  area,
  note,
  children,
}: {
  area: NeighbourhoodSummary;
  /** A short line above the name, e.g. why this area is shown. */
  note?: string;
  /** Extra controls at the bottom, e.g. "Show the area nearest me". */
  children?: ReactNode;
}) {
  const conf = confidence(area);
  const hospital = area.access?.nearest.hospital;
  const name = displayName(area.name);
  const scored = area.scores != null && area.overall != null;
  return (
    <article className="hp-ac" aria-label={`${name} at a glance`}>
      {note && <p className="hp-ac-note">{note}</p>}
      <div className="hp-ac-top">
        <div>
          <small>{unitLabel(area.lga)}</small>
          <p className="hp-ac-name">{name}</p>
        </div>
        {scored && (
          <p className="hp-ac-score">
            <b>{f1(area.overall!)}</b>
            <small>/5 overall</small>
          </p>
        )}
      </div>
      <p className={`hp-conf hp-conf-${conf.key}`}>
        <Icon name="info" size={14} /> {conf.label}
        {area.reviews > 0 && ` · ${plural(area.reviews, "review")}`}
      </p>
      {scored ? (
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
      ) : (
        <p className="hp-ac-empty">
          Nobody has rated {name} yet, so it has no scores. Know it well?{" "}
          <Link href="/form">Be the first to review it</Link>.
        </p>
      )}
      {(hospital || area.bestCarrier) && (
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
      )}
      <Link className="hp-more" href={`/neighbourhood/${area.slug}`}>
        View {name} <Icon name="arrow-right" size={15} />
      </Link>
      {children}
    </article>
  );
}

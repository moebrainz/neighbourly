import Icon from "./Icon";
import {
  band,
  confidence,
  confidenceLabel,
  fmt,
  interpret,
  value,
  type Area,
  type Category,
} from "@/lib/explore";

/** A score in a coloured box: green 4+, amber 3–3.9, red under 3, grey for no data. */
export function ScoreBadge({ v, size }: { v: number | null; size?: "lg" | "xl" }) {
  return (
    <span className={`ex-badge ${band(v)} ${size ?? ""}`}>
      {fmt(v)}
      <span className="ex-sr"> out of 5</span>
    </span>
  );
}

/** How much to trust an area's scores, from its number of reviews. */
export function ConfidenceTag({ n, short }: { n: Area; short?: boolean }) {
  const c = confidence(n);
  const icon = c === "none" ? "circle-help" : c === "low" ? "triangle-alert" : "check";
  const label =
    short && c !== "ok" ? (c === "none" ? "No reviews" : "Early signal") : confidenceLabel(n);
  return (
    <span className={`ex-ctag ${c}`} title={c === "low" ? "Fewer than 3 reviews: one person's view can move these scores a lot" : undefined}>
      <Icon name={icon} size={13} />
      {label}
    </span>
  );
}

export const MapDataTag = () => (
  <em className="ex-src" title="From OpenStreetMap and Mapbox, not resident reviews">
    Map data
  </em>
);

/** One category as a labelled progress bar with its meaning. */
export function ScoreBar({ c, n, compact }: { c: Category; n: Area; compact?: boolean }) {
  const v = value(n, c.key);
  const b = band(v);
  return (
    <div className={`ex-bar-row ${compact ? "compact" : ""}`}>
      <div className="ex-bar-l">
        <Icon name={c.icon} size={16} />
        <span>{c.label}</span>
        {c.source === "map" && <MapDataTag />}
      </div>
      <div
        className="ex-bar"
        role="meter"
        aria-label={c.label}
        aria-valuemin={0}
        aria-valuemax={5}
        aria-valuenow={v ?? 0}
        aria-valuetext={v == null ? "No data yet" : `${fmt(v)} out of 5, ${interpret(c, v)}`}
      >
        <i className={b} style={{ width: `${v == null ? 0 : (v / 5) * 100}%` }} />
      </div>
      <div className={`ex-bar-v ${b}`}>
        <b>{fmt(v)}</b>
        {!compact && <small>{interpret(c, v)}</small>}
      </div>
    </div>
  );
}

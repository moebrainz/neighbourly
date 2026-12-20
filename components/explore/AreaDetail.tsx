"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Icon, { type IconName } from "./Icon";
import { MapDataTag } from "./Bits";
import {
  CATEGORIES,
  band,
  bestNetworks,
  powerBandText,
  displayName,
  fmt,
  formatDate,
  reviewFormUrl,
  value,
  type Area,
} from "@/lib/explore";
import { CARRIERS, MIN_RELIABLE_REVIEWS, type ReviewComment } from "@/lib/neighbourhoodTypes";
import { EMERGENCY_CATEGORIES, type EmergencyCategory } from "@/lib/placeCategories";

/** Each carrier's average signal rating, with the best one(s) marked. */
function NetworkList({ n }: { n: Area }) {
  const best = bestNetworks(n);
  return (
    <div className="ex-nets">
      <h5>
        <Icon name="signal" size={14} />
        Mobile networks
        <span>{best.length ? `Best: ${best.join(", ")}` : "No data"}</span>
      </h5>
      <ul>
        {CARRIERS.map((c) => {
          const v = n.carriers?.[c.key] ?? null;
          const top = best.includes(c.label);
          return (
            <li key={c.key} className={`${band(v)} ${top ? "top" : ""}`}>
              <span>{c.label}</span>
              <b>{v == null ? "No data" : fmt(v)}</b>
              {top && <small>Best</small>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Doing well (4+), needs work (under 3) and not enough data, from the real scores only. */
export function Strengths({ n }: { n: Area }) {
  if (!n.scores) return null;
  const all = CATEGORIES.map((c) => ({ c, v: value(n, c.key) }));
  const groups: { cls: string; icon: IconName; title: string; items: typeof all; empty: string }[] = [
    { cls: "good", icon: "thumbs-up", title: "Doing well", items: all.filter((x) => x.v != null && x.v >= 4), empty: "Nothing scores 4 or more yet" },
    { cls: "poor", icon: "triangle-alert", title: "Needs work", items: all.filter((x) => x.v != null && x.v < 3), empty: "Nothing scores below 3" },
    { cls: "none", icon: "circle-help", title: "Not enough data", items: all.filter((x) => x.v == null), empty: "" },
  ];
  return (
    <>
      <div className="ex-sw">
        {groups
          .filter((g) => g.items.length || g.cls !== "none")
          .map((g) => (
            <div key={g.cls} className={`ex-sw-c ${g.cls}`}>
              <h4>
                <Icon name={g.icon} size={15} />
                {g.title}
              </h4>
              <ul>
                {g.items.length === 0 && <li className="ex-muted">{g.empty}</li>}
                {g.items.map(({ c, v }) => (
                  <li key={c.key}>
                    <Icon name={c.icon} size={14} />
                    {c.label}
                    {v != null && <b>{fmt(v)}</b>}
                    {c.source === "map" && <MapDataTag />}
                  </li>
                ))}
              </ul>
            </div>
          ))}
      </div>
      <p className="ex-pband">
        <Icon name="zap" size={14} />
        Electricity band:{" "}
        <b>{powerBandText(n) ?? "Not reported yet"}</b>
      </p>
      <NetworkList n={n} />
      <p className="ex-note">
        <Icon name="info" size={14} />
        <span>
          From {n.reviews} resident review{n.reviews === 1 ? "" : "s"}
          {n.access ? " and map data" : ""}.
          {n.reviews < MIN_RELIABLE_REVIEWS &&
            ` With fewer than ${MIN_RELIABLE_REVIEWS} reviews, one person's view can move a score a lot.`}
        </span>
      </p>
    </>
  );
}

const EM: Record<EmergencyCategory, { label: string; icon: IconName; color: string }> = {
  hospital: { label: "Hospital", icon: "hospital", color: "#DC6262" },
  police: { label: "Police station", icon: "shield-check", color: "#2563EB" },
  fire: { label: "Fire station", icon: "flame", color: "#D97706" },
};
export const EMERGENCY_STYLE = EM;

/** Nearest hospital, police and fire station, with an honest note on what the times mean. */
export function EmergencyCards({ n }: { n: Area }) {
  if (!n.access) {
    return (
      <div className="ex-empty">
        <Icon name="ambulance" size={22} />
        <p>
          {n.emergencyRating != null
            ? `Residents rate emergency access ${n.emergencyRating.toFixed(1)} out of 5. Drive times to the nearest hospital, police and fire station appear once the area is mapped.`
            : "Drive times to the nearest hospital, police and fire station appear once this area is mapped."}
        </p>
      </div>
    );
  }
  return (
    <>
      <div className="ex-em">
        {EMERGENCY_CATEGORIES.map((k) => {
          const p = n.access!.nearest[k];
          const named = p && !/^unnamed\b/i.test(p.name.trim());
          return (
            <div className="ex-em-c" key={k}>
              <span className="ex-em-ic" style={{ color: EM[k].color, background: `${EM[k].color}14` }}>
                <Icon name={EM[k].icon} size={18} />
              </span>
              <div>
                <small>{EM[k].label}</small>
                <b className={named ? "" : "ex-muted"}>{p ? (named ? p.name : "Name not recorded") : "None found within 30 km"}</b>
                {p && (
                  <span className="ex-em-meta">
                    {p.distanceKm} km · {p.estimated ? "about " : "~"}
                    {p.driveMinutes} min drive{p.estimated ? " (estimated from distance)" : ""}
                  </span>
                )}
                <span className="ex-em-meta ex-muted">
                  <Icon name="phone" size={12} />
                  Contact details not available
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <p className="ex-note">
        <Icon name="info" size={14} />
        <span>
          Drive times are road estimates without live traffic, worked out on {formatDate(n.access.computedAt)}. They
          are not emergency response times, and don&apos;t guarantee a service is open or available.
        </span>
      </p>
    </>
  );
}

type ReviewState = { status: "loading" } | { status: "error" } | { status: "ok"; comments: ReviewComment[] };
// Comments already fetched this visit, so reopening an area doesn't refetch.
const cache = new Map<string, ReviewComment[]>();

/** Written reviews, fetched when an area is opened (the list only carries summaries). */
export function Reviews({ n }: { n: Area }) {
  const [state, setState] = useState<ReviewState>(() =>
    cache.has(n.slug) ? { status: "ok", comments: cache.get(n.slug)! } : { status: "loading" },
  );
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (n.reviews === 0 || cache.has(n.slug)) return;
    let live = true;
    setState({ status: "loading" });
    fetch(`/api/neighbourhoods/${encodeURIComponent(n.slug)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((j) => {
        const comments: ReviewComment[] = j?.data?.comments ?? [];
        cache.set(n.slug, comments);
        if (live) setState({ status: "ok", comments });
      })
      .catch(() => live && setState({ status: "error" }));
    return () => {
      live = false;
    };
  }, [n.slug, n.reviews, attempt]);

  const name = displayName(n.name);
  let body;
  if (n.reviews === 0) {
    body = (
      <div className="ex-empty">
        <Icon name="message-square" size={22} />
        <p>No reviews yet. If you live or work in {name}, yours would be the first.</p>
      </div>
    );
  } else if (state.status === "loading") {
    body = (
      <div className="ex-rev ex-skel" aria-busy="true" aria-label="Loading reviews">
        <i style={{ width: "40%" }} />
        <i style={{ width: "90%" }} />
        <i style={{ width: "70%" }} />
      </div>
    );
  } else if (state.status === "error") {
    body = (
      <div className="ex-empty" role="alert">
        <Icon name="triangle-alert" size={22} />
        <p>Couldn&apos;t load reviews.</p>
        <button type="button" className="ex-btn ghost sm" onClick={() => setAttempt((a) => a + 1)}>
          <Icon name="rotate-ccw" size={14} />
          Try again
        </button>
      </div>
    );
  } else if (state.comments.length === 0) {
    body = (
      <div className="ex-empty">
        <Icon name="message-square" size={22} />
        <p>
          {n.reviews} resident{n.reviews === 1 ? "" : "s"} rated {name} but didn&apos;t leave a written comment.
        </p>
      </div>
    );
  } else {
    body = state.comments.slice(0, 3).map((c) => (
      <article className="ex-rev" key={c.id}>
        <div className="ex-rev-h">
          <span className="ex-avatar">
            <Icon name="users" size={16} />
          </span>
          <div>
            <b>Resident</b>
            <small>
              {c.tenureYears ? `Lived here ${c.tenureYears} · ` : ""}
              {formatDate(c.createdAt)}
            </small>
          </div>
        </div>
        <p>“{c.comment}”</p>
        {c.transportCostRange && (
          <div className="ex-rev-f">
            <Icon name="bus" size={13} />
            Daily transport {c.transportCostRange}
          </div>
        )}
      </article>
    ));
  }
  return (
    <div className="ex-revs">
      {body}
      <Link href={reviewFormUrl(n)} className="ex-btn primary block">
        <Icon name="message-square" size={16} />
        Review {name}
      </Link>
    </div>
  );
}

/** The expanded view of one area: strengths and gaps, emergency services and reviews. */
export default function AreaDetail({ n, onCompare, inCompare, compareFull }: {
  n: Area;
  onCompare: () => void;
  inCompare: boolean;
  compareFull: boolean;
}) {
  return (
    <div className="ex-detail">
      <div className="ex-detail-col">
        <h4>
          <Icon name="thumbs-up" size={15} />
          Strengths and gaps
        </h4>
        {n.scores ? (
          <Strengths n={n} />
        ) : (
          <div className="ex-empty">
            <Icon name="circle-help" size={22} />
            <p>
              Nobody has reviewed {displayName(n.name)} yet, so there are no scores for power, security, flooding
              and the rest.
            </p>
          </div>
        )}
      </div>
      <div className="ex-detail-col">
        <h4>
          <Icon name="ambulance" size={15} />
          Nearest emergency services
        </h4>
        <EmergencyCards n={n} />
      </div>
      <div className="ex-detail-col">
        <h4>
          <Icon name="message-square" size={15} />
          Resident reviews
        </h4>
        <Reviews n={n} />
        <div className="ex-detail-a">
          <Link href={`/neighbourhood/${n.slug}`} className="ex-btn ghost sm">
            Full profile
            <Icon name="chevron-right" size={14} />
          </Link>
          <button
            type="button"
            className={`ex-btn ghost sm ${inCompare ? "on" : ""}`}
            onClick={onCompare}
            disabled={!inCompare && compareFull}
            aria-pressed={inCompare}
          >
            <Icon name={inCompare ? "check" : "scale"} size={14} />
            {inCompare ? "In compare" : "Compare"}
          </button>
        </div>
      </div>
    </div>
  );
}


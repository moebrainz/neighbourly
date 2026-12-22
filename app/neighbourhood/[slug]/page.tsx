import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/components/site/SiteFooter";
import { cityOfUnit, unitLabel } from "@/lib/cities";
import SiteNav from "@/components/site/SiteNav";
import { notFound } from "next/navigation";
import { cache } from "react";
import {
  CARRIERS,
  MIN_RELIABLE_REVIEWS,
  SCORE_KEYS,
  getNeighbourhood,
  type ScoreKey,
} from "@/lib/neighbourhoods";
import {
  AMENITY_CATEGORIES,
  AMENITY_RADIUS_KM,
  EMERGENCY_CATEGORIES,
  PLACE_LABELS,
} from "@/lib/placeCategories";
import { minutesToScore } from "@/lib/scoring";
import { PROFILES, profileScore } from "@/lib/profiles";

export const dynamic = "force-dynamic";

// generateMetadata and the page both need the data; cache() makes it one query.
const load = cache((slug: string) => getNeighbourhood(slug));

const LABELS: Record<ScoreKey, { label: string; icon: string; note: string }> = {
  power: { label: "Power supply", icon: "⚡", note: "Grid power hours" },
  security: { label: "Security", icon: "🔒", note: "How safe residents feel" },
  flooding: { label: "Flooding", icon: "🌧", note: "Higher means less flooding" },
  roads: { label: "Roads", icon: "🛣", note: "Road surface and access" },
  transport: { label: "Transport", icon: "🚌", note: "Access to public transport" },
  market: { label: "Markets", icon: "🛒", note: "Nearby markets and shops" },
  network: { label: "Mobile network", icon: "📶", note: "Best carrier in the area" },
};

const scoreColor = (score: number): string => {
  if (score >= 4.0) return "#57B12D";
  if (score >= 3.0) return "#D9AE1A";
  if (score >= 2.0) return "#E8792B";
  return "#D64545";
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const n = await load(params.slug).catch(() => null);
  if (!n) return { title: "Neighbourhood not found | CheckArea" };
  return {
    title: `${n.name}, ${n.lga}: living there, rated by residents | CheckArea`,
    description:
      n.scores && n.overall != null
        ? `${n.name} in ${unitLabel(n.lga)} scores ${n.overall.toFixed(1)}/5 from ${n.reviews} resident review${n.reviews === 1 ? "" : "s"}: power ${n.scores.power}, security ${n.scores.security}, flooding ${n.scores.flooding}, network ${n.scores.network}.`
        : `${n.name} in ${unitLabel(n.lga)}, ${cityOfUnit(n.lga).name}: drive times to the nearest hospital, police and fire station, and amenities nearby. Live there? Add the first review.`,
  };
}

export default async function NeighbourhoodDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const n = await load(params.slug);
  if (!n) notFound();
  const scores = n.scores;

  return (
    <div className="nb-page">
      <SiteNav city={cityOfUnit(n.lga)} />
      <div className="nb-wrap">
        <Link href={`/neighbourhood?city=${cityOfUnit(n.lga).id}`} className="nb-back">
          ← All {cityOfUnit(n.lga).name} neighbourhoods
        </Link>

        <div className="nb-header">
          <div>
            <h1 className="nb-title">{n.name}</h1>
            <div className="nb-sub">{unitLabel(n.lga)}, {cityOfUnit(n.lga).name}</div>
          </div>
          {n.overall != null && (
            <div className="nb-overall" style={{ color: scoreColor(n.overall) }}>
              {n.overall.toFixed(1)}
              <small>/5</small>
            </div>
          )}
        </div>

        <div className="nb-chips">
          <span className="nb-chip">
            {n.reviews === 0
              ? "Not reviewed yet"
              : `${n.reviews} review${n.reviews === 1 ? "" : "s"}`}
          </span>
          {n.reviews > 0 && n.reviews < MIN_RELIABLE_REVIEWS && (
            <span className="nb-chip nb-chip-warn">
              Few reviews so far, scores may change
            </span>
          )}
          {n.trend != null && n.trend !== 0 && (
            <span className="nb-chip">
              {n.trend > 0 ? "↑ +" : "↓ "}
              {n.trend.toFixed(1)} in the last 30 days
            </span>
          )}
          {n.lastReviewAt && (
            <span className="nb-chip">Last review {formatDate(n.lastReviewAt)}</span>
          )}
        </div>

        {scores ? (
          <>
        <h2 className="nb-section-title">Best for</h2>
        <div className="nb-grid">
          {PROFILES.map((p) => {
            const v = profileScore(n, p) ?? 0;
            return (
              <Link
                key={p.id}
                href={`/neighbourhood?city=${cityOfUnit(n.lga).id}&for=${p.id}`}
                className="nb-tile nb-tile-link"
              >
                <div className="nb-tile-label">
                  <span>
                    {p.icon} {p.label}
                  </span>
                  <span className="nb-tile-score" style={{ color: scoreColor(v) }}>
                    {v.toFixed(1)}
                  </span>
                </div>
                <div className="nb-bar">
                  <div style={{ width: `${(v / 5) * 100}%`, background: scoreColor(v) }} />
                </div>
                <div className="nb-tile-note">{p.blurb}</div>
              </Link>
            );
          })}
        </div>

        <h2 className="nb-section-title">Scores</h2>
        <div className="nb-grid">
          {SCORE_KEYS.map((key) => {
            const v = scores[key];
            const meta = LABELS[key];
            return (
              <div key={key} className="nb-tile">
                <div className="nb-tile-label">
                  <span>
                    {meta.icon} {meta.label}
                  </span>
                  <span className="nb-tile-score" style={{ color: scoreColor(v) }}>
                    {v.toFixed(1)}
                  </span>
                </div>
                <div className="nb-bar">
                  <div
                    style={{ width: `${(v / 5) * 100}%`, background: scoreColor(v) }}
                  />
                </div>
                <div className="nb-tile-note">{meta.note}</div>
              </div>
            );
          })}
        </div>

          </>
        ) : (
          <div className="nb-unreviewed">
            <p>
              Nobody has reviewed {n.name} yet, so there are no resident scores
              for power, security, flooding, roads, transport, markets or mobile
              network. The emergency access and amenities below come from map
              data.
            </p>
            <Link href={`/form?estate=${encodeURIComponent(n.name)}&lga=${encodeURIComponent(n.lga)}`} className="nb-btn">
              + Be the first to review {n.name}
            </Link>
          </div>
        )}

        <h2 className="nb-section-title">Emergency access</h2>
        {n.access ? (
          <>
            <div className="nb-grid">
              {EMERGENCY_CATEGORIES.map((c) => {
                const p = n.access!.nearest[c];
                return (
                  <div key={c} className="nb-tile">
                    <div className="nb-tile-label">
                      <span>
                        {PLACE_LABELS[c].icon} Nearest {PLACE_LABELS[c].label.toLowerCase()}
                      </span>
                      <span
                        className="nb-tile-score"
                        style={{ color: p ? scoreColor(minutesToScore(p.driveMinutes)) : "var(--ink3)" }}
                      >
                        {p ? `${p.estimated ? "~" : ""}${p.driveMinutes}′` : "–"}
                      </span>
                    </div>
                    <div className="nb-tile-note">
                      {p
                        ? `${p.name} · ${p.distanceKm} km${p.estimated ? " · estimated drive time" : " · drive time with traffic"}`
                        : "None found within 30 km"}
                    </div>
                  </div>
                );
              })}
              <div className="nb-tile">
                <div className="nb-tile-label">
                  <span>🚑 Emergency score</span>
                  <span
                    className="nb-tile-score"
                    style={{ color: scoreColor(n.access.emergencyScore) }}
                  >
                    {n.access.emergencyScore.toFixed(1)}
                  </span>
                </div>
                <div className="nb-tile-note">
                  5 = help within 5 minutes, 1 = 25 minutes or more
                  {n.emergencyRating != null &&
                    ` · residents rate it ${n.emergencyRating.toFixed(1)}`}
                </div>
              </div>
            </div>

            <h2 className="nb-section-title">
              Amenities within {AMENITY_RADIUS_KM} km
            </h2>
            <div className="nb-grid">
              {AMENITY_CATEGORIES.map((c) => (
                <div key={c} className="nb-tile">
                  <div className="nb-tile-label">
                    <span>
                      {PLACE_LABELS[c].icon} {PLACE_LABELS[c].label}
                    </span>
                    <span className="nb-tile-score">{n.access!.amenities[c]}</span>
                  </div>
                </div>
              ))}
              <div className="nb-tile">
                <div className="nb-tile-label">
                  <span>🏪 Amenities score</span>
                  <span
                    className="nb-tile-score"
                    style={{ color: scoreColor(n.access.amenityScore) }}
                  >
                    {n.access.amenityScore.toFixed(1)}
                  </span>
                </div>
                <div className="nb-tile-note">
                  Based on the mix of amenities nearby
                </div>
              </div>
            </div>
            <p className="nb-source">
              Places from OpenStreetMap, drive times from Mapbox. Updated{" "}
              {formatDate(n.access.computedAt)}.
            </p>
          </>
        ) : (
          <p className="nb-empty">
            {n.emergencyRating != null
              ? `Residents rate emergency access ${n.emergencyRating.toFixed(1)}/5. `
              : ""}
            Drive times to the nearest hospital, police and fire station will
            appear once this area has been mapped.
          </p>
        )}

        <h2 className="nb-section-title">Mobile networks</h2>
        <div className="nb-grid">
          {CARRIERS.map((c) => {
            const v = n.carriers[c.key];
            return (
              <div key={c.key} className="nb-tile">
                <div className="nb-tile-label">
                  <span>{c.label}</span>
                  <span
                    className="nb-tile-score"
                    style={{ color: v == null ? "var(--ink3)" : scoreColor(v) }}
                  >
                    {v == null ? "–" : v.toFixed(1)}
                  </span>
                </div>
                <div className="nb-tile-note">
                  {v == null
                    ? "No ratings yet"
                    : c.label === n.bestCarrier
                      ? "Best in this area"
                      : " "}
                </div>
              </div>
            );
          })}
        </div>

        <h2 className="nb-section-title">What residents say</h2>
        {n.comments.length === 0 ? (
          <p className="nb-empty">No written comments yet.</p>
        ) : (
          <div className="nb-comments">
            {n.comments.map((c) => (
              <div key={c.id} className="nb-comment">
                <p>{c.comment}</p>
                <div className="nb-comment-meta">
                  {[
                    formatDate(c.createdAt),
                    c.street && c.street,
                    c.tenureYears && `Lived here: ${c.tenureYears}`,
                    c.transportCostRange && `Transport: ${c.transportCostRange}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="nb-actions">
          <Link href={`/form?estate=${encodeURIComponent(n.name)}&lga=${encodeURIComponent(n.lga)}`} className="nb-btn">
            + Review {n.name}
          </Link>
          <Link href={`/neighbourhood?city=${cityOfUnit(n.lga).id}`} className="nb-btn nb-btn-ghost">
            Compare other areas
          </Link>
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}

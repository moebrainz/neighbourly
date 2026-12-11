"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import LagosMap, { type MapHighlight, type MapPoint } from "@/components/LagosMap";
import { PROFILES, getProfile, profileScore, type Profile } from "@/lib/profiles";
import { LAGOS_BOUNDS } from "@/lib/lagos";
import {
  MIN_RELIABLE_REVIEWS,
  type NeighbourhoodScores,
  type NeighbourhoodSummary,
} from "@/lib/neighbourhoodTypes";
import { EMERGENCY_CATEGORIES, PLACE_LABELS } from "@/lib/placeCategories";

type Neighborhood = NeighbourhoodSummary;

interface Category {
  id: string;
  label: string;
  icon: string;
}

const CATEGORIES: Category[] = [
  { id: "all", label: "Overview", icon: "◈" },
  { id: "power", label: "Power", icon: "⚡" },
  { id: "security", label: "Security", icon: "🔒" },
  { id: "flooding", label: "Flooding", icon: "🌧" },
  { id: "roads", label: "Roads", icon: "🛣" },
  { id: "transport", label: "Transport", icon: "🚌" },
  { id: "market", label: "Markets", icon: "🛒" },
  { id: "network", label: "Network", icon: "📶" },
  { id: "emergency", label: "Emergency", icon: "🚑" },
  { id: "amenities", label: "Amenities", icon: "🏪" },
];

// Places a neighbourhood on the schematic map using the average location of
// its reviews. Returns null when no review came with a location.
// Where to put an area on the map: the average location of its reviews, or
// failing that the point found when its emergency access was computed.
const areaCenter = (n: Neighborhood): [number, number] | null =>
  n.center ?? n.access?.center ?? null;

const mapPosition = (n: Neighborhood): { x: number; y: number } | null => {
  const c = areaCenter(n);
  if (!c) return null;
  const [lng, lat] = c;
  const { west, east, south, north } = LAGOS_BOUNDS;
  const x = ((lng - west) / (east - west)) * 100;
  const y = ((north - lat) / (north - south)) * 100;
  return {
    x: Math.min(96, Math.max(4, x)),
    y: Math.min(90, Math.max(6, y)),
  };
};

const trendDir = (t: number | null): "up" | "down" | "flat" =>
  t == null || t === 0 ? "flat" : t > 0 ? "up" : "down";

// Null means there is no data yet for that category (shown as "–").
const getScore = (
  n: Neighborhood,
  cat: string,
  profile: Profile | null = null,
): number | null => {
  if (cat === "all") return profile ? profileScore(n, profile) : n.overall;
  if (cat === "emergency")
    return n.access?.emergencyScore ?? n.emergencyRating ?? null;
  if (cat === "amenities") return n.access?.amenityScore ?? null;
  return n.scores?.[cat as keyof NeighbourhoodScores] ?? null;
};

const NO_DATA_COLOR = "#666";

const scoreColor = (score: number): string => {
  if (score >= 4.0) return "#2A7D1F";
  if (score >= 3.0) return "#F4B942";
  if (score >= 2.0) return "#D9651A";
  return "#C0392B";
};

const scoreBg = (score: number): string => {
  if (score >= 4.0) return "rgba(42,125,31,0.15)";
  if (score >= 3.0) return "rgba(244,185,66,0.15)";
  if (score >= 2.0) return "rgba(217,101,26,0.15)";
  return "rgba(192,57,43,0.12)";
};

interface ScoreBarProps {
  value: number;
  max?: number;
  color: string;
}

const ScoreBar = ({ value, max = 5, color }: ScoreBarProps) => (
  <div
    style={{
      height: 3,
      background: "#2A2A26",
      borderRadius: 2,
      overflow: "hidden",
      flex: 1,
    }}
  >
    <div
      style={{
        height: "100%",
        width: `${(value / max) * 100}%`,
        background: color,
        borderRadius: 2,
        transition: "width 0.6s cubic-bezier(0.4,0,0.2,1)",
      }}
    />
  </div>
);

interface RadarChartProps {
  scores: NeighbourhoodScores;
}

const RadarChart = ({ scores }: RadarChartProps) => {
  const keys = Object.keys(scores);
  const n = keys.length;
  const cx = 80,
    cy = 80,
    r = 58;

  const pts = keys.map((_, i) => {
    const angle = (i / n) * 2 * Math.PI - Math.PI / 2;
    const val = (scores[keys[i] as keyof NeighbourhoodScores] as number) / 5;
    return {
      x: cx + r * val * Math.cos(angle),
      y: cy + r * val * Math.sin(angle),
      lx: cx + (r + 18) * Math.cos(angle),
      ly: cy + (r + 18) * Math.sin(angle),
      label: keys[i],
    };
  });

  const polygon = pts.map((p) => `${p.x},${p.y}`).join(" ");

  const grid = [0.25, 0.5, 0.75, 1].map((scale) =>
    keys
      .map((_, i) => {
        const angle = (i / n) * 2 * Math.PI - Math.PI / 2;
        return `${cx + r * scale * Math.cos(angle)},${cy + r * scale * Math.sin(angle)}`;
      })
      .join(" "),
  );

  return (
    <svg viewBox="0 0 160 160" style={{ width: "100%", maxWidth: 160 }}>
      {grid.map((pts, i) => (
        <polygon
          key={i}
          points={pts}
          fill="none"
          stroke="#2A2A26"
          strokeWidth="0.8"
        />
      ))}
      {keys.map((_, i) => {
        const angle = (i / n) * 2 * Math.PI - Math.PI / 2;
        return (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={cx + r * Math.cos(angle)}
            y2={cy + r * Math.sin(angle)}
            stroke="#2A2A26"
            strokeWidth="0.8"
          />
        );
      })}
      <polygon
        points={polygon}
        fill="rgba(244,185,66,0.2)"
        stroke="#F4B942"
        strokeWidth="1.5"
      />
      {pts.map((p, i) => (
        <text
          key={i}
          x={p.lx}
          y={p.ly}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="#888"
          fontSize="7"
          fontFamily="DM Mono, monospace"
        >
          {p.label.slice(0, 3).toUpperCase()}
        </text>
      ))}
    </svg>
  );
};

interface DashboardProps {
  neighbourhoods: Neighborhood[];
  loadError?: boolean;
  /** "Best for" view to start with, from the ?for= URL parameter. */
  initialProfile?: string | null;
}

export default function NeighbourhoodDashboard({
  neighbourhoods: NEIGHBORHOODS,
  loadError = false,
  initialProfile = null,
}: DashboardProps) {
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [profile, setProfileState] = useState<Profile | null>(
    getProfile(initialProfile),
  );
  const scoreOf = (n: Neighborhood) => getScore(n, activeCategory, profile);
  const [selected, setSelected] = useState<Neighborhood | null>(() => {
    const p = getProfile(initialProfile);
    if (!p) return NEIGHBORHOODS[0] ?? null;
    return (
      [...NEIGHBORHOODS].sort(
        (a, b) => (profileScore(b, p) ?? -1) - (profileScore(a, p) ?? -1),
      )[0] ??
      null
    );
  });

  const setProfile = (p: Profile | null) => {
    setProfileState(p);
    setActiveCategory("all");
    // Pick the best area for this view and keep the URL shareable.
    const best = [...NEIGHBORHOODS].sort(
      (a, b) => (getScore(b, "all", p) ?? -1) - (getScore(a, "all", p) ?? -1),
    )[0];
    if (best) setSelected(best);
    const url = new URL(window.location.href);
    if (p) url.searchParams.set("for", p.id);
    else url.searchParams.delete("for");
    window.history.replaceState(null, "", url);
  };
  const [hoveredNeighborhood, setHoveredNeighborhood] = useState<
    string | null
  >(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<string>("score");

  const filtered = NEIGHBORHOODS.filter(
    (n) =>
      n.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.lga.toLowerCase().includes(searchQuery.toLowerCase()),
  ).sort((a, b) =>
    sortBy === "score"
      ? (scoreOf(b) ?? -1) - (scoreOf(a) ?? -1)
      : b.reviews - a.reviews,
  );

  const mapPoints: MapPoint[] = NEIGHBORHOODS.flatMap((n) => {
    const center = areaCenter(n);
    if (!center) return [];
    const score = scoreOf(n);
    return [
      {
        slug: n.slug,
        name: n.name,
        reviews: n.reviews,
        center,
        score,
        color: score == null ? NO_DATA_COLOR : scoreColor(score),
      },
    ];
  });

  // The selected area's nearest emergency centres, shown on the map.
  const highlights: MapHighlight[] = useMemo(() => {
    const nearest = selected?.access?.nearest;
    if (!nearest) return [];
    return EMERGENCY_CATEGORIES.flatMap((c) => {
      const p = nearest[c];
      return p?.coords
        ? [
            {
              key: c,
              icon: PLACE_LABELS[c].icon,
              label: `${p.name} · ${p.driveMinutes} min`,
              coords: p.coords,
            },
          ]
        : [];
    });
  }, [selected]);

  const totalReviews = NEIGHBORHOODS.reduce((s, n) => s + n.reviews, 0);
  // The stats bar only covers areas that residents have reviewed.
  const reviewed = NEIGHBORHOODS.flatMap((n) =>
    n.scores && n.overall != null
      ? [{ ...n, scores: n.scores, overall: n.overall }]
      : [],
  );
  type Reviewed = (typeof reviewed)[number];
  const topBy = (fn: (n: Reviewed) => number) =>
    [...reviewed].sort((a, b) => fn(b) - fn(a))[0];
  const topNeighborhood = topBy((n) => n.overall);
  const mostReviewed = topBy((n) => n.reviews);
  const bestPower = topBy((n) => n.scores.power);
  const safest = topBy((n) => n.scores.security);
  const lagosAverage = reviewed.length
    ? reviewed.reduce((s, n) => s + n.overall, 0) / reviewed.length
    : 0;
  const selScores = selected?.scores ?? null;

  return (
    <div className="dashboard-container">
      {/* LEFT SIDEBAR */}
      <aside className="dashboard-sidebar">
        <div className="dash-sidebar-top">
          <Link href="/" className="dash-logo-block">
            <span className="dash-logo-n">N</span>
            <div>
              <div className="dash-brand">NeighbourlyNG</div>
              <div className="dash-brand-sub">Lagos Intelligence Platform</div>
            </div>
          </Link>

          <div className="dash-search-wrap">
            <span className="dash-search-icon">⌕</span>
            <input
              className="dash-search-input"
              placeholder="Search area or LGA..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="dash-profile-block">
            <span className="dash-sort-label">Best for</span>
            <div className="dash-profile-row">
              <button
                className={`dash-sort-btn ${profile == null ? "active" : ""}`}
                onClick={() => setProfile(null)}
              >
                Everyone
              </button>
              {PROFILES.map((p) => (
                <button
                  key={p.id}
                  className={`dash-sort-btn ${profile?.id === p.id ? "active" : ""}`}
                  onClick={() => setProfile(p)}
                >
                  {p.icon} {p.label}
                </button>
              ))}
            </div>
            {profile && <p className="dash-profile-blurb">{profile.blurb}</p>}
          </div>

          <div className="dash-sort-row">
            <span className="dash-sort-label">Sort</span>
            <button
              className={`dash-sort-btn ${sortBy === "score" ? "active" : ""}`}
              onClick={() => setSortBy("score")}
            >
              Score
            </button>
            <button
              className={`dash-sort-btn ${sortBy === "reviews" ? "active" : ""}`}
              onClick={() => setSortBy("reviews")}
            >
              Reviews
            </button>
          </div>
        </div>

        <div className="dash-neighborhood-list">
          {NEIGHBORHOODS.length === 0 && (
            <div className="dash-empty">
              {loadError
                ? "Couldn't load neighbourhood data right now. Please try again shortly."
                : "No reviews yet. Be the first to rate your area."}
              {!loadError && (
                <Link href="/form" className="dash-review-cta">
                  + Submit a Review
                </Link>
              )}
            </div>
          )}
          {filtered.map((n, idx) => {
            const score = scoreOf(n);
            const color = score == null ? NO_DATA_COLOR : scoreColor(score);
            const isActive = selected?.slug === n.slug;
            return (
              <button
                key={n.slug}
                className={`dash-nb-row ${isActive ? "dash-nb-active" : ""}`}
                style={{ animationDelay: `${idx * 40}ms` }}
                onClick={() => setSelected(n)}
              >
                <div className="dash-nb-rank">#{idx + 1}</div>
                <div className="dash-nb-info">
                  <div className="dash-nb-name">{n.name}</div>
                  <div className="dash-nb-lga">
                    {n.lga} · {n.reviews} reviews
                  </div>
                </div>
                <div className="dash-nb-score-block">
                  <div className="dash-nb-score" style={{ color }}>
                    {score == null ? "–" : score.toFixed(1)}
                  </div>
                  <div className={`dash-nb-trend ${trendDir(n.trend)}`}>
                    {trendDir(n.trend) === "flat"
                      ? "→"
                      : trendDir(n.trend) === "up"
                        ? "↑"
                        : "↓"}{" "}
                    {n.trend ? Math.abs(n.trend).toFixed(1) : ""}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="dash-sidebar-foot">
          <div className="dash-foot-stat">
            <span className="dash-foot-num">
              {totalReviews.toLocaleString()}
            </span>{" "}
            reviews
          </div>
          <div className="dash-foot-dot" />
          <div className="dash-foot-stat">
            <span className="dash-foot-num">{NEIGHBORHOODS.length}</span>{" "}
            areas
          </div>
          <div className="dash-foot-dot" />
          <div className="dash-foot-stat">
            <span className="dash-foot-num">{CATEGORIES.length - 1}</span>{" "}
            categories
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="dashboard-main">
        {/* TOP BAR */}
        <div className="dash-topbar">
          <div className="dash-topbar-left">
            <h1 className="dash-page-title">Neighborhood Map</h1>
            <span className="dash-live-badge">● LIVE</span>
          </div>
          <div className="dash-cat-pills">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                className={`dash-cat-pill ${activeCategory === c.id ? "dash-cat-active" : ""}`}
                onClick={() => setActiveCategory(c.id)}
              >
                <span>{c.icon}</span> {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* MAP + DETAIL SPLIT */}
        <div className="dash-content-grid">
          {/* MAP */}
          <div className="dash-map-panel">
            <div className="dash-map-canvas">
              <LagosMap
                points={mapPoints}
                selectedSlug={selected?.slug ?? null}
                onSelect={(slug) => {
                  const n = NEIGHBORHOODS.find((x) => x.slug === slug);
                  if (n) setSelected(n);
                }}
                highlights={highlights}
                fallback={
                  <>
              {/* Lagos coastline decoration */}
              <svg
                className="dash-map-bg-svg"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                <defs>
                  <pattern
                    id="dash-grid"
                    width="8"
                    height="8"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 8 0 L 0 0 0 8"
                      fill="none"
                      stroke="#2A2A26"
                      strokeWidth="0.3"
                    />
                  </pattern>
                </defs>
                <rect width="100" height="100" fill="url(#dash-grid)" />
                <path
                  d="M 0 75 Q 20 65 35 70 Q 50 75 60 72 Q 75 68 90 74 L 100 78 L 100 100 L 0 100 Z"
                  fill="#1E2A1A"
                  opacity="0.4"
                />
                <path
                  d="M 55 62 Q 60 58 65 60 Q 70 62 72 65 Q 68 68 62 66 Z"
                  fill="#1E2A1A"
                  opacity="0.3"
                />
                <text
                  x="50"
                  y="88"
                  textAnchor="middle"
                  fill="#2A3A26"
                  fontSize="4"
                  fontFamily="DM Mono"
                  opacity="0.6"
                >
                  BIGHT OF BENIN
                </text>
              </svg>

              {/* Neighborhood pins */}
              {NEIGHBORHOODS.map((n) => {
                const pos = mapPosition(n);
                if (!pos) return null;
                const score = scoreOf(n);
                const color = score == null ? NO_DATA_COLOR : scoreColor(score);
                const bg = score == null ? "rgba(102,102,102,0.15)" : scoreBg(score);
                const isSelected = selected?.slug === n.slug;
                const isHovered = hoveredNeighborhood === n.slug;
                return (
                  <button
                    key={n.slug}
                    className={`dash-map-pin ${isSelected ? "dash-pin-selected" : ""} ${isHovered ? "dash-pin-hovered" : ""}`}
                    style={{
                      left: `${pos.x}%`,
                      top: `${pos.y}%`,
                      borderColor: color,
                      background: isSelected ? color : bg,
                    }}
                    onMouseEnter={() => setHoveredNeighborhood(n.slug)}
                    onMouseLeave={() => setHoveredNeighborhood(null)}
                    onClick={() => setSelected(n)}
                  >
                    <span
                      className="dash-pin-score"
                      style={{ color: isSelected ? "#1A1A18" : color }}
                    >
                      {score == null ? "–" : score.toFixed(1)}
                    </span>
                    {(isHovered || isSelected) && (
                      <div className="dash-pin-tooltip">
                        <strong>{n.name}</strong>
                        <span>{n.reviews} reviews</span>
                      </div>
                    )}
                  </button>
                );
              })}

                  </>
                }
              />

              {/* Legend */}
              <div className="dash-map-legend">
                {[
                  ["≥4.0", "#2A7D1F"],
                  ["3.0–3.9", "#F4B942"],
                  ["2.0–2.9", "#D9651A"],
                  ["<2.0", "#C0392B"],
                ].map(([label, color]) => (
                  <div key={label} className="dash-legend-item">
                    <span
                      className="dash-legend-dot"
                      style={{ background: color }}
                    />
                    <span>{label}</span>
                  </div>
                ))}
              </div>

              <div className="dash-map-category-badge">
                {activeCategory === "all" && profile
                  ? `${profile.icon} Best for: ${profile.label}`
                  : `${CATEGORIES.find((c) => c.id === activeCategory)?.icon} ${CATEGORIES.find((c) => c.id === activeCategory)?.label}`}
              </div>
            </div>
          </div>

          {/* DETAIL PANEL */}
          {selected && (
            <div className="dash-detail-panel" key={selected.slug}>
              <div className="dash-detail-header">
                <div>
                  <div className="dash-detail-name">{selected.name}</div>
                  <div className="dash-detail-lga">{selected.lga} LGA</div>
                </div>
                <div
                  className="dash-detail-overall"
                  style={{
                    color:
                      selected.overall == null
                        ? NO_DATA_COLOR
                        : scoreColor(selected.overall),
                  }}
                >
                  {selected.overall == null ? null : (
                    <>
                      {selected.overall.toFixed(1)}
                      <span className="dash-detail-outof">/5</span>
                    </>
                  )}
                </div>
              </div>

              <div className="dash-detail-meta-row">
                <span className="dash-meta-chip">
                  {selected.reviews === 0
                    ? "Not reviewed yet"
                    : `${selected.reviews} review${selected.reviews === 1 ? "" : "s"}`}
                </span>
                {selected.trend != null && (
                  <span
                    className={`dash-meta-chip dash-trend-chip ${trendDir(selected.trend)}`}
                  >
                    {trendDir(selected.trend) === "flat"
                      ? "→ Stable"
                      : trendDir(selected.trend) === "up"
                        ? `↑ +${selected.trend.toFixed(1)}`
                        : `↓ ${selected.trend.toFixed(1)}`}{" "}
                    this month
                  </span>
                )}
                {profile && profileScore(selected, profile) != null && (
                  <span className="dash-meta-chip">
                    {profile.icon} {profile.label}:{" "}
                    {profileScore(selected, profile)!.toFixed(1)}/5
                  </span>
                )}
                {selected.reviews > 0 && selected.reviews < MIN_RELIABLE_REVIEWS && (
                  <span className="dash-meta-chip">Few reviews so far</span>
                )}
                {selected.bestCarrier && (
                  <span className="dash-meta-chip">
                    Best network: {selected.bestCarrier}
                  </span>
                )}
              </div>

              {selScores ? (
                <>
              <div className="dash-radar-row">
                <RadarChart scores={selScores} />
                <div className="dash-radar-legend">
                  {Object.entries(selScores).map(([key, val]) => (
                    <div key={key} className="dash-radar-item">
                      <span className="dash-radar-key">
                        {key.slice(0, 4).toUpperCase()}
                      </span>
                      <ScoreBar
                        value={val as number}
                        color={scoreColor(val as number)}
                      />
                      <span
                        className="dash-radar-val"
                        style={{ color: scoreColor(val as number) }}
                      >
                        {(val as number).toFixed(1)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="dash-detail-scores">
                {Object.entries(selScores).map(([key, val]) => {
                  const cat = CATEGORIES.find((c) => c.id === key);
                  return (
                    <div
                      key={key}
                      className="dash-score-tile"
                      style={{
                        borderColor: scoreColor(val as number) + "44",
                        background: scoreBg(val as number),
                      }}
                    >
                      <div className="dash-tile-icon">{cat?.icon || "·"}</div>
                      <div className="dash-tile-label">{cat?.label || key}</div>
                      <div
                        className="dash-tile-score"
                        style={{ color: scoreColor(val as number) }}
                      >
                        {(val as number).toFixed(1)}
                      </div>
                      <div className="dash-tile-stars">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <span
                            key={s}
                            style={{
                              color:
                                s <= Math.round(val as number)
                                  ? "#F4B942"
                                  : "#2A2A26",
                              fontSize: 10,
                            }}
                          >
                            ★
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

                </>
              ) : (
                <div className="dash-unreviewed">
                  Nobody has reviewed {selected.name} yet, so there are no
                  resident scores for power, security, flooding and the rest.
                  The emergency access and amenities below come from map data.
                  <Link
                    href={`/form?estate=${encodeURIComponent(selected.name)}&lga=${encodeURIComponent(selected.lga)}`}
                  >
                    Be the first to review it →
                  </Link>
                </div>
              )}

              <div className="dash-access-box">
                <div className="dash-access-title">🚑 Emergency access</div>
                {selected.access ? (
                  <>
                    {EMERGENCY_CATEGORIES.map((c) => {
                      const p = selected.access!.nearest[c];
                      return (
                        <div key={c} className="dash-access-row">
                          <span>
                            {PLACE_LABELS[c].icon} {PLACE_LABELS[c].label}
                          </span>
                          <span>
                            {p
                              ? `${p.estimated ? "~" : ""}${p.driveMinutes} min drive`
                              : "None within 30 km"}
                          </span>
                        </div>
                      );
                    })}
                    <div className="dash-access-row dash-access-strong">
                      <span>Emergency score</span>
                      <span style={{ color: scoreColor(selected.access.emergencyScore) }}>
                        {selected.access.emergencyScore.toFixed(1)}
                      </span>
                    </div>
                    <div className="dash-access-row dash-access-strong">
                      <span>🏪 Amenities score</span>
                      <span style={{ color: scoreColor(selected.access.amenityScore) }}>
                        {selected.access.amenityScore.toFixed(1)}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="dash-access-row">
                    <span>
                      {selected.emergencyRating != null
                        ? `Residents rate it ${selected.emergencyRating.toFixed(1)}/5. Drive times appear after the area is mapped.`
                        : "Drive times to the nearest hospital, police and fire station appear after the area is mapped."}
                    </span>
                  </div>
                )}
              </div>

              <Link
                href={`/neighbourhood/${selected.slug}`}
                className="dash-review-cta"
              >
                View full details for {selected.name} →
              </Link>
              <Link href={`/form?estate=${encodeURIComponent(selected.name)}&lga=${encodeURIComponent(selected.lga)}`} className="dash-review-cta dash-review-cta-ghost">
                + Submit a Review for {selected.name}
              </Link>
            </div>
          )}
        </div>

        {/* BOTTOM STATS BAR */}
        {reviewed.length > 0 && (
          <div className="dash-stats-bar">
            <div className="dash-stat-card">
              <div className="dash-stat-label">Top Rated (Overall)</div>
              <div className="dash-stat-value">{topNeighborhood.name}</div>
              <div
                className="dash-stat-sub"
                style={{ color: scoreColor(topNeighborhood.overall) }}
              >
                {topNeighborhood.overall.toFixed(1)} / 5.0
              </div>
            </div>
            <div className="dash-stat-divider" />
            <div className="dash-stat-card">
              <div className="dash-stat-label">Most Reviewed</div>
              <div className="dash-stat-value">{mostReviewed.name}</div>
              <div className="dash-stat-sub">
                {mostReviewed.reviews} submissions
              </div>
            </div>
            <div className="dash-stat-divider" />
            <div className="dash-stat-card">
              <div className="dash-stat-label">Lagos Average</div>
              <div className="dash-stat-value">{lagosAverage.toFixed(2)}</div>
              <div className="dash-stat-sub">across all categories</div>
            </div>
            <div className="dash-stat-divider" />
            <div className="dash-stat-card">
              <div className="dash-stat-label">Best for Power</div>
              <div className="dash-stat-value">{bestPower.name}</div>
              <div className="dash-stat-sub" style={{ color: "#F4B942" }}>
                ⚡ {bestPower.scores.power.toFixed(1)} / 5
              </div>
            </div>
            <div className="dash-stat-divider" />
            <div className="dash-stat-card">
              <div className="dash-stat-label">Safest Area</div>
              <div className="dash-stat-value">{safest.name}</div>
              <div className="dash-stat-sub" style={{ color: "#2A7D1F" }}>
                🔒 {safest.scores.security.toFixed(1)} / 5
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

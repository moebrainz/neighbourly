"use client";

import "./NeighbourhoodDashboard.css";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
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

// Short lines for the "what are you looking for" cards.
const PROFILE_HINTS: Record<string, string> = {
  relocating: "Safety, power, transport",
  buying: "Flooding, security, roads",
  business: "Transport, network, power",
};

// Score bands, best first. The map pins, list and tiles all use these.
const BANDS = [
  { min: 4, label: "4.0+", color: "#008751" },
  { min: 3, label: "3.0–3.9", color: "#8FAE1B" },
  { min: 2, label: "2.0–2.9", color: "#E8912B" },
  { min: -Infinity, label: "Under 2", color: "#D64545" },
];
const NO_DATA_COLOR = "#A9B7B0";

const scoreColor = (score: number | null): string =>
  score == null ? NO_DATA_COLOR : BANDS.find((b) => score >= b.min)!.color;

// Where to put an area on the map: the average location of its reviews, or
// failing that the point found when its emergency access was computed.
const areaCenter = (n: Neighborhood): [number, number] | null =>
  n.center ?? n.access?.center ?? null;

// Position on the schematic map shown when Mapbox can't load.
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

const trendText = (t: number | null): string | null => {
  if (t == null) return null;
  if (t === 0) return "→ Stable this month";
  return t > 0 ? `↑ +${t.toFixed(1)} this month` : `↓ ${Math.abs(t).toFixed(1)} this month`;
};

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

const MAX_COMPARE = 4;

// Rows of the compare table. `better` says which direction wins.
interface CompareRow {
  label: string;
  value: (n: Neighborhood, p: Profile | null) => number | null;
  better: "high" | "low";
  unit?: string;
}
const driveMinutes = (n: Neighborhood, c: (typeof EMERGENCY_CATEGORIES)[number]) =>
  n.access?.nearest[c]?.driveMinutes ?? null;
const COMPARE_ROWS: CompareRow[] = [
  { label: "◈ Overall", value: (n) => n.overall, better: "high" },
  ...CATEGORIES.filter((c) => c.id !== "all").map<CompareRow>((c) => ({
    label: `${c.icon} ${c.label}`,
    value: (n) => getScore(n, c.id),
    better: "high",
  })),
  ...EMERGENCY_CATEGORIES.map<CompareRow>((c) => ({
    label: `${PLACE_LABELS[c].icon} ${PLACE_LABELS[c].label}`,
    value: (n) => driveMinutes(n, c),
    better: "low",
    unit: " min",
  })),
];

const fmt = (v: number | null) => (v == null ? "–" : v.toFixed(1));

const reviewForm = (n: Neighborhood) =>
  `/form?estate=${encodeURIComponent(n.name)}&lga=${encodeURIComponent(n.lga)}`;

const ScoreDots = ({ value }: { value: number }) => (
  <div className="gd-dots" aria-hidden>
    {[1, 2, 3, 4, 5].map((s) => (
      <i
        key={s}
        style={s <= Math.round(value) ? { background: scoreColor(value) } : undefined}
      />
    ))}
  </div>
);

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
      )[0] ?? null
    );
  });
  const detailRef = useRef<HTMLElement>(null);
  // On narrow screens the details sit below the list, so bring them into view.
  const pickFromList = (n: Neighborhood) => {
    setSelected(n);
    if (window.matchMedia("(max-width: 1100px)").matches) {
      requestAnimationFrame(() =>
        detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    }
  };
  // Areas picked for side-by-side comparison. The compare section stays
  // hidden until the Compare button is pressed.
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const compareRef = useRef<HTMLElement>(null);
  const inCompare = (slug: string) => compareSlugs.includes(slug);
  const toggleCompare = (slug: string) =>
    setCompareSlugs((cur) =>
      cur.includes(slug)
        ? cur.filter((s) => s !== slug)
        : cur.length >= MAX_COMPARE
          ? cur
          : [...cur, slug],
    );
  const openCompare = () => {
    // Start from the selected area so the table is never empty.
    if (compareSlugs.length === 0 && selected) setCompareSlugs([selected.slug]);
    setCompareOpen(true);
    requestAnimationFrame(() =>
      compareRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };
  const compared = compareSlugs.flatMap((slug) => {
    const n = NEIGHBORHOODS.find((x) => x.slug === slug);
    return n ? [n] : [];
  });
  const [hovered, setHovered] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<"score" | "reviews">("score");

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

  const q = searchQuery.trim().toLowerCase();
  const filtered = NEIGHBORHOODS.filter(
    (n) => n.name.toLowerCase().includes(q) || n.lga.toLowerCase().includes(q),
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
        color: scoreColor(score),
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
  // Headline stats only cover areas that residents have reviewed.
  const reviewed = NEIGHBORHOODS.flatMap((n) =>
    n.scores && n.overall != null
      ? [{ ...n, scores: n.scores, overall: n.overall }]
      : [],
  );
  type Reviewed = (typeof reviewed)[number];
  const topBy = (fn: (n: Reviewed) => number) =>
    [...reviewed].sort((a, b) => fn(b) - fn(a))[0];
  const topPick = topBy((n) => getScore(n, "all", profile) ?? -1);
  const leastFlooding = topBy((n) => n.scores.flooding);
  const safest = topBy((n) => n.scores.security);
  const lagosAverage = reviewed.length
    ? reviewed.reduce((s, n) => s + n.overall, 0) / reviewed.length
    : 0;

  const activeCat = CATEGORIES.find((c) => c.id === activeCategory)!;
  const viewLabel =
    activeCategory === "all"
      ? profile
        ? profile.label.toLowerCase()
        : "everyone"
      : activeCat.label.toLowerCase();
  const listTitle =
    activeCategory === "all"
      ? `Top picks for ${viewLabel}`
      : `Best for ${viewLabel}`;
  const selScores = selected?.scores ?? null;
  const selProfileScore =
    selected && profile ? profileScore(selected, profile) : null;

  return (
    <div className="gd-page">
      <nav className="gd-nav">
        <Link href="/" className="gd-brand">
          <span className="gd-brand-mark">N</span>
          NeighbourlyNG
        </Link>
        <Link href="/neighbourhood" className="gd-nav-link gd-hide-sm">
          Explore
        </Link>
        <Link href="/#how" className="gd-nav-link gd-hide-sm">
          How scores work
        </Link>
        <div className="gd-search">
          <span aria-hidden>⌕</span>
          <input
            placeholder="Search an area or LGA"
            aria-label="Search an area or LGA"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <button
          className={`gd-btn gd-btn-ghost gd-compare-btn ${compareOpen ? "on" : ""}`}
          onClick={() => (compareOpen ? setCompareOpen(false) : openCompare())}
          aria-expanded={compareOpen}
          aria-label="Compare areas"
        >
          ⚖<span className="gd-compare-label"> Compare</span>
          {compareSlugs.length > 0 && <span className="gd-count">{compareSlugs.length}</span>}
        </button>
        <Link href="/form" className="gd-btn gd-btn-primary gd-hide-sm">
          + Add a review
        </Link>
      </nav>

      <section className="gd-hero">
        <h1>Find your Lagos neighbourhood</h1>
        <p>
          Scores from residents and map data. Tell us what you&apos;re looking
          for.
        </p>
        <div className="gd-profiles">
          <button
            className={`gd-profile ${profile == null ? "on" : ""}`}
            aria-pressed={profile == null}
            onClick={() => setProfile(null)}
          >
            <span className="gd-profile-icon">🧭</span>
            <span>
              <b>Just exploring</b>
              <small>All categories equally</small>
            </span>
          </button>
          {PROFILES.map((p) => (
            <button
              key={p.id}
              className={`gd-profile ${profile?.id === p.id ? "on" : ""}`}
              aria-pressed={profile?.id === p.id}
              onClick={() => setProfile(p)}
              title={p.blurb}
            >
              <span className="gd-profile-icon">{p.icon}</span>
              <span>
                <b>{p.label}</b>
                <small>{PROFILE_HINTS[p.id] ?? p.blurb}</small>
              </span>
            </button>
          ))}
        </div>
      </section>

      {reviewed.length > 0 && (
        <div className="gd-kpis">
          <div className="gd-kpi">
            <small>Top pick for {profile ? profile.label.toLowerCase() : "everyone"}</small>
            <b>{topPick.name}</b>
            <span>{fmt(getScore(topPick, "all", profile))} / 5</span>
          </div>
          <div className="gd-kpi">
            <small>Lowest flood risk</small>
            <b>{leastFlooding.name}</b>
            <span>🌧 {leastFlooding.scores.flooding.toFixed(1)} / 5</span>
          </div>
          <div className="gd-kpi">
            <small>Safest area</small>
            <b>{safest.name}</b>
            <span>🔒 {safest.scores.security.toFixed(1)} / 5</span>
          </div>
          <div className="gd-kpi">
            <small>Lagos average</small>
            <b>{lagosAverage.toFixed(2)}</b>
            <span>
              {totalReviews.toLocaleString()} reviews · {NEIGHBORHOODS.length} areas
            </span>
          </div>
        </div>
      )}

      <div className="gd-main">
        <div className="gd-card gd-map-card">
          <div className="gd-card-head">
            <b>Map</b>
            <div className="gd-chips">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  className={`gd-chip ${activeCategory === c.id ? "on" : ""}`}
                  aria-pressed={activeCategory === c.id}
                  onClick={() => setActiveCategory(c.id)}
                >
                  {c.icon} {c.label}
                </button>
              ))}
            </div>
          </div>
          <div className="gd-map">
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
                  <svg
                    className="gd-map-bg"
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    aria-hidden
                  >
                    <path
                      d="M 0 75 Q 20 65 35 70 Q 50 75 60 72 Q 75 68 90 74 L 100 78 L 100 100 L 0 100 Z"
                      fill="#BFE0EA"
                    />
                    <path
                      d="M 55 62 Q 60 58 65 60 Q 70 62 72 65 Q 68 68 62 66 Z"
                      fill="#BFE0EA"
                    />
                  </svg>
                  {NEIGHBORHOODS.map((n) => {
                    const pos = mapPosition(n);
                    if (!pos) return null;
                    const score = scoreOf(n);
                    const isSelected = selected?.slug === n.slug;
                    return (
                      <button
                        key={n.slug}
                        className={`gd-pin ${isSelected ? "gd-pin-selected" : ""}`}
                        style={{
                          left: `${pos.x}%`,
                          top: `${pos.y}%`,
                          background: scoreColor(score),
                        }}
                        onMouseEnter={() => setHovered(n.slug)}
                        onMouseLeave={() => setHovered(null)}
                        onClick={() => setSelected(n)}
                        aria-label={`${n.name}, score ${fmt(score)}`}
                      >
                        {fmt(score)}
                        {(hovered === n.slug || isSelected) && (
                          <span className="gd-pin-tip">
                            <strong>{n.name}</strong>
                            {n.reviews} reviews
                          </span>
                        )}
                      </button>
                    );
                  })}
                </>
              }
            />
          </div>
          {/* The legend sits below the map so it never covers the Mapbox logo. */}
          <div className="gd-legend">
            <b>
              {activeCategory === "all"
                ? `Score for ${viewLabel}`
                : `${activeCat.icon} ${activeCat.label} score`}
            </b>
            {BANDS.map((b) => (
              <span key={b.label}>
                <i style={{ background: b.color }} />
                {b.label}
              </span>
            ))}
            <span>
              <i style={{ background: NO_DATA_COLOR }} />
              No data yet
            </span>
          </div>
        </div>

        <div className="gd-card gd-list-card">
          <div className="gd-card-head">
            <b>{listTitle}</b>
            <div className="gd-sort">
              <button
                className={sortBy === "score" ? "on" : ""}
                onClick={() => setSortBy("score")}
              >
                Score
              </button>
              <button
                className={sortBy === "reviews" ? "on" : ""}
                onClick={() => setSortBy("reviews")}
              >
                Reviews
              </button>
            </div>
          </div>
          <ul className="gd-list">
            {NEIGHBORHOODS.length === 0 && (
              <li className="gd-empty">
                {loadError
                  ? "Couldn't load neighbourhood data right now. Please try again shortly."
                  : "No reviews yet. Be the first to rate your area."}
                {!loadError && (
                  <Link href="/form" className="gd-btn gd-btn-primary">
                    + Add a review
                  </Link>
                )}
              </li>
            )}
            {NEIGHBORHOODS.length > 0 && filtered.length === 0 && (
              <li className="gd-empty">No area or LGA matches “{searchQuery}”.</li>
            )}
            {filtered.map((n, i) => {
              const score = scoreOf(n);
              const isActive = selected?.slug === n.slug;
              return (
                <li key={n.slug} className="gd-list-item">
                  <button
                    className={`gd-row ${isActive ? "on" : ""}`}
                    onClick={() => pickFromList(n)}
                    aria-current={isActive}
                  >
                    <span className="gd-rank">{i + 1}</span>
                    <span className="gd-row-main">
                      <b>{n.name}</b>
                      <small>
                        {n.lga} · {n.reviews} review{n.reviews === 1 ? "" : "s"}
                      </small>
                      <span className="gd-bar">
                        <i
                          style={{
                            width: `${((score ?? 0) / 5) * 100}%`,
                            background: scoreColor(score),
                          }}
                        />
                      </span>
                    </span>
                    <span className="gd-row-score" style={{ color: scoreColor(score) }}>
                      {fmt(score)}
                    </span>
                  </button>
                  <button
                    className={`gd-row-compare ${inCompare(n.slug) ? "on" : ""}`}
                    onClick={() => toggleCompare(n.slug)}
                    disabled={!inCompare(n.slug) && compareSlugs.length >= MAX_COMPARE}
                    aria-pressed={inCompare(n.slug)}
                    aria-label={`${inCompare(n.slug) ? "Remove" : "Add"} ${n.name} ${inCompare(n.slug) ? "from" : "to"} compare`}
                    title={inCompare(n.slug) ? "Remove from compare" : "Add to compare"}
                  >
                    {inCompare(n.slug) ? "✓" : "+"}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {compareOpen && (
        <section className="gd-card gd-compare" ref={compareRef} aria-label="Compare areas">
          <div className="gd-compare-head">
            <div>
              <h2>Compare areas</h2>
              <p>
                Pick up to {MAX_COMPARE} areas with the + in the list, or add them here.
                The best value in each row is highlighted.
              </p>
            </div>
            <select
              className="gd-compare-add"
              value=""
              onChange={(e) => e.target.value && toggleCompare(e.target.value)}
              disabled={compareSlugs.length >= MAX_COMPARE}
              aria-label="Add an area to compare"
            >
              <option value="">
                {compareSlugs.length >= MAX_COMPARE ? `${MAX_COMPARE} areas max` : "+ Add an area"}
              </option>
              {[...NEIGHBORHOODS]
                .filter((n) => !inCompare(n.slug))
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((n) => (
                  <option key={n.slug} value={n.slug}>
                    {n.name} ({n.lga})
                  </option>
                ))}
            </select>
            <button className="gd-compare-close" onClick={() => setCompareOpen(false)} aria-label="Close compare">
              ✕
            </button>
          </div>
          {compared.length === 0 ? (
            <p className="gd-compare-empty">No areas picked yet. Add one above to start.</p>
          ) : (
            <div className="gd-compare-scroll">
              <table className="gd-compare-table">
                <thead>
                  <tr>
                    <th />
                    {compared.map((n) => (
                      <th key={n.slug}>
                        <div className="gd-compare-area">
                          <button className="gd-compare-name" onClick={() => setSelected(n)}>
                            {n.name}
                          </button>
                          <button
                            className="gd-compare-remove"
                            onClick={() => toggleCompare(n.slug)}
                            aria-label={`Remove ${n.name}`}
                          >
                            ✕
                          </button>
                        </div>
                        <small>
                          {n.lga} · {n.reviews} review{n.reviews === 1 ? "" : "s"}
                        </small>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    ...(profile
                      ? [{ label: `${profile.icon} ${profile.label}`, value: (n: Neighborhood) => profileScore(n, profile), better: "high" as const }]
                      : []),
                    ...COMPARE_ROWS,
                  ].map((row: CompareRow) => {
                    const vals = compared.map((n) => row.value(n, profile));
                    const present = vals.filter((v): v is number => v != null);
                    const best =
                      compared.length > 1 && present.length > 1
                        ? row.better === "high"
                          ? Math.max(...present)
                          : Math.min(...present)
                        : null;
                    const isTime = row.unit != null;
                    return (
                      <tr key={row.label} className={isTime ? "gd-compare-time" : ""}>
                        <th scope="row">{row.label}</th>
                        {vals.map((v, i) => (
                          <td key={compared[i].slug}>
                            <span
                              className={`gd-cell ${v != null && v === best ? "best" : ""}`}
                              style={
                                isTime || v == null
                                  ? undefined
                                  : { color: scoreColor(v), background: `${scoreColor(v)}1A` }
                              }
                            >
                              {v == null ? "–" : isTime ? `${v}${row.unit}` : v.toFixed(1)}
                            </span>
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                  <tr>
                    <th scope="row">📶 Best network</th>
                    {compared.map((n) => (
                      <td key={n.slug}>{n.bestCarrier ?? "–"}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
          {compared.length === 1 && (
            <p className="gd-compare-empty">Add at least one more area to see how they stack up.</p>
          )}
        </section>
      )}

      {compareSlugs.length > 0 && !compareOpen && (
        <div className="gd-tray" role="status">
          <span>
            {compareSlugs.length} area{compareSlugs.length === 1 ? "" : "s"} picked to compare
          </span>
          <button className="gd-btn gd-btn-primary" onClick={openCompare}>
            ⚖ Compare
          </button>
          <button className="gd-tray-clear" onClick={() => setCompareSlugs([])}>
            Clear
          </button>
        </div>
      )}

      {selected && (
        <section className="gd-card gd-detail" key={selected.slug} ref={detailRef}>
          <div className="gd-detail-head">
            <div>
              <h2>{selected.name}</h2>
              <p className="gd-detail-sub">
                {selected.lga} LGA ·{" "}
                {selected.reviews === 0
                  ? "not reviewed yet"
                  : `${selected.reviews} review${selected.reviews === 1 ? "" : "s"}`}
                {selected.bestCarrier && ` · best network ${selected.bestCarrier}`}
              </p>
              <div className="gd-tags">
                {trendText(selected.trend) && (
                  <span className="gd-tag">{trendText(selected.trend)}</span>
                )}
                {selected.reviews > 0 && selected.reviews < MIN_RELIABLE_REVIEWS && (
                  <span className="gd-tag gd-tag-warn">Few reviews so far</span>
                )}
              </div>
            </div>
            {selected.overall != null && (
              <div className="gd-detail-score">
                <b style={{ color: scoreColor(selected.overall) }}>
                  {selected.overall.toFixed(1)}
                </b>
                <small>
                  overall
                  {profile && selProfileScore != null &&
                    ` · ${selProfileScore.toFixed(1)} for ${profile.label.toLowerCase()}`}
                </small>
              </div>
            )}
          </div>

          <div className="gd-detail-grid">
            {selScores ? (
              <div className="gd-tiles">
                {Object.entries(selScores).map(([key, val]) => {
                  const cat = CATEGORIES.find((c) => c.id === key);
                  return (
                    <div key={key} className="gd-tile">
                      <small>
                        {cat?.icon} {cat?.label ?? key}
                      </small>
                      <b style={{ color: scoreColor(val) }}>{val.toFixed(1)}</b>
                      <ScoreDots value={val} />
                    </div>
                  );
                })}
                {selected.access && (
                  <div className="gd-tile">
                    <small>🏪 Amenities</small>
                    <b style={{ color: scoreColor(selected.access.amenityScore) }}>
                      {selected.access.amenityScore.toFixed(1)}
                    </b>
                    <ScoreDots value={selected.access.amenityScore} />
                  </div>
                )}
              </div>
            ) : (
              <div className="gd-unreviewed">
                <p>
                  Nobody has reviewed {selected.name} yet, so there are no
                  resident scores for power, security, flooding and the rest.
                  Emergency access and amenities come from map data.
                </p>
                <Link href={reviewForm(selected)} className="gd-btn gd-btn-primary">
                  Be the first to review it →
                </Link>
              </div>
            )}

            <div className="gd-emergency">
              <h3>🚑 How fast help reaches you</h3>
              {selected.access ? (
                <>
                  {EMERGENCY_CATEGORIES.map((c) => {
                    const p = selected.access!.nearest[c];
                    return (
                      <div key={c} className="gd-em-row">
                        <span>
                          {PLACE_LABELS[c].icon} {p?.name ?? PLACE_LABELS[c].label}
                        </span>
                        <b>
                          {p
                            ? `${p.estimated ? "~" : ""}${p.driveMinutes} min`
                            : "None within 30 km"}
                        </b>
                      </div>
                    );
                  })}
                  <div className="gd-em-row gd-em-total">
                    <span>Emergency score</span>
                    <b>{selected.access.emergencyScore.toFixed(1)} / 5</b>
                  </div>
                  {!selScores && (
                    <div className="gd-em-row">
                      <span>🏪 Amenities score</span>
                      <b>{selected.access.amenityScore.toFixed(1)} / 5</b>
                    </div>
                  )}
                </>
              ) : (
                <p className="gd-em-note">
                  {selected.emergencyRating != null
                    ? `Residents rate it ${selected.emergencyRating.toFixed(1)}/5. Drive times appear after the area is mapped.`
                    : "Drive times to the nearest hospital, police and fire station appear after the area is mapped."}
                </p>
              )}
            </div>
          </div>

          <div className="gd-actions">
            <Link href={`/neighbourhood/${selected.slug}`} className="gd-btn gd-btn-primary">
              View full details for {selected.name} →
            </Link>
            <button
              className="gd-btn gd-btn-ghost"
              onClick={() => toggleCompare(selected.slug)}
              disabled={!inCompare(selected.slug) && compareSlugs.length >= MAX_COMPARE}
            >
              {inCompare(selected.slug) ? "✓ Added to compare" : "⚖ Add to compare"}
            </button>
            <Link href={reviewForm(selected)} className="gd-btn gd-btn-ghost">
              + Review {selected.name}
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}

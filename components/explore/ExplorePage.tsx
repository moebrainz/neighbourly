"use client";

import "./explore.css";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import Icon from "./Icon";
import SiteFooter from "@/components/site/SiteFooter";
import SiteNav from "@/components/site/SiteNav";
import SearchBox from "./SearchBox";
import IntentPicker from "./IntentPicker";
import StatCards from "./StatCards";
import Leaderboard from "./Leaderboard";
import ExploreMap, { MapLegend } from "./ExploreMap";
import Methodology from "./Methodology";
import { CompareDock, CompareTable, MAX_COMPARE } from "./Compare";
import { ConfidenceTag, ScoreBadge } from "./Bits";
import {
  NO_FILTERS,
  displayName,
  intentScore,
  matches,
  sortAreas,
  type Area,
  type Filters,
  type SortId,
} from "@/lib/explore";
import { unitLabel, type City } from "@/lib/cities";
import { getProfile, type Profile } from "@/lib/profiles";

interface Props {
  city: City;
  neighbourhoods: Area[];
  loadError?: boolean;
  /** "Best for" view to start with, from the ?for= URL parameter. */
  initialProfile?: string | null;
  /** Area to open on load, from the ?area= URL parameter. */
  initialArea?: string | null;
}

const INITIAL_ROWS = 10;
const isNarrow = () => window.matchMedia("(max-width: 760px)").matches;

export default function ExplorePage({ city, neighbourhoods: all, loadError = false, initialProfile = null, initialArea = null }: Props) {
  const router = useRouter();
  const [profile, setProfileState] = useState<Profile | null>(getProfile(initialProfile));
  const [sort, setSort] = useState<SortId>("rated");
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [showAll, setShowAll] = useState(false);
  const [selected, setSelected] = useState<string | null>(() => {
    if (initialArea && all.some((n) => n.slug === initialArea)) return initialArea;
    return sortAreas(all, "rated", getProfile(initialProfile)).find((n) => n.scores)?.slug ?? null;
  });
  const [compare, setCompare] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [view, setView] = useState<"table" | "map">("table");
  const compareRef = useRef<HTMLElement>(null);

  const selectedArea = all.find((n) => n.slug === selected) ?? null;
  const lgas = useMemo(() => Array.from(new Set(all.map((n) => n.lga))).sort(), [all]);
  const reviewedCount = all.filter((n) => n.scores).length;
  const rows = useMemo(
    () => sortAreas(all.filter((n) => matches(n, filters, profile)), sort, profile),
    [all, filters, profile, sort],
  );

  // Keep ?city=, ?for= and ?area= in the URL so a view can be shared.
  const syncUrl = (p: Profile | null, area: string | null) => {
    const url = new URL(window.location.href);
    url.searchParams.set("city", city.id);
    if (p) url.searchParams.set("for", p.id);
    else url.searchParams.delete("for");
    if (area) url.searchParams.set("area", area);
    else url.searchParams.delete("area");
    window.history.replaceState(null, "", url);
  };

  const setProfile = (p: Profile | null) => {
    setProfileState(p);
    setSort("rated");
    const best = sortAreas(all, "rated", p).find((n) => n.scores)?.slug ?? selected;
    setSelected(best);
    syncUrl(p, best);
  };

  // Wait a moment for the row to render (filters may have just been cleared).
  const reveal = (slug: string) =>
    setTimeout(
      () =>
        document
          .getElementById(isNarrow() ? `card-${slug}` : `row-${slug}`)
          ?.scrollIntoView({ behavior: "smooth", block: isNarrow() ? "start" : "nearest" }),
      60,
    );

  // From the table: clicking the open row closes it.
  const selectFromList = (slug: string) => {
    const next = selected === slug ? null : slug;
    setSelected(next);
    syncUrl(profile, next);
  };
  // From the map or search: open the area and bring its row into view.
  const selectAndReveal = (slug: string) => {
    setSelected(slug);
    syncUrl(profile, slug);
    // Make sure the row is in the list being shown.
    const idx = rows.findIndex((n) => n.slug === slug);
    if (idx === -1) setFilters({ ...NO_FILTERS });
    if (idx >= INITIAL_ROWS || idx === -1) setShowAll(true);
    if (!isNarrow()) reveal(slug);
  };

  const toggleCompare = (slug: string) =>
    setCompare((cur) =>
      cur.includes(slug) ? cur.filter((s) => s !== slug) : cur.length >= MAX_COMPARE ? cur : [...cur, slug],
    );
  const openCompare = () => {
    if (compare.length === 0 && selected) setCompare([selected]);
    setCompareOpen(true);
    requestAnimationFrame(() => {
      compareRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      compareRef.current?.focus({ preventScroll: true });
    });
  };
  const compared = compare.flatMap((s) => all.find((n) => n.slug === s) ?? []);

  // On phones an open area fills the screen, so start with the list closed.
  useEffect(() => {
    if (!initialArea && isNarrow()) setSelected(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // /neighbourhood#compare (the header's "Compare areas" link from other pages).
  // Also when the header's Compare link is clicked on this page.
  const openCompareRef = useRef(openCompare);
  openCompareRef.current = openCompare;
  useEffect(() => {
    const check = () => {
      if (window.location.hash === "#compare") openCompareRef.current();
    };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hero = (
    <section className="ex-top">
      <div className="ex-wrap ex-top-in">
        <div>
          <h1>
            Find your place in <em>{city.name}.</em>
          </h1>
          <p className="ex-lede">
            Make informed decisions about where to live, invest, or establish your business with neighbourhood
            insights covering safety, power, flooding, transport, and everyday amenities.
          </p>
        </div>
        <div className="ex-top-s">
          <SearchBox
            city={city}
            areas={all}
            query={filters.query}
            onQuery={(q) => {
              setFilters((f) => ({ ...f, query: q }));
              if (q) setShowAll(true);
            }}
            onPickArea={selectAndReveal}
            onPickLga={(lga) => {
              setFilters((f) => ({ ...f, lga, query: "" }));
              document.getElementById("areas")?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            resultCount={rows.length}
          />
          <button type="button" className="ex-link sm" onClick={openCompare}>
            <Icon name="scale" size={14} />
            Compare neighbourhoods
          </button>
        </div>
      </div>
      <div className="ex-wrap">
        <IntentPicker profile={profile} onChange={setProfile} />
      </div>
    </section>
  );

  if (loadError || all.length === 0) {
    return (
      <div className="ex">
        <SiteNav active="explore" city={city}>
          <button type="button" className="hp-btn hp-btn-ghost ex-compare-btn" onClick={openCompare}>
            <Icon name="scale" size={16} />
            Compare{compare.length > 0 ? ` (${compare.length})` : ""}
          </button>
        </SiteNav>
        {hero}
        <div className="ex-wrap ex-blk">
          <div className="ex-card ex-empty big" role={loadError ? "alert" : undefined}>
            <Icon name={loadError ? "triangle-alert" : "map-pin"} size={24} />
            <p>
              {loadError
                ? "We couldn't load neighbourhood data just now."
                : "No neighbourhoods yet. Be the first to rate your area."}
            </p>
            {loadError ? (
              <button type="button" className="ex-btn primary sm" onClick={() => router.refresh()}>
                <Icon name="rotate-ccw" size={14} />
                Try again
              </button>
            ) : (
              <Link href="/form" className="ex-btn primary sm">Add a review</Link>
            )}
          </div>
        </div>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="ex">
      <a className="ex-skip" href="#areas">Skip to neighbourhoods</a>
      <SiteNav active="explore" city={city}>
          <button type="button" className="hp-btn hp-btn-ghost ex-compare-btn" onClick={openCompare}>
            <Icon name="scale" size={16} />
            Compare{compare.length > 0 ? ` (${compare.length})` : ""}
          </button>
        </SiteNav>
      {hero}
      <div className="ex-wrap ex-blk">
        <StatCards city={city} areas={all} profile={profile} />
      </div>

      <div className="ex-wrap ex-blk ex-viewseg">
        <div className="ex-seg" role="tablist" aria-label="Show as">
          <button type="button" role="tab" aria-selected={view === "table"} className={view === "table" ? "on" : ""} onClick={() => setView("table")}>
            <Icon name="table" size={15} />
            List
          </button>
          <button type="button" role="tab" aria-selected={view === "map"} className={view === "map" ? "on" : ""} onClick={() => {
              setView("map");
              requestAnimationFrame(() => document.querySelector(".ex-viewseg")?.scrollIntoView({ block: "start" }));
            }}>
            <Icon name="map" size={15} />
            Map
          </button>
        </div>
      </div>

      <div className="ex-wrap ex-blk ex-main" data-view={view} id="areas">
        <Leaderboard
          city={city}
          rows={rows}
          total={all.length}
          reviewedCount={reviewedCount}
          lgas={lgas}
          profile={profile}
          sort={sort}
          onSort={setSort}
          filters={filters}
          onFilters={setFilters}
          onClearFilters={() => setFilters(NO_FILTERS)}
          selected={selected}
          onSelect={selectFromList}
          compare={compare}
          onToggleCompare={toggleCompare}
          compareFull={compare.length >= MAX_COMPARE}
          showAll={showAll}
          onShowAll={() => setShowAll(true)}
          initialCount={INITIAL_ROWS}
        />
        <aside className="ex-side">
          <div className="ex-mapcard">
            <ExploreMap key={city.id} city={city} areas={all} profile={profile} selected={selectedArea} onSelect={selectAndReveal} />
            {selectedArea && (
              <div className="ex-mapsel">
                <div>
                  <b>{displayName(selectedArea.name)}</b>
                  <small>{unitLabel(selectedArea.lga)}</small>
                  <ConfidenceTag n={selectedArea} short />
                </div>
                <ScoreBadge v={intentScore(selectedArea, profile)} size="lg" />
                <button
                  type="button"
                  className="ex-btn primary sm ex-mapsel-go"
                  onClick={() => {
                    setView("table");
                    reveal(selectedArea.slug);
                  }}
                >
                  View details
                </button>
              </div>
            )}
          </div>
          <MapLegend profile={profile} />
          <div className="ex-card ex-method-card">
            <Methodology open />
          </div>
        </aside>
      </div>

      {compareOpen && (
        <div className="ex-wrap ex-blk">
          <CompareTable
            ref={compareRef}
            areas={compared}
            all={all}
            profile={profile}
            onAdd={toggleCompare}
            onRemove={toggleCompare}
            onClose={() => setCompareOpen(false)}
          />
        </div>
      )}

      <SiteFooter />
      {!compareOpen && (
        <CompareDock
          areas={compared}
          onRemove={toggleCompare}
          onOpen={openCompare}
          onClear={() => setCompare([])}
        />
      )}
    </div>
  );
}

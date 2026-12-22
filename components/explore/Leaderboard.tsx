"use client";

import Link from "next/link";
import { Fragment } from "react";
import Icon from "./Icon";
import AreaDetail from "./AreaDetail";
import { ConfidenceTag, ScoreBadge } from "./Bits";
import {
  CATEGORIES,
  bestNetworks,
  powerBandText,
  FLOOD_FILTERS,
  SORTS,
  band,
  displayName,
  fmt,
  intentScore,
  reviewFormUrl,
  value,
  type Area,
  type Filters,
  type FloodFilter,
  type SortId,
} from "@/lib/explore";
import { unitLabel, type City } from "@/lib/cities";
import type { Profile } from "@/lib/profiles";

interface Props {
  rows: Area[];
  total: number;
  reviewedCount: number;
  city: City;
  lgas: string[];
  profile: Profile | null;
  sort: SortId;
  onSort: (s: SortId) => void;
  filters: Filters;
  onFilters: (f: Filters) => void;
  onClearFilters: () => void;
  selected: string | null;
  onSelect: (slug: string) => void;
  compare: string[];
  onToggleCompare: (slug: string) => void;
  compareFull: boolean;
  showAll: boolean;
  onShowAll: () => void;
  initialCount: number;
}

// Table columns that can be sorted by clicking their header.
const HEADER_SORT: Partial<Record<string, SortId>> = { flooding: "flood" };

export default function Leaderboard(p: Props) {
  const title = p.profile ? `Best for ${p.profile.label.toLowerCase()}` : "Top neighbourhoods";
  const shown = p.showAll ? p.rows : p.rows.slice(0, p.initialCount);
  const scoredRank = new Map<string, number>();
  p.rows.filter((n) => n.scores).forEach((n, i) => scoredRank.set(n.slug, i + 1));
  const rankable = p.sort !== "az" && p.sort !== "reviews";
  const active =
    p.filters.lga || p.filters.minRating || p.filters.flood !== "any" || p.filters.reviewedOnly || p.filters.query;

  const set = (patch: Partial<Filters>) => p.onFilters({ ...p.filters, ...patch });
  const scoreLabel = p.profile ? `For ${p.profile.label.split(" ")[0].toLowerCase()}` : "Overall";

  const compareBox = (n: Area) => {
    const on = p.compare.includes(n.slug);
    return (
      <label className={`ex-cb ${on ? "on" : ""} ${!on && p.compareFull ? "dis" : ""}`} title={!on && p.compareFull ? "You can compare up to 4 areas" : undefined}>
        <input
          type="checkbox"
          checked={on}
          disabled={!on && p.compareFull}
          onChange={() => p.onToggleCompare(n.slug)}
          aria-label={`Compare ${displayName(n.name)}`}
        />
        {on && <Icon name="check" size={12} />}
      </label>
    );
  };

  const filterBar = (
    <div className="ex-filters" role="group" aria-label="Sort and filter">
      <label className="ex-select">
        <span>Sort</span>
        <select value={p.sort} onChange={(e) => p.onSort(e.target.value as SortId)}>
          {SORTS.map((s) => (
            <option key={s.id} value={s.id} title={s.hint}>
              {s.id === "rated" && p.profile ? `Best for ${p.profile.label.toLowerCase()}` : s.label}
            </option>
          ))}
        </select>
        <Icon name="chevron-down" size={14} />
      </label>
      <label className="ex-select">
        <span>{p.city.unit}</span>
        <select value={p.filters.lga} onChange={(e) => set({ lga: e.target.value })}>
          <option value="">All {p.city.unit}s</option>
          {p.lgas.map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>
        <Icon name="chevron-down" size={14} />
      </label>
      <label className="ex-select">
        <span>Min rating</span>
        <select value={p.filters.minRating} onChange={(e) => set({ minRating: Number(e.target.value) })}>
          <option value={0}>Any</option>
          <option value={3}>3.0+</option>
          <option value={3.5}>3.5+</option>
          <option value={4}>4.0+</option>
        </select>
        <Icon name="chevron-down" size={14} />
      </label>
      <label className="ex-select">
        <span>Flood risk</span>
        <select value={p.filters.flood} onChange={(e) => set({ flood: e.target.value as FloodFilter })}>
          {FLOOD_FILTERS.map((f) => (
            <option key={f.id} value={f.id}>{f.label}</option>
          ))}
        </select>
        <Icon name="chevron-down" size={14} />
      </label>
      <label className="ex-toggle">
        <input type="checkbox" checked={p.filters.reviewedOnly} onChange={(e) => set({ reviewedOnly: e.target.checked })} />
        <i aria-hidden />
        Reviewed only
      </label>
      {active && (
        <button type="button" className="ex-link sm" onClick={p.onClearFilters}>
          <Icon name="rotate-ccw" size={13} />
          Clear filters
        </button>
      )}
    </div>
  );

  const empty = (
    <div className="ex-empty big">
      <Icon name="search" size={24} />
      <p>
        <b>No neighbourhoods match these filters.</b>
        <br />
        {p.filters.minRating || p.filters.flood !== "any"
          ? `Only ${p.reviewedCount} of ${p.total} areas have resident scores so far, so rating and flood filters leave few results.`
          : "Try a different search or filter."}
      </p>
      <button type="button" className="ex-btn ghost sm" onClick={p.onClearFilters}>
        Clear filters
      </button>
    </div>
  );

  // Table and phone strip show only the resident-rated categories. Emergency
  // access and amenities (map data) stay in the area detail and Compare.
  const cols = CATEGORIES.filter((c) => c.source === "res");
  const detailFor = (n: Area) => (
    <AreaDetail
      n={n}
      inCompare={p.compare.includes(n.slug)}
      compareFull={p.compareFull}
      onCompare={() => p.onToggleCompare(n.slug)}
    />
  );

  return (
    <section className="ex-card ex-board" aria-labelledby="ex-board-title">
      <div className="ex-card-h">
        <div>
          <h2 id="ex-board-title">{title}</h2>
          <small className="ex-muted">
            {p.rows.length === p.total ? `${p.total} neighbourhoods` : `${p.rows.length} of ${p.total} neighbourhoods`} ·{" "}
            {p.reviewedCount} with resident reviews · select a row for details
          </small>
        </div>
        {filterBar}
      </div>

      {p.rows.length === 0 ? (
        empty
      ) : (
        <>
          {/* Desktop and tablet: one row per area, every category as a column. */}
          <div className="ex-tscroll">
            <table className="ex-table">
              <caption className="ex-sr">{title}. Scores out of 5; 5 is best.</caption>
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col" className="l">Neighbourhood</th>
                  <th scope="col" aria-sort={p.sort === "rated" ? "descending" : undefined}>
                    <button type="button" className={p.sort === "rated" ? "on" : ""} onClick={() => p.onSort("rated")}>
                      {scoreLabel}
                      <Icon name={p.sort === "rated" ? "arrow-down" : "arrow-up-down"} size={12} />
                    </button>
                  </th>
                  {cols.map((c) => {
                    const sid = HEADER_SORT[c.key];
                    return (
                      <th scope="col" key={c.key} title={c.source === "map" ? `${c.label} (map data)` : c.label} aria-sort={sid && p.sort === sid ? "descending" : undefined}>
                        {sid ? (
                          <button type="button" className={p.sort === sid ? "on" : ""} onClick={() => p.onSort(sid)}>
                            <Icon name={c.icon} size={14} />
                            <span>{c.short}</span>
                          </button>
                        ) : (
                          <span className="ex-th">
                            <Icon name={c.icon} size={14} />
                            <span>{c.short}</span>
                          </span>
                        )}
                      </th>
                    );
                  })}
                  <th scope="col" aria-sort={p.sort === "reviews" ? "descending" : undefined}>
                    <button type="button" className={p.sort === "reviews" ? "on" : ""} onClick={() => p.onSort("reviews")}>
                      Reviews
                      <Icon name={p.sort === "reviews" ? "arrow-down" : "arrow-up-down"} size={12} />
                    </button>
                  </th>
                  <th scope="col"><span className="ex-sr">Compare</span><Icon name="scale" size={14} /></th>
                </tr>
              </thead>
              <tbody>
                {shown.map((n) => {
                  const on = p.selected === n.slug;
                  const s = intentScore(n, p.profile);
                  return (
                    <Fragment key={n.slug}>
                      <tr
                        id={`row-${n.slug}`}
                        className={`${on ? "on" : ""} ${n.scores ? "" : "un"}`}
                        onClick={(e) => {
                          if ((e.target as HTMLElement).closest("input,label,a")) return;
                          p.onSelect(n.slug);
                        }}
                      >
                        <td className="rk">{rankable && n.scores ? scoredRank.get(n.slug) : ""}</td>
                        <td className="l nm">
                          <button type="button" aria-expanded={on} aria-controls={on ? `detail-${n.slug}` : undefined} onClick={() => p.onSelect(n.slug)}>
                            <b>{displayName(n.name)}</b>
                            <small>{n.lga}</small>
                          </button>
                        </td>
                        <td>{n.scores ? <ScoreBadge v={s} /> : <span className="ex-nodata">–</span>}</td>
                        {cols.map((c) => {
                          const v = value(n, c.key);
                          const nets = c.key === "network" ? bestNetworks(n) : [];
                          const pb = c.key === "power" ? powerBandText(n) : null;
                          return (
                            <td key={c.key} className={`hc ${band(v)}`}>
                              {v == null ? <span aria-label="No data">–</span> : <span>{fmt(v)}</span>}
                              {pb && <small className="ex-net" title="Electricity band residents reported">{pb}</small>}
                              {nets.length > 0 && <small className="ex-net" title={`Best network: ${nets.join(", ")}`}>{nets.join(" · ")}</small>}
                            </td>
                          );
                        })}
                        <td className="ex-revn">{n.reviews}</td>
                        <td>{compareBox(n)}</td>
                      </tr>
                      {on && (
                        <tr className="ex-exp" id={`detail-${n.slug}`}>
                          <td colSpan={cols.length + 5}>{detailFor(n)}</td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Phones: a card per area with a strip of category scores. */}
          <ul className="ex-plist">
            {shown.map((n) => {
              const on = p.selected === n.slug;
              const s = intentScore(n, p.profile);
              return (
                <li key={n.slug} id={`card-${n.slug}`} className={`ex-pc ${on ? "on" : ""} ${n.scores ? "" : "un"}`}>
                  <div className="ex-pc-h">
                    <span className="rk">{rankable && n.scores ? scoredRank.get(n.slug) : ""}</span>
                    <button type="button" className="ex-pc-name" aria-expanded={on} onClick={() => p.onSelect(n.slug)}>
                      <b>{displayName(n.name)}</b>
                      <small>{unitLabel(n.lga)}</small>
                    </button>
                    {n.scores ? (
                      <ScoreBadge v={s} size="lg" />
                    ) : (
                      <Link className="ex-link sm" href={reviewFormUrl(n)}>Review it</Link>
                    )}
                    {compareBox(n)}
                  </div>
                  {n.scores && (
                    <div className="ex-heat" aria-label="Category scores">
                      {cols.map((c) => {
                        const v = value(n, c.key);
                        return (
                          <span key={c.key} className={band(v)} title={`${c.label}: ${fmt(v)}`}>
                            <Icon name={c.icon} size={12} />
                            <b>{fmt(v)}</b>
                            <span className="ex-sr">{c.label}</span>
                          </span>
                        );
                      })}
                    </div>
                  )}
                  {n.scores && (
                    <p className="ex-pc-net">
                      <Icon name="signal" size={13} />
                      Best network: <b>{bestNetworks(n).join(", ") || "No data"}</b>
                    </p>
                  )}
                  {n.scores && (
                    <p className="ex-pc-net">
                      <Icon name="zap" size={13} />
                      Electricity band: <b>{powerBandText(n) ?? "Not reported"}</b>
                    </p>
                  )}
                  <ConfidenceTag n={n} />
                  {on && <div className="ex-pc-detail">{detailFor(n)}</div>}
                </li>
              );
            })}
          </ul>

          <div className="ex-tfoot">
            <span className="ex-muted">
              Showing {shown.length} of {p.rows.length}
            </span>
            {!p.showAll && p.rows.length > p.initialCount && (
              <button type="button" className="ex-btn ghost sm" onClick={p.onShowAll}>
                View all {p.rows.length} neighbourhoods
                <Icon name="chevron-down" size={14} />
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}

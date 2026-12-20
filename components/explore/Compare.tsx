"use client";

import { forwardRef, Fragment } from "react";
import Icon from "./Icon";
import {
  CATEGORIES,
  bestNetworks,
  powerBandText,
  band,
  displayName,
  fmt,
  intentScore,
  value,
  type Area,
} from "@/lib/explore";
import type { Profile } from "@/lib/profiles";

export const MAX_COMPARE = 4;

/** Bar along the bottom of the screen while areas are picked for comparison. */
export function CompareDock({ areas, onRemove, onOpen, onClear }: {
  areas: Area[];
  onRemove: (slug: string) => void;
  onOpen: () => void;
  onClear: () => void;
}) {
  if (areas.length === 0) return null;
  return (
    <div className="ex-dock" role="region" aria-label="Areas to compare">
      <div className="ex-dock-in">
        <span className="ex-dock-l">
          <Icon name="scale" size={16} />
          Compare
        </span>
        {areas.map((n) => (
          <span className="ex-dchip" key={n.slug}>
            {displayName(n.name)}
            <button type="button" aria-label={`Remove ${displayName(n.name)} from compare`} onClick={() => onRemove(n.slug)}>
              <Icon name="x" size={12} />
            </button>
          </span>
        ))}
        {areas.length < MAX_COMPARE && (
          <span className="ex-dchip add">Tick up to {MAX_COMPARE - areas.length} more</span>
        )}
        <button type="button" className="ex-dock-clear" onClick={onClear}>Clear</button>
        <button type="button" className="ex-btn primary sm" onClick={onOpen} disabled={areas.length < 2}>
          {areas.length < 2 ? "Pick one more to compare" : `Compare ${areas.length} areas`}
        </button>
      </div>
    </div>
  );
}

interface TableProps {
  areas: Area[];
  all: Area[];
  profile: Profile | null;
  onAdd: (slug: string) => void;
  onRemove: (slug: string) => void;
  onClose: () => void;
}

/** Side-by-side table. Missing values say "No data"; the best value in a row is outlined. */
export const CompareTable = forwardRef<HTMLElement, TableProps>(function CompareTable(
  { areas, all, profile, onAdd, onRemove, onClose },
  ref,
) {
  const rows: { label: string; get: (n: Area) => number | null; score: boolean }[] = [
    ...(profile ? [{ label: `For ${profile.label.toLowerCase()}`, get: (n: Area) => intentScore(n, profile), score: true }] : []),
    { label: "Overall", get: (n) => n.overall, score: true },
    ...CATEGORIES.map((c) => ({ label: c.label, get: (n: Area) => value(n, c.key), score: true })),
    { label: "Reviews", get: (n) => n.reviews, score: false },
  ];
  const addable = all
    .filter((n) => !areas.some((a) => a.slug === n.slug))
    .sort((a, b) => displayName(a.name).localeCompare(displayName(b.name)));
  return (
    <section className="ex-card ex-compare" id="compare" ref={ref} aria-labelledby="ex-compare-title" tabIndex={-1}>
      <div className="ex-card-h">
        <div>
          <h2 id="ex-compare-title">Compare neighbourhoods</h2>
          <small className="ex-muted">
            Up to {MAX_COMPARE} areas. The best value in each row is outlined. Missing values say “No data”, never a guess.
          </small>
        </div>
        <div className="ex-compare-a">
          <label className="ex-select">
            <span className="ex-sr">Add an area to compare</span>
            <select value="" onChange={(e) => e.target.value && onAdd(e.target.value)} disabled={areas.length >= MAX_COMPARE}>
              <option value="">{areas.length >= MAX_COMPARE ? `${MAX_COMPARE} areas max` : "+ Add an area"}</option>
              {addable.map((n) => (
                <option key={n.slug} value={n.slug}>
                  {displayName(n.name)} ({n.lga})
                </option>
              ))}
            </select>
            <Icon name="chevron-down" size={14} />
          </label>
          <button type="button" className="ex-iconbtn" aria-label="Close compare" onClick={onClose}>
            <Icon name="x" size={16} />
          </button>
        </div>
      </div>
      {areas.length === 0 ? (
        <div className="ex-empty big">
          <Icon name="scale" size={24} />
          <p>No areas picked yet. Tick areas in the table, or add one above.</p>
        </div>
      ) : (
        <div className="ex-cmp-wrap">
          <table className="ex-cmp">
            <thead>
              <tr>
                <th scope="col"><span className="ex-sr">Category</span></th>
                {areas.map((n) => (
                  <th scope="col" key={n.slug}>
                    <b>{displayName(n.name)}</b>
                    <small>{n.lga}</small>
                    <button type="button" className="ex-x" aria-label={`Remove ${displayName(n.name)}`} onClick={() => onRemove(n.slug)}>
                      <Icon name="x" size={14} />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const vals = areas.map(r.get);
                const present = vals.filter((v): v is number => v != null);
                const best = areas.length > 1 && present.length > 1 ? Math.max(...present) : null;
                return (
                  <Fragment key={r.label}>
                  <tr>
                    <th scope="row">{r.label}</th>
                    {vals.map((v, i) => (
                      <td key={areas[i].slug}>
                        {!r.score ? (
                          v
                        ) : v == null ? (
                          <span className="ex-nodata">No data</span>
                        ) : (
                          <span className={`ex-cell ${band(v)} ${v === best ? "best" : ""}`}>
                            {fmt(v)}
                            {v === best && <span className="ex-sr"> (best)</span>}
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                  {r.label === "Power" && (
                    <tr className="ex-cmp-net">
                      <th scope="row">Electricity band</th>
                      {areas.map((n) => (
                        <td key={n.slug}>
                          {powerBandText(n) ? <b>{powerBandText(n)}</b> : <span className="ex-nodata">No data</span>}
                        </td>
                      ))}
                    </tr>
                  )}
                  {r.label === "Network" && (
                    <tr className="ex-cmp-net">
                      <th scope="row">Best network</th>
                      {areas.map((n) => {
                        const nets = bestNetworks(n);
                        return (
                          <td key={n.slug}>
                            {nets.length ? <b>{nets.join(", ")}</b> : <span className="ex-nodata">No data</span>}
                          </td>
                        );
                      })}
                    </tr>
                  )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
          {areas.length === 1 && <p className="ex-note">Add at least one more area to see how they stack up.</p>}
        </div>
      )}
    </section>
  );
});

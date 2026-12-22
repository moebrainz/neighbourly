"use client";

import { useId, useMemo, useState } from "react";
import Icon from "./Icon";
import { ScoreBadge } from "./Bits";
import { unitLabel, type City } from "@/lib/cities";
import { confidence, displayName, type Area } from "@/lib/explore";

type Suggestion =
  | { kind: "area"; area: Area }
  | { kind: "lga"; lga: string; count: number };

interface Props {
  city: City;
  areas: Area[];
  query: string;
  onQuery: (q: string) => void;
  onPickArea: (slug: string) => void;
  onPickLga: (lga: string) => void;
  /** Number of rows the current query leaves in the table, for screen readers. */
  resultCount: number;
}

/**
 * Search with suggestions (neighbourhoods and LGAs). Typing also filters the
 * table; picking a suggestion selects that area or LGA.
 */
export default function SearchBox({ city, areas, query, onQuery, onPickArea, onPickLga, resultCount }: Props) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const suggestions: Suggestion[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const byArea = areas
      .filter((a) => a.name.toLowerCase().includes(q))
      .sort((a, b) => +b.name.toLowerCase().startsWith(q) - +a.name.toLowerCase().startsWith(q))
      .slice(0, 6)
      .map((area) => ({ kind: "area" as const, area }));
    const lgas = new Map<string, number>();
    areas.forEach((a) => lgas.set(a.lga, (lgas.get(a.lga) ?? 0) + 1));
    const byLga = Array.from(lgas)
      .filter(([lga]) => lga.toLowerCase().includes(q))
      .slice(0, 3)
      .map(([lga, count]) => ({ kind: "lga" as const, lga, count }));
    return [...byArea, ...byLga];
  }, [areas, query]);

  const pick = (s: Suggestion) => {
    setOpen(false);
    if (s.kind === "area") {
      onQuery("");
      onPickArea(s.area.slug);
    } else {
      onQuery("");
      onPickLga(s.lga);
    }
  };

  const showList = open && query.trim().length > 0;
  const optId = (i: number) => `${id}-opt-${i}`;

  return (
    <div className="ex-search">
      <label className="ex-sr" htmlFor={`${id}-q`}>
        Search neighbourhood, area or {city.unitText}
      </label>
      <Icon name="search" size={20} />
      <input
        id={`${id}-q`}
        type="search"
        role="combobox"
        aria-expanded={showList}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={showList && suggestions[active] ? optId(active) : undefined}
        placeholder={`Search neighbourhood, area or ${city.unitText}...`}
        autoComplete="off"
        value={query}
        onChange={(e) => {
          onQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (!showList) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, suggestions.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === "Enter" && suggestions[active]) {
            e.preventDefault();
            pick(suggestions[active]);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
      />
      {query && (
        <button type="button" className="ex-search-clear" aria-label="Clear search" onClick={() => onQuery("")}>
          <Icon name="x" size={16} />
        </button>
      )}
      <span className="ex-sr" aria-live="polite">
        {query.trim() ? `${resultCount} neighbourhood${resultCount === 1 ? "" : "s"} match` : ""}
      </span>
      {showList && (
        <div className="ex-sugg" id={`${id}-list`} role="listbox" aria-label="Suggestions">
          {suggestions.length === 0 && (
            <p className="ex-sugg-empty">
              No {city.name} neighbourhood or {city.unitText} matches “{query}”. Try a nearby area, or{" "}
              <a href="/form">add a review</a> to put it on the map.
            </p>
          )}
          {suggestions.map((s, i) => (
            <div
              key={s.kind === "area" ? s.area.slug : `lga-${s.lga}`}
              id={optId(i)}
              role="option"
              aria-selected={i === active}
              className={`ex-sugg-i ${i === active ? "on" : ""}`}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(s)}
            >
              <Icon name={s.kind === "area" ? "map-pin" : "layers"} size={16} />
              <span>
                <b>{s.kind === "area" ? displayName(s.area.name) : unitLabel(s.lga)}</b>
                <small>
                  {s.kind === "area"
                    ? `${unitLabel(s.area.lga)} · ${confidence(s.area) === "none" ? "No reviews yet" : `${s.area.reviews} review${s.area.reviews === 1 ? "" : "s"}`}`
                    : `${s.count} neighbourhood${s.count === 1 ? "" : "s"}`}
                </small>
              </span>
              {s.kind === "area" && <ScoreBadge v={s.area.overall} />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

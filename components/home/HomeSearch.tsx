"use client";

import { useRouter } from "next/navigation";
import { useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import Icon from "@/components/explore/Icon";
import { unitLabel, type City } from "@/lib/cities";
import { displayName, f1, plural } from "@/lib/home";

export interface SearchArea {
  slug: string;
  name: string;
  lga: string;
  overall: number | null;
  reviews: number;
}

const MAX = 6;

/** Matches by area name first, then by LGA or area council. */
function match(areas: SearchArea[], q: string): SearchArea[] {
  const s = q.trim().toLowerCase();
  if (!s) return areas.slice(0, MAX);
  const starts = areas.filter((a) => a.name.toLowerCase().startsWith(s));
  const inName = areas.filter((a) => !starts.includes(a) && a.name.toLowerCase().includes(s));
  const inLga = areas.filter((a) => !starts.includes(a) && !inName.includes(a) && a.lga.toLowerCase().includes(s));
  return [...starts, ...inName, ...inLga].slice(0, MAX);
}

/** Area search with suggestions: arrow keys move, Enter opens, Escape closes. */
export default function HomeSearch({ city, areas }: { city: City; areas: SearchArea[] }) {
  const router = useRouter();
  const id = useId();
  const listId = `${id}-list`;
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [going, setGoing] = useState<string | null>(null);
  const hits = useMemo(() => match(areas, query), [areas, query]);

  const go = (a: SearchArea | undefined) => {
    setOpen(false);
    setGoing(a ? displayName(a.name) : "all areas");
    router.push(a ? `/neighbourhood/${a.slug}` : "/neighbourhood");
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    go(query.trim() ? hits[open ? active : 0] : undefined);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return setOpen(true);
      if (!hits.length) return;
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (i + step + hits.length) % hits.length);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const status = going
    ? `Opening ${going}…`
    : open && query.trim()
      ? hits.length
        ? `${plural(hits.length, "area")} found`
        : "No listed area matches"
      : "";

  return (
    <form className="hp-search" role="search" onSubmit={submit} aria-label={`Search ${city.name} neighbourhoods`}>
      <label htmlFor={`${id}-q`} className="hp-sr">
        Search a neighbourhood or {city.unitText} in {city.name}
      </label>
      <Icon name="search" size={20} />
      <input
        ref={input}
        id={`${id}-q`}
        type="search"
        autoComplete="off"
        placeholder={`Search ${city.name}, e.g. ${city.known.split(", ")[1]}`}
        value={query}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && hits[active] ? `${id}-o${active}` : undefined}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKey}
      />
      {query && (
        <button
          type="button"
          className="hp-search-clear"
          aria-label="Clear search"
          // Keep focus in the box, so the suggestions don't close and reopen.
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            setQuery("");
            input.current?.focus();
          }}
        >
          <Icon name="x" size={16} />
        </button>
      )}
      <button type="submit" className="hp-btn" disabled={!!going} aria-label="Search">
        {going ? <span className="hp-spinner" aria-hidden /> : <span className="hp-search-go">Search</span>}
      </button>
      <ul id={listId} role="listbox" className="hp-sugg" hidden={!open}>
        {hits.map((a, i) => (
          <li
            key={a.slug}
            id={`${id}-o${i}`}
            role="option"
            aria-selected={i === active}
            className={i === active ? "is-active" : undefined}
            // mousedown, so the click lands before the input's blur closes the list.
            onMouseDown={(e) => {
              e.preventDefault();
              go(a);
            }}
            onMouseEnter={() => setActive(i)}
          >
            <Icon name="map-pin" size={16} />
            <span>
              <b>{displayName(a.name)}</b>
              <small>{unitLabel(a.lga)}</small>
            </span>
            <em>{a.overall == null ? "Not reviewed yet" : `${f1(a.overall)} · ${plural(a.reviews, "review")}`}</em>
          </li>
        ))}
        {hits.length === 0 && (
          <li className="hp-sugg-empty" role="presentation">
            No listed area matches “{query.trim()}”.{" "}
            <a href="/neighbourhood" onMouseDown={(e) => e.preventDefault()}>
              Browse all {areas.length} areas
            </a>
          </li>
        )}
      </ul>
      <span className="hp-sr" role="status" aria-live="polite">
        {status}
      </span>
    </form>
  );
}

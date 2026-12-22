import { CITY_LIST, type CityId } from "@/lib/cities";

/**
 * Lagos / Abuja switch in the header. Plain links, not next/link: a full load
 * drops pages Next has cached in the browser for the other city.
 */
export default function CitySwitch({ active, path }: { active: CityId | null; path: string }) {
  return (
    <div className="hp-city" role="group" aria-label="City">
      {CITY_LIST.map((c) => (
        <a key={c.id} href={`${path}?city=${c.id}`} className={c.id === active ? "is-on" : undefined} aria-current={c.id === active ? "true" : undefined}>
          {c.name}
        </a>
      ))}
    </div>
  );
}

import Icon, { type IconName } from "./Icon";
import { displayName, fmt, intentScore, type Area } from "@/lib/explore";
import type { City } from "@/lib/cities";
import type { Profile } from "@/lib/profiles";

/** Headline numbers, from reviewed areas only, each saying how many reviews it rests on. */
export default function StatCards({ city, areas, profile }: { city: City; areas: Area[]; profile: Profile | null }) {
  const reviewed = areas.filter((n) => n.scores && n.overall != null);
  if (reviewed.length === 0) return null;
  const top = (fn: (n: Area) => number) => [...reviewed].sort((a, b) => fn(b) - fn(a))[0];
  const ties = (best: Area, fn: (n: Area) => number) =>
    reviewed.filter((n) => n !== best && fn(n) === fn(best)).map((n) => displayName(n.name));
  const rv = (n: Area) => `${n.reviews} review${n.reviews === 1 ? "" : "s"}`;
  const tieText = (t: string[]) => (t.length ? ` · tied with ${t.join(", ")}` : "");

  const pickFn = (n: Area) => intentScore(n, profile) ?? -1;
  const floodFn = (n: Area) => n.scores!.flooding;
  const safeFn = (n: Area) => n.scores!.security;
  const pick = top(pickFn), flood = top(floodFn), safe = top(safeFn);
  const total = areas.reduce((s, n) => s + n.reviews, 0);
  const avg = reviewed.reduce((s, n) => s + (n.overall ?? 0), 0) / reviewed.length;

  const cards: { icon: IconName; title: string; v: string; name: string; note: string }[] = [
    {
      icon: "trophy",
      title: profile ? `Top pick for ${profile.label.toLowerCase()}` : "Top pick",
      v: fmt(intentScore(pick, profile)),
      name: displayName(pick.name),
      note: `${pick.lga} · ${rv(pick)}${tieText(ties(pick, pickFn))}`,
    },
    {
      icon: "droplets",
      title: "Lowest flood risk",
      v: fmt(flood.scores!.flooding),
      name: displayName(flood.name),
      note: `Flood safety, where 5 means it rarely floods · ${rv(flood)}${tieText(ties(flood, floodFn))}`,
    },
    {
      icon: "shield",
      title: "Safest neighbourhood",
      v: fmt(safe.scores!.security),
      name: displayName(safe.name),
      note: `Security rating · ${rv(safe)}${tieText(ties(safe, safeFn))}`,
    },
    {
      icon: "users",
      title: `${city.name} average`,
      v: avg.toFixed(1),
      name: `${reviewed.length} of ${areas.length} areas reviewed`,
      note:
        total < reviewed.length * 3
          ? `${total} review${total === 1 ? "" : "s"} so far, so treat rankings as early signals`
          : `Average overall score across ${total} reviews`,
    },
  ];
  return (
    <section className="ex-stats" aria-label={`${city.name} at a glance`}>
      {cards.map((c) => (
        <div className="ex-stat" key={c.title}>
          <div className="ex-stat-h">
            <span className="ex-stat-ic">
              <Icon name={c.icon} size={18} />
            </span>
            {c.title}
          </div>
          <div className="ex-stat-v">
            <b>{c.v}</b>
            <span>/ 5</span>
          </div>
          <div className="ex-stat-n">{c.name}</div>
          <p>{c.note}</p>
        </div>
      ))}
    </section>
  );
}

// A drawn outline of a city (water, hills, main roads; see lib/cities) with
// area pins. Used for the coverage section, and in the hero when Mapbox
// can't load.

import type { Bounds, City } from "@/lib/cities";

export interface SketchPin {
  slug: string;
  name: string;
  center: [number, number];
  label: string;
  highlight?: boolean;
  muted?: boolean;
  /** Reviewed by enough residents to count as established. */
  established?: boolean;
}

const W = 1000;
const H = 667;

/** Turns [lng, lat] into a position on a city's drawing. */
const projector =
  ({ west, east, south, north }: Bounds) =>
  ([lng, lat]: [number, number]): [number, number] => [
    ((lng - west) / (east - west)) * W,
    ((north - lat) / (north - south)) * H,
  ];

function PinLink({
  href,
  label,
  onSelect,
  children,
}: {
  href?: string;
  label: string;
  onSelect?: () => void;
  children: React.ReactNode;
}) {
  if (!href) return <g>{children}</g>;
  return (
    <a
      href={href}
      aria-label={label}
      onClick={
        onSelect &&
        ((e) => {
          e.preventDefault();
          onSelect();
        })
      }
    >
      <title>{label}</title>
      {children}
    </a>
  );
}

export default function CitySketch({
  city,
  pins,
  showNames = false,
  label = `Map of ${city.name} showing the areas we have data for`,
  focus,
  onSelect,
  stretch = false,
  decorative = false,
}: {
  city: City;
  pins: SketchPin[];
  /** Fill the box exactly, as a backdrop for pins placed by percentage. */
  stretch?: boolean;
  /** Only a picture: pins are not links, and screen readers skip it. */
  decorative?: boolean;
  /** Called with a pin's slug when it's clicked, instead of opening the area page. */
  onSelect?: (slug: string) => void;
  /** Zoom in on one point (a small location preview); the picture is then decorative. */
  focus?: [number, number];
  /** Write the names of reviewed and highlighted areas next to their pins. */
  showNames?: boolean;
  label?: string;
}) {
  const { water, hills, roads, labels } = city.sketch;
  const project = projector(city.core);
  const poly = (pts: [number, number][]) =>
    pts.map((p) => project(p).map((v) => v.toFixed(1)).join(",")).join(" ");
  // Towns beyond the drawing (Bwari, Kuje) sit on its edge, marked with an arrow.
  const edge: [number, number][] = [];
  const place = (c: [number, number]) => {
    const [x, y] = project(c);
    const at: [number, number] = [Math.min(W - 24, Math.max(24, x)), Math.min(H - 24, Math.max(24, y))];
    // Two towns off the same corner: stack them rather than overprint.
    while (at[0] !== x && edge.some((e) => Math.hypot(e[0] - at[0], e[1] - at[1]) < 40)) at[1] -= 44;
    if (at[0] !== x || at[1] !== y) edge.push(at);
    const arrow = x < 0 ? "←" : x > W ? "→" : y < 0 ? "↑" : y > H ? "↓" : "";
    return { at, arrow };
  };
  return (
    <svg
      className="hp-sketch"
      viewBox={focus ? `${project(focus)[0] - 160} ${project(focus)[1] - 90} 320 180` : `0 0 ${W} ${H}`}
      preserveAspectRatio={stretch ? "none" : focus || decorative ? "xMidYMid slice" : "xMidYMid meet"}
      {...(focus || stretch || decorative ? { "aria-hidden": true } : { role: "img", "aria-label": label })}
    >
      <rect x="-2000" y="-2000" width="5000" height="5000" className="hp-sketch-land" />
      {hills.map((h, i) => (
        <polygon key={i} points={poly(h)} className="hp-sketch-hill" />
      ))}
      {water.map((w, i) => (
        <polygon key={i} points={poly(w)} className="hp-sketch-water" />
      ))}
      {roads.map((r, i) => (
        <polyline key={i} points={poly(r)} className="hp-sketch-road" />
      ))}
      {!stretch &&
        labels.map((l) => (
          <text key={l.text} x={project(l.at)[0]} y={project(l.at)[1]} className={l.kind === "hill" ? "hp-sketch-wlab hp-sketch-hlab" : "hp-sketch-wlab"}>
            {l.text}
          </text>
        ))}
      {pins.map((p) => {
        const { at: [x, y], arrow } = focus ? { at: project(p.center), arrow: "" } : place(p.center);
        const r = p.highlight ? 26 : p.muted ? 10 : 15;
        return (
          <PinLink key={p.slug} href={focus || decorative ? undefined : `/neighbourhood/${p.slug}`} label={`${p.name}: ${p.label}`} onSelect={onSelect && (() => onSelect(p.slug))}>
            <circle
              cx={x}
              cy={y}
              r={r}
              className={p.highlight ? "hp-pin hp-pin-top" : p.muted ? "hp-pin hp-pin-muted" : p.established ? "hp-pin hp-pin-est" : "hp-pin"}
            />
            {p.highlight && !p.muted && (
              <text x={x} y={y + 7} textAnchor="middle" className="hp-pin-text">
                {p.label}
              </text>
            )}
            {showNames && (p.highlight || !p.muted || arrow) && (
              <text x={x > W * 0.8 ? x - r - 6 : x + r + 6} y={y + 6} textAnchor={x > W * 0.8 ? "end" : "start"} className={arrow && p.muted && !p.highlight ? "hp-pin-name hp-pin-far" : "hp-pin-name"}>
                {p.name}
                {arrow && ` ${arrow}`}
              </text>
            )}
          </PinLink>
        );
      })}
    </svg>
  );
}

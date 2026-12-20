// A drawn outline of Lagos (mainland, lagoon, Lekki/VI strip, Atlantic) with
// area pins. Used for the coverage section, and in the hero when Mapbox
// can't load.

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

// Metropolitan Lagos, where the listed areas are. Wider than the map shows
// so that pins near the edge are not cut off.
const BOUNDS = { west: 3.2, east: 3.62, south: 6.4, north: 6.68 };
const W = 1000;
const H = 667;

function project([lng, lat]: [number, number]): [number, number] {
  const { west, east, south, north } = BOUNDS;
  return [((lng - west) / (east - west)) * W, ((north - lat) / (north - south)) * H];
}

const poly = (pts: [number, number][]) =>
  pts.map((p) => project(p).map((v) => v.toFixed(1)).join(",")).join(" ");

const WATER: [number, number][][] = [
  // Lagos Lagoon
  [[3.40,6.505],[3.43,6.53],[3.47,6.545],[3.52,6.565],[3.57,6.57],[3.62,6.565],[6.0,6.565],[6.0,6.475],[3.62,6.475],[3.58,6.488],[3.53,6.47],[3.49,6.465],[3.455,6.47],[3.44,6.475],[3.415,6.48],[3.395,6.488]],
  // Atlantic
  [[1.0,6.415],[3.20,6.415],[3.30,6.425],[3.37,6.43],[3.40,6.418],[3.44,6.41],[3.50,6.425],[3.56,6.435],[3.62,6.44],[6.0,6.44],[6.0,5.0],[1.0,5.0]],
  // Harbour
  [[3.37,6.43],[3.385,6.455],[3.40,6.47],[3.395,6.488],[3.41,6.462],[3.405,6.44],[3.40,6.418]],
  // Badagry creek
  [[1.0,6.455],[3.20,6.455],[3.25,6.462],[3.30,6.452],[3.34,6.445],[3.37,6.43],[3.30,6.425],[3.20,6.415],[1.0,6.415]],
];

const ROADS: [number, number][][] = [
  [[3.20,6.56],[3.27,6.55],[3.33,6.535],[3.36,6.525],[3.38,6.51]],
  [[3.33,6.68],[3.34,6.62],[3.35,6.58],[3.36,6.54],[3.38,6.51],[3.39,6.47]],
  [[3.42,6.68],[3.40,6.60],[3.39,6.556],[3.38,6.51]],
  [[3.42,6.44],[3.47,6.445],[3.52,6.455],[3.57,6.468],[3.62,6.47]],
  [[3.39,6.47],[3.42,6.44]],
  [[3.40,6.60],[3.46,6.61],[3.51,6.62],[3.56,6.63]],
  [[3.26,6.465],[3.30,6.47],[3.35,6.49],[3.38,6.505]],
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

export default function LagosSketch({
  pins,
  showNames = false,
  label = "Map of Lagos showing the areas we have data for",
  focus,
  onSelect,
}: {
  pins: SketchPin[];
  /** Called with a pin's slug when it's clicked, instead of opening the area page. */
  onSelect?: (slug: string) => void;
  /** Zoom in on one point (a small location preview); the picture is then decorative. */
  focus?: [number, number];
  /** Write the names of reviewed and highlighted areas next to their pins. */
  showNames?: boolean;
  label?: string;
}) {
  return (
    <svg
      className="hp-sketch"
      viewBox={focus ? `${project(focus)[0] - 160} ${project(focus)[1] - 90} 320 180` : `0 0 ${W} ${H}`}
      preserveAspectRatio={focus ? "xMidYMid slice" : "xMidYMid meet"}
      {...(focus ? { "aria-hidden": true } : { role: "img", "aria-label": label })}
    >
      <rect x="-2000" y="-2000" width="5000" height="5000" className="hp-sketch-land" />
      {WATER.map((w, i) => (
        <polygon key={i} points={poly(w)} className="hp-sketch-water" />
      ))}
      {ROADS.map((r, i) => (
        <polyline key={i} points={poly(r)} className="hp-sketch-road" />
      ))}
      <text x={project([3.5, 6.52])[0]} y={project([3.5, 6.52])[1]} className="hp-sketch-wlab">Lagos Lagoon</text>
      <text x={project([3.27, 6.428])[0]} y={project([3.27, 6.428])[1]} className="hp-sketch-wlab">Atlantic Ocean</text>
      {pins.map((p) => {
        const [x, y] = project(p.center);
        const r = p.highlight ? 26 : p.muted ? 10 : 15;
        return (
          <PinLink key={p.slug} href={focus ? undefined : `/neighbourhood/${p.slug}`} label={`${p.name}: ${p.label}`} onSelect={onSelect && (() => onSelect(p.slug))}>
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
            {showNames && (p.highlight || !p.muted) && (
              <text x={x + r + 6} y={y + 6} className="hp-pin-name">
                {p.name}
              </text>
            )}
          </PinLink>
        );
      })}
    </svg>
  );
}

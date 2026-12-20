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
}

// Metropolitan Lagos, where the listed areas are. Wider than the map shows
// so that pins near the edge are not cut off.
const BOUNDS = { west: 3.2, east: 3.62, south: 6.4, north: 6.665 };
const W = 1000;
const H = 630;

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
  [[3.33,6.665],[3.34,6.62],[3.35,6.58],[3.36,6.54],[3.38,6.51],[3.39,6.47]],
  [[3.42,6.665],[3.40,6.60],[3.39,6.556],[3.38,6.51]],
  [[3.42,6.44],[3.47,6.445],[3.52,6.455],[3.57,6.468],[3.62,6.47]],
  [[3.39,6.47],[3.42,6.44]],
  [[3.40,6.60],[3.46,6.61],[3.51,6.62],[3.56,6.63]],
  [[3.26,6.465],[3.30,6.47],[3.35,6.49],[3.38,6.505]],
];

export default function LagosSketch({ pins }: { pins: SketchPin[] }) {
  return (
    <svg
      className="hp-sketch"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Map of Lagos showing the areas we have data for"
    >
      <rect x="-2000" y="-2000" width="5000" height="5000" className="hp-sketch-land" />
      {WATER.map((w, i) => (
        <polygon key={i} points={poly(w)} className="hp-sketch-water" />
      ))}
      {ROADS.map((r, i) => (
        <polyline key={i} points={poly(r)} className="hp-sketch-road" />
      ))}
      {pins.map((p) => {
        const [x, y] = project(p.center);
        return (
          <a key={p.slug} href={`/neighbourhood/${p.slug}`}>
            <title>{`${p.name}: ${p.label}`}</title>
            <circle
              cx={x}
              cy={y}
              r={p.highlight ? 24 : 15}
              className={p.highlight ? "hp-pin hp-pin-top" : p.muted ? "hp-pin hp-pin-muted" : "hp-pin"}
            />
            {p.highlight && (
              <text x={x} y={y + 6} textAnchor="middle" className="hp-pin-text">
                {p.label}
              </text>
            )}
          </a>
        );
      })}
    </svg>
  );
}

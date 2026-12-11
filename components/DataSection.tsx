"use client";

import { useEffect, useState } from "react";
import type { NeighbourhoodSummary } from "@/lib/neighbourhoodTypes";

type Bar = { label: string; value: number | null; color: string };

const BAR_DEFS: {
  label: string;
  color: string;
  get: (n: NeighbourhoodSummary) => number | null;
}[] = [
  { label: "Power", color: "var(--data1)", get: (n) => n.scores?.power ?? null },
  { label: "Security", color: "var(--data1)", get: (n) => n.scores?.security ?? null },
  { label: "Flood", color: "var(--data3)", get: (n) => n.scores?.flooding ?? null },
  { label: "Roads", color: "#D97706", get: (n) => n.scores?.roads ?? null },
  { label: "Market", color: "var(--data1)", get: (n) => n.scores?.market ?? null },
  { label: "Transport", color: "var(--data2)", get: (n) => n.scores?.transport ?? null },
  { label: "Network", color: "var(--data4)", get: (n) => n.scores?.network ?? null },
  {
    label: "Emergency",
    color: "var(--data3)",
    get: (n) => n.access?.emergencyScore ?? n.emergencyRating ?? null,
  },
  { label: "Amenities", color: "var(--data2)", get: (n) => n.access?.amenityScore ?? null },
];

// Lagos-wide averages, one bar per category, from the live neighbourhood data.
function averages(list: NeighbourhoodSummary[]): Bar[] {
  return BAR_DEFS.map((d) => {
    const vals = list.map(d.get).filter((v): v is number => v != null);
    return {
      label: d.label,
      color: d.color,
      value: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null,
    };
  });
}

export default function DataSection() {
  const [barData, setBarData] = useState<Bar[]>(
    BAR_DEFS.map((d) => ({ label: d.label, color: d.color, value: null })),
  );
  const [reviews, setReviews] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/neighbourhoods")
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => {
        const list: NeighbourhoodSummary[] = body?.data ?? [];
        setBarData(averages(list));
        setReviews(list.reduce((s, n) => s + n.reviews, 0));
      })
      .catch(() => setReviews(0));
  }, []);

  return (
    <section className="data-section landing-section" id="data">
      <div className="container">
        <p className="section-label reveal">Data Intelligence</p>
        <h2 className="section-title reveal reveal-delay-1">
          Structured data.
          <br />
          <em>Real insight.</em>
        </h2>
        <div className="data-grid">
          {/* Bar Chart Card */}
          <div className="data-card reveal reveal-delay-1">
            <div className="data-card-label">
              Average Score by Category — Lagos
            </div>
            <div className="chart-bars">
              {barData.map((bar, index) => (
                <div key={index} className="bar-group">
                  <div
                    className={`bar-col ${bar.value == null ? "bar-col-empty" : ""}`}
                    title={
                      bar.value == null
                        ? `${bar.label}: no data yet`
                        : `${bar.label}: ${bar.value.toFixed(1)} / 5`
                    }
                    style={{
                      height: `${((bar.value ?? 0) / 5) * 100}%`,
                      background: bar.color,
                      borderRadius: "4px 4px 0 0",
                    }}
                  ></div>
                  <span className="bar-label">{bar.label}</span>
                </div>
              ))}
            </div>
            <p className="data-card-note">
              {reviews == null
                ? "Loading live averages…"
                : reviews === 0
                  ? "Resident scores appear here as reviews come in. Emergency access and amenities come from map data."
                  : `Live averages across Lagos from ${reviews.toLocaleString()} resident review${reviews === 1 ? "" : "s"}, plus map data.`}
            </p>
          </div>

          {/* Radar Chart Card */}
          <div className="data-card reveal reveal-delay-2">
            <div className="data-card-label">
              Example radar — Lekki Phase 1 vs. Mushin (illustrative)
            </div>
            <div className="radar-wrap">
              <svg
                className="radar-svg"
                width="180"
                height="180"
                viewBox="0 0 180 180"
              >
                {/* Grid rings */}
                <polygon
                  points="90,20 148,55 148,125 90,160 32,125 32,55"
                  fill="none"
                  stroke="var(--border)"
                  strokeWidth="1"
                />
                <polygon
                  points="90,40 136,65 136,115 90,140 44,115 44,65"
                  fill="none"
                  stroke="var(--border)"
                  strokeWidth="1"
                />
                <polygon
                  points="90,60 124,75 124,105 90,120 56,105 56,75"
                  fill="none"
                  stroke="var(--border)"
                  strokeWidth="1"
                />
                <polygon
                  points="90,78 112,86 112,94 90,102 68,94 68,86"
                  fill="none"
                  stroke="var(--border)"
                  strokeWidth="1"
                />
                {/* Axes */}
                <line
                  x1="90"
                  y1="20"
                  x2="90"
                  y2="160"
                  stroke="var(--border)"
                  strokeWidth="1"
                />
                <line
                  x1="32"
                  y1="55"
                  x2="148"
                  y2="125"
                  stroke="var(--border)"
                  strokeWidth="1"
                />
                <line
                  x1="148"
                  y1="55"
                  x2="32"
                  y2="125"
                  stroke="var(--border)"
                  strokeWidth="1"
                />
                {/* Lekki (green) */}
                <polygon
                  points="90,34 137,69 130,108 90,127 50,108 43,63"
                  fill="rgba(26,107,60,0.15)"
                  stroke="var(--accent)"
                  strokeWidth="2"
                />
                {/* Mushin (orange) */}
                <polygon
                  points="90,68 120,72 118,112 90,122 64,96 60,78"
                  fill="rgba(201,78,26,0.12)"
                  stroke="var(--warn)"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                />
                {/* Labels */}
                <text
                  x="90"
                  y="14"
                  textAnchor="middle"
                  fontFamily="var(--mono)"
                  fontSize="8"
                  fill="var(--ink3)"
                >
                  Power
                </text>
                <text
                  x="156"
                  y="52"
                  textAnchor="start"
                  fontFamily="var(--mono)"
                  fontSize="8"
                  fill="var(--ink3)"
                >
                  Security
                </text>
                <text
                  x="156"
                  y="130"
                  textAnchor="start"
                  fontFamily="var(--mono)"
                  fontSize="8"
                  fill="var(--ink3)"
                >
                  Market
                </text>
                <text
                  x="90"
                  y="173"
                  textAnchor="middle"
                  fontFamily="var(--mono)"
                  fontSize="8"
                  fill="var(--ink3)"
                >
                  Transport
                </text>
                <text
                  x="24"
                  y="130"
                  textAnchor="end"
                  fontFamily="var(--mono)"
                  fontSize="8"
                  fill="var(--ink3)"
                >
                  Roads
                </text>
                <text
                  x="24"
                  y="52"
                  textAnchor="end"
                  fontFamily="var(--mono)"
                  fontSize="8"
                  fill="var(--ink3)"
                >
                  Flood
                </text>
              </svg>
              <div className="radar-legend">
                <div className="radar-leg-item">
                  <div
                    className="radar-leg-dot"
                    style={{ background: "var(--accent)" }}
                  ></div>
                  Lekki Phase 1
                </div>
                <div className="radar-leg-item">
                  <div
                    className="radar-leg-dot"
                    style={{ background: "var(--warn)" }}
                  ></div>
                  Mushin
                </div>
                <div
                  style={{
                    height: "1px",
                    background: "var(--border)",
                    margin: "4px 0",
                  }}
                ></div>
                <div
                  style={{
                    fontFamily: "var(--mono)",
                    fontSize: "9px",
                    color: "var(--ink3)",
                    lineHeight: "1.6",
                  }}
                >
                  Outer ring = 5.0
                  <br />
                  Inner ring = 1.0
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

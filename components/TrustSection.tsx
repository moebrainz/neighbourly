"use client";

export default function TrustSection() {
  const trustMetrics = [
    {
      metric: "100",
      suffix: "%",
      name: "Resident-reported",
      desc: "Scores come from people who live in each area, not estate agents. Areas with only a few reviews are clearly marked so you know how much to trust them.",
    },
    {
      metric: "2",
      suffix: "×",
      name: "Two sources",
      desc: "Resident ratings are checked against map data: real drive times to the nearest hospital, police and fire station, and amenities from OpenStreetMap.",
    },
    {
      metric: "0",
      suffix: "₦",
      name: "Free Forever",
      desc: "NeighbourlyNG is free for everyone and open source. No paywalls, no sign-up and no estate agent partnerships.",
    },
  ];

  return (
    <section className="trust-section landing-section" id="about">
      <div className="container">
        <p className="section-label reveal">Why it works</p>
        <h2 className="section-title reveal reveal-delay-1">
          Built for trust.
          <br />
          <em>Free for everyone.</em>
        </h2>
        <div className="trust-grid">
          {trustMetrics.map((item, index) => (
            <div
              key={index}
              className={`trust-card reveal ${index === 1 ? "reveal-delay-1" : index === 2 ? "reveal-delay-2" : ""}`}
            >
              <div className="trust-metric">
                {item.metric}
                <span>{item.suffix}</span>
              </div>
              <div className="trust-name">{item.name}</div>
              <div className="trust-desc">{item.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

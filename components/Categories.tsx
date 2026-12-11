"use client";

interface Category {
  icon: string;
  name: string;
  desc: string;
  scores: number[];
  scoreColor?: string;
}

export default function Categories() {
  const categories: Category[] = [
    {
      icon: "⚡",
      name: "Power Supply",
      desc: "Grid (NEPA/PHCN) power hours on a typical day, rated by residents.",
      scores: [1, 1, 1, 1, 0],
    },
    {
      icon: "🛡️",
      name: "Security",
      desc: "How safe residents feel day and night: incidents, patrols, estate security.",
      scores: [1, 1, 1, 1, 1],
    },
    {
      icon: "🌊",
      name: "Flood Risk",
      desc: "How badly the area floods in the rainy season, from residents who live there.",
      scores: [1, 1, 0, 0, 0],
      scoreColor: "var(--warn)",
    },
    {
      icon: "🛣️",
      name: "Road Conditions",
      desc: "Potholes, road surface and how easy it is to get in and out.",
      scores: [1, 1, 1, 0, 0],
    },
    {
      icon: "🛒",
      name: "Market Access",
      desc: "Markets, supermarkets and food vendors close to home.",
      scores: [1, 1, 1, 1, 0],
    },
    {
      icon: "🚌",
      name: "Transport",
      desc: "Danfo, BRT, okada and ride-hailing access, plus typical fares.",
      scores: [1, 1, 1, 1, 0],
    },
    {
      icon: "📶",
      name: "Mobile Network",
      desc: "MTN, Airtel, Glo and 9mobile rated separately, so you know which SIM works.",
      scores: [1, 1, 1, 0, 0],
    },
    {
      icon: "🚑",
      name: "Emergency Access",
      desc: "Drive time to the nearest hospital, police and fire station, with traffic.",
      scores: [1, 1, 1, 1, 0],
    },
    {
      icon: "🏪",
      name: "Amenities",
      desc: "Pharmacies, clinics, schools, banks and filling stations within 1.5 km.",
      scores: [1, 1, 1, 0, 0],
      scoreColor: "#D97706",
    },
  ];


  return (
    <section className="categories-section landing-section" id="categories">
      <div className="container">
        <p className="section-label reveal">What we measure</p>
        <h2 className="section-title reveal reveal-delay-1">
          9 categories. <em>Everything</em>
          <br />
          that actually matters.
        </h2>
        <div className="categories-grid reveal reveal-delay-2">
          {categories.map((cat, index) => (
            <div key={index} className="cat-card">
              <span className="cat-icon">{cat.icon}</span>
              <div className="cat-name">{cat.name}</div>
              <div className="cat-desc">{cat.desc}</div>
              <div className="cat-score-preview">
                {cat.scores.map((score, i) => (
                  <span
                    key={i}
                    className={`star ${score ? "on" : ""}`}
                    style={
                      score && cat.scoreColor ? { color: cat.scoreColor } : {}
                    }
                  >
                    ★
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

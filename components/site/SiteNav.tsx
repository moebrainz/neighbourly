import "./site.css";
import Link from "next/link";
import type { ReactNode } from "react";
import CitySwitch from "@/components/site/CitySwitch";
import type { City } from "@/lib/cities";
import Icon from "@/components/explore/Icon";

const LINKS = [
  { id: "explore", href: "/neighbourhood", label: "Explore" },
  { id: "compare", href: "/neighbourhood#compare", label: "Compare" },
  { id: "how", href: "/#how", label: "How it works" },
  { id: "about", href: "/about", label: "About" },
] as const;

type NavId = (typeof LINKS)[number]["id"] | "home" | "privacy";

/**
 * The CheckArea header used on every page. `children` go between the links
 * and the buttons. `city` is the one being looked at. `active` marks the current page's link.
 */
export default function SiteNav({ children, active, city }: { children?: ReactNode; active?: NavId; city?: City }) {
  // Pages reached without choosing a city (an area page from a search engine)
  // pass theirs on.
  const inCity = (href: string) =>
    city && active !== "explore" ? href.replace("/neighbourhood", `/neighbourhood?city=${city.id}`) : href;
  const links = LINKS.map((l) => (
    <Link
      key={l.id}
      href={inCity(l.href)}
      className={l.id === active ? "is-active" : undefined}
      aria-current={l.id === active ? "page" : undefined}
    >
      {l.label}
    </Link>
  ));
  return (
    <nav className="hp-nav" aria-label="Main">
      <Link href="/" className="hp-brand" aria-current={active === "home" ? "page" : undefined}>
        <i>C</i>CheckArea
      </Link>
      <CitySwitch active={city?.id ?? null} path={active === "explore" ? "/neighbourhood" : "/"} />
      <div className="hp-links">{links}</div>
      {children && <div className="hp-nav-extra">{children}</div>}
      <Link href="/form" className="hp-btn hp-btn-ghost hp-nav-review">Share a review</Link>
      <Link href={inCity("/neighbourhood")} className="hp-btn hp-nav-main">{city ? `Explore ${city.name}` : "Explore areas"}</Link>
      {/* Small screens: the links and the review button move into a menu. */}
      <details className="hp-menu">
        <summary aria-label="Menu">
          <Icon name="menu" size={22} />
        </summary>
        <div className="hp-menu-panel">
          {links}
          <Link href="/form">Share a review</Link>
        </div>
      </details>
    </nav>
  );
}

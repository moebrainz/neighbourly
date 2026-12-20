import "./site.css";
import Link from "next/link";
import type { ReactNode } from "react";

/** The CheckArea header used on every page. `children` go between the links and the buttons. */
export default function SiteNav({ children }: { children?: ReactNode }) {
  return (
    <nav className="hp-nav">
      <Link href="/" className="hp-brand">
        <i>C</i>CheckArea
      </Link>
      <div className="hp-links">
        <Link href="/neighbourhood">Explore map</Link>
        <Link href="/#who">Best for</Link>
        <Link href="/#measure">What we measure</Link>
        <Link href="/#why">How scores work</Link>
      </div>
      {children && <div className="hp-nav-extra">{children}</div>}
      <Link href="/form" className="hp-btn hp-btn-ghost hp-nav-review">Add a review</Link>
      <Link href="/neighbourhood" className="hp-btn">Find an area</Link>
    </nav>
  );
}

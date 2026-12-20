import "./site.css";
import Link from "next/link";
import { PROFILES } from "@/lib/profiles";

/** The CheckArea footer used on every page. */
export default function SiteFooter() {
  return (
    <footer className="hp-footer">
      <Link href="/" className="hp-brand">
        <i>C</i>CheckArea
      </Link>
      <p>Lagos neighbourhood data for renters, buyers and businesses.</p>
      <div className="hp-footer-cols">
        <div>
          <b>Explore</b>
          <Link href="/neighbourhood">All areas</Link>
          {PROFILES.map((p) => (
            <Link key={p.id} href={`/neighbourhood?for=${p.id}`}>Best for {p.label.toLowerCase()}</Link>
          ))}
        </div>
        <div>
          <b>CheckArea</b>
          <Link href="/form">Add a review</Link>
          <Link href="/#why">How scores work</Link>
        </div>
      </div>
      <small>© {new Date().getFullYear()} CheckArea · Map data © Mapbox © OpenStreetMap</small>
    </footer>
  );
}

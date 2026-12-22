import "./site.css";
import Link from "next/link";
import { PROFILES } from "@/lib/profiles";

const COLUMNS: { title: string; links: [string, string][] }[] = [
  {
    title: "Product",
    links: [
      ["/neighbourhood", "Explore neighbourhoods"],
      ["/neighbourhood#compare", "Compare areas"],
      ["/#how", "How it works"],
    ],
  },
  {
    title: "Best for",
    links: PROFILES.map((p) => [`/neighbourhood?for=${p.id}`, p.label]),
  },
  {
    title: "Community",
    links: [
      ["/form", "Share a review"],
      ["/#coverage", "Explore coverage"],
    ],
  },
  {
    title: "Information",
    links: [
      ["/about", "About CheckArea"],
      ["/about#scores", "How scores work"],
      ["/privacy", "Privacy policy"],
    ],
  },
];

/** The CheckArea footer used on every page. */
export default function SiteFooter() {
  return (
    <footer className="hp-footer">
      <div className="hp-footer-brand">
        <Link href="/" className="hp-brand">
          <i>C</i>CheckArea
        </Link>
        <p>Neighbourhood data for Lagos and Abuja, for renters, buyers and businesses.</p>
      </div>
      <nav className="hp-footer-cols" aria-label="Footer">
        {COLUMNS.map((c) => (
          <div key={c.title}>
            <b>{c.title}</b>
            {c.links.map(([href, label]) => (
              <Link key={href} href={href}>
                {label}
              </Link>
            ))}
          </div>
        ))}
      </nav>
      <small>© {new Date().getFullYear()} CheckArea · Mitaservices</small>
    </footer>
  );
}

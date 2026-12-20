import "./info.css";
import type { ReactNode } from "react";
import SiteFooter from "@/components/site/SiteFooter";
import SiteNav from "@/components/site/SiteNav";

/** Layout for plain text pages (About, Privacy): title band, contents list and body. */
export default function InfoPage({
  active,
  eyebrow,
  title,
  intro,
  updated,
  sections,
  children,
}: {
  active: "about" | "privacy";
  eyebrow: string;
  title: ReactNode;
  intro: ReactNode;
  updated?: string;
  sections: { id: string; title: string }[];
  children: ReactNode;
}) {
  return (
    <div className="info">
      <SiteNav active={active} />
      <header className="info-top">
        <div className="info-wrap">
          <p className="info-eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="info-intro">{intro}</p>
          {updated && <p className="info-updated">Last updated {updated}</p>}
        </div>
      </header>
      <div className="info-wrap info-body">
        <nav className="info-toc" aria-label="On this page">
          <b>On this page</b>
          <ol>
            {sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`}>{s.title}</a>
              </li>
            ))}
          </ol>
        </nav>
        <main className="info-main">{children}</main>
      </div>
      <SiteFooter />
    </div>
  );
}

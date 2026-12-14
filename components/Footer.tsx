"use client";

import Link from "next/link";

export default function Footer() {
  return (
    <footer className="landing-footer">
      <div className="footer-inner">
        <Link href="/" className="footer-logo">
          <span className="footer-logo-dot"></span>
          NeighbourlyNG
        </Link>
        <div className="footer-links">
          <Link href="/neighbourhood">Map</Link>
          <Link href="/form">Submit Review</Link>
          <a
            href="https://github.com/moebrainz/neighbourly"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
          <Link href="/#about">About</Link>
        </div>
        <span className="footer-copy">
          © {new Date().getFullYear()} NeighbourlyNG. Open Source.
        </span>
      </div>
    </footer>
  );
}

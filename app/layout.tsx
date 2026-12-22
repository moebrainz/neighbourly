import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SITE_URL } from "@/lib/site";

// CheckArea's fonts: Jost for headings (close to Futura), Source Sans 3 for
// text. Self-hosted (latin, variable weight) rather than fetched from Google
// Fonts at build time, which broke the Vercel build when Google returned font
// URLs next/font couldn't parse.
const jost = localFont({
  src: "./fonts/jost-latin-variable.woff2",
  weight: "100 900",
  variable: "--hp-head",
  display: "swap",
});
const sourceSans = localFont({
  src: "./fonts/source-sans-3-latin-variable.woff2",
  weight: "200 900",
  variable: "--hp-body",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "CheckArea - Rate Your Neighbourhood",
  description:
    "Compare Lagos and Abuja neighbourhoods on safety, power, flooding, emergency access, amenities and mobile network before you move, buy or open a business.",
  openGraph: {
    siteName: "CheckArea",
    type: "website",
    locale: "en_NG",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // The font variables go on <html> so that :root styles can use them.
    <html lang="en" className={`${jost.variable} ${sourceSans.variable}`}>
      <body>{children}</body>
    </html>
  );
}

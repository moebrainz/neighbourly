import type { Metadata } from "next";
import { Jost, Source_Sans_3 } from "next/font/google";
import "./globals.css";
import { SITE_URL } from "@/lib/site";

// CheckArea's fonts: Jost for headings (close to Futura), Source Sans 3 for text.
const jost = Jost({ subsets: ["latin"], weight: ["500", "700", "800", "900"], variable: "--hp-head" });
const sourceSans = Source_Sans_3({ subsets: ["latin"], weight: ["400", "600", "700"], variable: "--hp-body" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "CheckArea - Rate Your Neighbourhood",
  description:
    "Compare Lagos neighbourhoods on safety, power, flooding, emergency access, amenities and mobile network before you move, buy or open a business.",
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

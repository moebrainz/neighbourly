import type { Metadata } from "next";
import Link from "next/link";
import InfoPage from "@/components/site/InfoPage";
import { weightsText } from "@/components/explore/IntentPicker";
import { MIN_RELIABLE_REVIEWS, SCORE_KEYS } from "@/lib/neighbourhoodTypes";
import { AMENITY_RADIUS_KM } from "@/lib/placeCategories";
import { PROFILES } from "@/lib/profiles";

export const metadata: Metadata = {
  title: "About CheckArea - Lagos and Abuja neighbourhood data",
  description:
    "What CheckArea is, where its neighbourhood data comes from, and exactly how its scores are worked out.",
  alternates: { canonical: "/about" },
};

const SECTIONS = [
  { id: "what", title: "What CheckArea is" },
  { id: "who", title: "Who it's for" },
  { id: "data", title: "Where the data comes from" },
  { id: "scores", title: "How scores work" },
  { id: "limits", title: "What CheckArea can't tell you" },
  { id: "behind", title: "Who's behind it" },
  { id: "help", title: "How you can help" },
];

export default function AboutPage() {
  return (
    <InfoPage
      active="about"
      eyebrow="About CheckArea"
      title={<>Check the area <span>before you move.</span></>}
      intro="CheckArea brings together what residents say about their neighbourhood with open map data, so you can see what everyday life in a Lagos or Abuja area is like before you rent, buy or open a business there."
      sections={SECTIONS}
    >
      <section id="what" aria-labelledby="what-h">
        <h2 id="what-h">What CheckArea is</h2>
        <p>
          Moving to a new part of Lagos or Abuja usually means relying on an agent, a friend of a friend, or
          one visit on a dry afternoon. The things that matter most, like how many hours of light you
          get, whether the street floods in July, or how long it takes to reach a hospital, are hard
          to find out until you&apos;ve already signed.
        </p>
        <p>
          CheckArea collects those answers in one place. People who live in an area rate it, and we
          add facts from map data, such as drive times to emergency services and how many markets,
          pharmacies and schools are nearby. It&apos;s free to use, and you don&apos;t need an account.
        </p>
        <p>We&apos;re starting with Lagos and Abuja, and adding areas as residents review them.</p>
      </section>

      <section id="who" aria-labelledby="who-h">
        <h2 id="who-h">Who it&apos;s for</h2>
        <ul>
          <li>
            <b>Relocating or renting:</b> everyday safety, power, getting around and staying connected.
          </li>
          <li>
            <b>Buying a home:</b> the long-term picture, such as flood risk, security, roads and how fast
            help can reach you.
          </li>
          <li>
            <b>Choosing a business location:</b> transport, mobile network, power and nearby amenities.
          </li>
        </ul>
        <p>
          On the <Link href="/neighbourhood">explore page</Link> you can pick one of these, and the
          areas are re-ranked by what matters most for it.
        </p>
      </section>

      <section id="data" aria-labelledby="data-h">
        <h2 id="data-h">Where the data comes from</h2>
        <h3>Resident reviews</h3>
        <p>
          Anyone who lives in, or has lived in, an area can <Link href="/form">share a review</Link>.
          They rate {SCORE_KEYS.length} things from 1 to 5 stars: power, security, flooding, roads,
          transport, markets and mobile network. They can also rate emergency access and each mobile
          network, say which electricity band (A to D) they&apos;re on, and leave a comment.
        </p>
        <h3>OpenStreetMap</h3>
        <p>
          Hospitals, police and fire stations, markets, supermarkets, pharmacies, clinics, schools,
          banks and filling stations come from{" "}
          <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, a map built by volunteers.
          It&apos;s only as complete as what people have mapped, so a place missing from the map can
          make an area look further from services than it is.
        </p>
        <h3>Mapbox</h3>
        <p>
          Drive times to the nearest hospital, police station and fire station are worked out on the
          real road network with Mapbox, not as a straight line. They reflect traffic at the moment they
          were worked out, so a rush-hour trip can take longer. Where Mapbox couldn&apos;t give a time,
          we estimate it from the distance and say so.
        </p>
      </section>

      <section id="scores" aria-labelledby="scores-h">
        <h2 id="scores-h">How scores work</h2>
        <dl>
          <dt>Ratings</dt>
          <dd>
            Each category is the average of residents&apos; 1 to 5 star ratings. 5 is always best. For
            flooding, 5 means the area rarely floods, so we call it &ldquo;Flood safety&rdquo;.
          </dd>
          <dt>Overall</dt>
          <dd>
            The plain average of the {SCORE_KEYS.length} resident categories. They all count the same.
          </dd>
          <dt>Emergency access</dt>
          <dd>
            From drive times to the nearest hospital (50%), police station (30%) and fire station (20%).
            5 minutes or less scores 5, and 25 minutes or more scores 1. It isn&apos;t part of Overall.
          </dd>
          <dt>Amenities</dt>
          <dd>
            Counts markets, shops, pharmacies, clinics, schools, banks and filling stations within{" "}
            {AMENITY_RADIUS_KM} km of the area. It isn&apos;t part of Overall either.
          </dd>
          <dt>Best for</dt>
          <dd>
            {PROFILES.map((p) => (
              <span key={p.id} style={{ display: "block" }}>
                <b>{p.label}:</b> {weightsText(p)}.
              </span>
            ))}
          </dd>
          <dt>Early signal</dt>
          <dd>
            Areas with fewer than {MIN_RELIABLE_REVIEWS} reviews are marked &ldquo;Early signal&rdquo;,
            because one person&apos;s view can move their scores a lot. From {MIN_RELIABLE_REVIEWS}{" "}
            reviews they are &ldquo;Established&rdquo;.
          </dd>
          <dt>Missing data</dt>
          <dd>
            An area nobody has reviewed shows &ldquo;Not reviewed yet&rdquo; and is never ranked. When
            one category has no data, it&apos;s left out and the others count for more, rather than
            guessing a number.
          </dd>
        </dl>
      </section>

      <section id="limits" aria-labelledby="limits-h">
        <h2 id="limits-h">What CheckArea can&apos;t tell you</h2>
        <ul>
          <li>
            Reviews are people&apos;s own experience. We don&apos;t check them, and one street can be very
            different from the next.
          </li>
          <li>Map data can be out of date or missing places.</li>
          <li>
            CheckArea isn&apos;t a property survey, a legal check or financial advice. Before you sign,
            visit the area at different times, ask neighbours, and use a qualified surveyor or lawyer
            for property deals.
          </li>
        </ul>
      </section>

      <section id="behind" aria-labelledby="behind-h">
        <h2 id="behind-h">Who&apos;s behind it</h2>
        <p>
          CheckArea is built and run by Mitaservices. An area&apos;s score and its place in a list come
          only from residents&apos; reviews and map data.
        </p>
      </section>

      <section id="help" aria-labelledby="help-h">
        <h2 id="help-h">How you can help</h2>
        <p>
          Every review makes the picture of your city a little clearer. If you know an area well, share what
          it&apos;s really like. It takes a few minutes, and you can stay anonymous.
        </p>
        <div className="info-cta">
          <Link href="/form" className="hp-btn">Share a review</Link>
          <Link href="/neighbourhood" className="hp-btn hp-btn-ghost">Explore neighbourhoods</Link>
        </div>
      </section>
    </InfoPage>
  );
}

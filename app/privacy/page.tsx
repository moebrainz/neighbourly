import type { Metadata } from "next";
import Link from "next/link";
import InfoPage from "@/components/site/InfoPage";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy - CheckArea",
  description: "What CheckArea collects when you use the site or share a review, what is shown publicly, and who else handles it.",
  alternates: { canonical: "/privacy" },
};

const UPDATED = "30 December 2026";

const SECTIONS = [
  { id: "short", title: "The short version" },
  { id: "reviews", title: "When you share a review" },
  { id: "public", title: "What other people can see" },
  { id: "browser", title: "What's kept in your browser" },
  { id: "others", title: "Services that handle data for us" },
  { id: "keep", title: "How long we keep it" },
  { id: "choices", title: "Your choices" },
  { id: "contact", title: "Contact" },
  { id: "changes", title: "Changes to this policy" },
];

export default function PrivacyPage() {
  return (
    <InfoPage
      active="privacy"
      eyebrow="Privacy policy"
      title={<>Your data, <span>plainly.</span></>}
      intro="CheckArea is run by Mitaservices. This page explains what we collect, what other visitors can see, and which other companies handle data so the site can work."
      updated={UPDATED}
      sections={SECTIONS}
    >
      <section id="short" aria-labelledby="short-h">
        <h2 id="short-h">The short version</h2>
        <ul>
          <li>You can browse CheckArea without an account. We don&apos;t ask for your name, email or phone number.</li>
          <li>When you share a review, we store your ratings and answers about the area, not who you are.</li>
          <li>Your comment is shown publicly on the area&apos;s page. Your street name is only shown if you turn off &ldquo;Submit anonymously&rdquo;.</li>
          <li>If you let the home page use your location, it stays in your browser and is only used to find your nearest area.</li>
          <li>If you choose to share your location when you send a review, we save it to within about 100 metres to check the review. It&apos;s never shown on the site.</li>
          <li>We don&apos;t run ads, sell data or use analytics or tracking cookies.</li>
        </ul>
      </section>

      <section id="reviews" aria-labelledby="reviews-h">
        <h2 id="reviews-h">When you share a review</h2>
        <p>The review form saves:</p>
        <ul>
          <li>The area and LGA, and the street name if you give one.</li>
          <li>The map point of the place you pick from the location search, if you pick one.</li>
          <li>How long you&apos;ve lived there.</li>
          <li>Your star ratings: power, security, flooding, roads, transport, markets, emergency access and each mobile network.</li>
          <li>Your electricity band (A to D), if you choose one, and your usual transport cost range.</li>
          <li>Your comment, if you write one, and whether you chose to submit anonymously.</li>
          <li>The date and time you sent it.</li>
          <li>
            Your device&apos;s location, only if you press &ldquo;Share my location&rdquo; and allow it in your browser. We
            round it to about 100 metres before it leaves your device, and save it with how accurate your device said it
            was, how far it is from the area, and whether it matches. This applies to anonymous reviews too. If you
            don&apos;t share it, we save only that you didn&apos;t.
          </li>
        </ul>
        <p>
          We use this only to work out each area&apos;s scores, show residents&apos; comments and check that reviews
          come from people who know the area. Please
          don&apos;t put your name, phone number or anything else that identifies you or other people in a comment.
        </p>
      </section>

      <section id="public" aria-labelledby="public-h">
        <h2 id="public-h">What other people can see</h2>
        <ul>
          <li>Your ratings are combined with other residents&apos; into the area&apos;s average scores. Single ratings aren&apos;t shown on their own.</li>
          <li>
            Your comment is shown on the area&apos;s page with how long you&apos;ve lived there, your transport cost
            range and the date. Your street name is added only if you turned off &ldquo;Submit anonymously&rdquo;.
          </li>
          <li>The exact map point you picked isn&apos;t shown. It&apos;s averaged with others to place the area on the map.</li>
          <li>Your device&apos;s location, if you shared it, is never shown and isn&apos;t used to place the area on the map.</li>
        </ul>
        <p className="info-note">
          When an area has only one or two reviews, its scores are close to what those reviewers said. Keep that in
          mind if you&apos;d rather your answers weren&apos;t easy to tell apart.
        </p>
      </section>

      <section id="browser" aria-labelledby="browser-h">
        <h2 id="browser-h">What&apos;s kept in your browser</h2>
        <p>
          While you fill in the review form, your answers are saved in your browser&apos;s local storage, so you
          don&apos;t lose them if you close the page. They&apos;re deleted when you send the review. They never leave
          your device until you press send.
        </p>
        <p>
          CheckArea sets one cookie of its own. It remembers which city you chose, Lagos or Abuja, for a year, so
          we don&apos;t have to ask each time. It says nothing else about you.
        </p>
        <h3>Your location on the home page</h3>
        <p>
          On the home page you can press &ldquo;Show the area nearest me&rdquo;. Your browser then asks whether to share
          your location. If you allow it, the page uses it in your browser only, to pick the nearest listed area. It
          isn&apos;t sent to CheckArea or stored. If you&apos;ve already allowed location for this site, the home page
          does this by itself when it opens. You can turn location off in your browser&apos;s site settings at any time.
        </p>
      </section>

      <section id="others" aria-labelledby="others-h">
        <h2 id="others-h">Services that handle data for us</h2>
        <dl>
          <dt>Vercel</dt>
          <dd>
            Hosts the website. Like any web host, its servers see your IP address and the pages you request, and keep
            short-lived logs to run and protect the service.
          </dd>
          <dt>MongoDB</dt>
          <dd>Stores reviews in a cloud database.</dd>
          <dt>Mapbox</dt>
          <dd>
            Draws the maps and runs the place search on the review form. What you type in that search is sent to
            Mapbox to find matching places. The map can also send Mapbox basic usage information, such as when it
            loads, and may keep a small record of that in your browser. See{" "}
            <a href="https://www.mapbox.com/legal/privacy">Mapbox&apos;s privacy policy</a>.
          </dd>
          <dt>OpenStreetMap</dt>
          <dd>
            We download place data such as hospitals and markets from OpenStreetMap ahead of time. Your browser
            doesn&apos;t contact OpenStreetMap when you use CheckArea.
          </dd>
        </dl>
        <p>Fonts are served from CheckArea itself, not from Google Fonts.</p>
      </section>

      <section id="keep" aria-labelledby="keep-h">
        <h2 id="keep-h">How long we keep it</h2>
        <p>
          Reviews are kept for as long as CheckArea runs, because the area scores are built from them. We may remove
          a review that is abusive, clearly false, or names private individuals.
        </p>
      </section>

      <section id="choices" aria-labelledby="choices-h">
        <h2 id="choices-h">Your choices</h2>
        <ul>
          <li>You can use every part of CheckArea without sharing a review.</li>
          <li>All fields except the area and ratings are optional, including your location. Leave out anything you&apos;d rather not share.</li>
          <li>You can clear the saved draft of your review at any time by clearing your browser&apos;s site data.</li>
          <li>
            Because reviews don&apos;t carry your name, we can&apos;t look one up by person. To ask for a review to be
            removed, tell us the area, the street if you gave one, and roughly when you sent it.
          </li>
        </ul>
      </section>

      <section id="contact" aria-labelledby="contact-h">
        <h2 id="contact-h">Contact</h2>
        <p>
          For questions about your data or this policy, or to ask for a review to be removed, email Mitaservices at{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </section>

      <section id="changes" aria-labelledby="changes-h">
        <h2 id="changes-h">Changes to this policy</h2>
        <p>
          If what we collect or who handles it changes, we&apos;ll update this page and the date at the top. See also{" "}
          <Link href="/about">About CheckArea</Link>.
        </p>
      </section>
    </InfoPage>
  );
}

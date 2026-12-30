"use client";

import { useEffect, useRef, useState } from "react";
import { cleanDevice, type DeviceLocation, type LocationCheck } from "@/lib/locationCheck";

type Problem = "denied" | "failed" | "unsupported";

const PROBLEMS: Record<Problem, string> = {
  denied: "Location is blocked for this site. You can turn it on in your browser's settings and try again, or send your review without it.",
  failed: "We couldn't get your location just now. Try again, or send your review without it.",
  unsupported: "Your browser can't share your location. You can still send your review.",
};

/** The first reading is often rough, so keep listening for a better one. */
const GOOD_ENOUGH_M = 50;
const MAX_WAIT_MS = 15000;

function resultText(check: LocationCheck, area: string): string {
  if (check.status === "at_area") return `Confirmed: you're in or near ${area}.`;
  if (check.status === "elsewhere")
    return `You seem to be about ${check.distanceKm} km from ${area}. You can still send your review. We'll save that it was sent from elsewhere.`;
  return `We got your location, but couldn't tell whether it's in ${area}. You can still send your review.`;
}

export default function LocationCheckField({
  area,
  check,
  onChange,
}: {
  area: string;
  check: LocationCheck;
  onChange: (device: DeviceLocation | null) => void;
}) {
  const [asking, setAsking] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  const ask = () => {
    setProblem(null);
    if (!("geolocation" in navigator)) return setProblem("unsupported");
    setAsking(true);
    let best: GeolocationCoordinates | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const end = () => {
      navigator.geolocation.clearWatch(watch);
      clearTimeout(timer);
      stop.current = null;
    };
    const finish = (why: Problem = "failed") => {
      end();
      setAsking(false);
      const device = best && cleanDevice({ lng: best.longitude, lat: best.latitude, accuracyM: best.accuracy });
      if (device) onChange(device);
      else setProblem(why);
    };

    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        if (!best || coords.accuracy < best.accuracy) best = coords;
        if (best.accuracy <= GOOD_ENOUGH_M) return finish();
        // Counted from the first reading, so time spent on the browser's
        // question doesn't use it up.
        timer ??= setTimeout(() => finish(), MAX_WAIT_MS);
      },
      (err) => finish(err.code === err.PERMISSION_DENIED ? "denied" : "failed"),
      { enableHighAccuracy: true, maximumAge: 0, timeout: MAX_WAIT_MS },
    );
    stop.current = end;
  };

  const shared = check.status !== "not_shared";
  return (
    <div className={`loc-check ${check.status === "at_area" ? "ok" : ""}`}>
      <h3>
        Are you in {area} now? <span className="opt">optional</span>
      </h3>
      <p>
        Share your location to show that this review comes from someone who is really there. We save it to within about
        100 metres, even if you&apos;re anonymous. It&apos;s never shown on the site.{" "}
        <a href="/privacy#reviews" target="_blank" rel="noopener">Privacy policy</a>
      </p>
      <div role="status">
        {shared && <p className="loc-result">{resultText(check, area)}</p>}
        {problem && <p className="loc-problem">{PROBLEMS[problem]}</p>}
      </div>
      {shared ? (
        <button type="button" className="btn-ghost" onClick={() => onChange(null)}>
          Remove my location
        </button>
      ) : (
        <button type="button" className="btn-ghost" onClick={ask} disabled={asking}>
          {asking ? "Finding you…" : "Share my location"}
        </button>
      )}
    </div>
  );
}

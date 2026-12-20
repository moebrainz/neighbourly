import Icon, { type IconName } from "./Icon";
import { CATEGORIES } from "@/lib/explore";
import { PROFILES, type Profile, type ProfileId } from "@/lib/profiles";

export const INTENTS: {
  id: ProfileId | null;
  label: string;
  short: string;
  icon: IconName;
  desc: string;
}[] = [
  { id: null, label: "Just exploring", short: "Explore", icon: "compass", desc: "Discover neighbourhoods across Lagos." },
  { id: "relocating", label: "Relocating", short: "Relocate", icon: "package", desc: "Find suitable areas to live." },
  { id: "buying", label: "Buying a home", short: "Buy a home", icon: "house", desc: "Evaluate neighbourhoods before purchasing property." },
  { id: "business", label: "Business location", short: "Business", icon: "store", desc: "Discover suitable locations for commercial activities." },
];

const label = (key: string) => CATEGORIES.find((c) => c.key === key)?.label.toLowerCase() ?? key;

/** "flood safety 25%, security 20%, …", straight from the weights in lib/profiles. */
export function weightsText(p: Profile): string {
  return Object.entries(p.weights)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
    .map(([k, w]) => `${label(k)} ${Math.round((w ?? 0) * 100)}%`)
    .join(", ");
}

/** What the visitor is here for. Changing it re-ranks every list, pin and stat. */
export default function IntentPicker({
  profile,
  onChange,
}: {
  profile: Profile | null;
  onChange: (p: Profile | null) => void;
}) {
  return (
    <div className="ex-intent">
      <div className="ex-intents" role="radiogroup" aria-label="What brings you here?">
        {INTENTS.map((it) => {
          const on = (profile?.id ?? null) === it.id;
          return (
            <button
              key={it.label}
              type="button"
              role="radio"
              aria-checked={on}
              className={`ex-intent-b ${on ? "on" : ""}`}
              onClick={() => onChange(PROFILES.find((p) => p.id === it.id) ?? null)}
            >
              <span className="ex-intent-ic">
                <Icon name={it.icon} size={18} />
              </span>
              <span className="ex-intent-t">
                <b>
                  <span className="ex-long">{it.label}</span>
                  <span className="ex-short">{it.short}</span>
                </b>
                <small>{it.desc}</small>
              </span>
            </button>
          );
        })}
      </div>
      <p className="ex-why" aria-live="polite">
        <Icon name="sparkles" size={14} />
        {profile ? (
          <span>
            Ranked for <b>{profile.label.toLowerCase()}</b>: {weightsText(profile)}. Categories with no data are left out.
          </span>
        ) : (
          <span>Ranked by overall score: the plain average of the seven resident ratings.</span>
        )}
      </p>
    </div>
  );
}

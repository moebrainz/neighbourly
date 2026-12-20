import Icon from "./Icon";
import { MIN_RELIABLE_REVIEWS } from "@/lib/neighbourhoodTypes";
import { PROFILES } from "@/lib/profiles";
import { weightsText } from "./IntentPicker";

/** How the numbers are made, matching lib/neighbourhoods.ts, lib/scoring.ts and lib/profiles.ts. */
export default function Methodology({ open }: { open?: boolean }) {
  return (
    <details className="ex-method" open={open}>
      <summary>
        <Icon name="circle-help" size={16} />
        How scores work
      </summary>
      <ul>
        <li>
          Residents rate seven categories from 1 to 5 stars: power, security, flooding, roads,
          transport, markets and network. <b>5 is always best.</b> For flooding, 5 means the area
          rarely floods, so we call it <b>Flood safety</b>.
        </li>
        <li>
          <b>Overall</b> is the plain average of those seven ratings across every review. All seven
          count equally.
        </li>
        <li>
          <b>Emergency access</b> comes from road drive times to the nearest hospital (50%), police
          station (30%) and fire station (20%). 5 minutes or less scores 5, and 25 minutes or more
          scores 1. <b>Amenities</b> counts markets, shops, pharmacies, clinics, schools, banks and
          filling stations within 1.5 km. Both come from OpenStreetMap and Mapbox, not residents, and
          they are not part of Overall.
        </li>
        <li>
          Choosing what you&apos;re here for re-weights the categories.
          {PROFILES.map((p) => (
            <span key={p.id} className="ex-method-w">
              <b>{p.label}:</b> {weightsText(p)}.
            </span>
          ))}
        </li>
        <li>
          Areas with fewer than {MIN_RELIABLE_REVIEWS} reviews are marked <b>Early signal</b>, because
          one person&apos;s view can move their scores a lot. Areas with no reviews have no scores and
          are never ranked.
        </li>
      </ul>
    </details>
  );
}

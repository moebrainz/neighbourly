// Recomputes emergency access and amenity scores for every neighbourhood
// that has reviews. Run it after `pnpm import:places`.
//
//   pnpm compute:access
//
// Needs MONGODB_URI, and MAPBOX_ACCESS_TOKEN (or NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN)
// for real drive times. Without a token, drive times are estimated from distance.
import mongoose from "mongoose";
import { ensureAccess } from "@/lib/access";
import { getNeighbourhoods } from "@/lib/neighbourhoods";

async function main() {
  const list = await getNeighbourhoods();
  console.log(`Computing access for ${list.length} neighbourhoods...`);
  let done = 0;
  for (const n of list) {
    const info = await ensureAccess(n, { force: true });
    if (!info) {
      console.log(`  skipped ${n.name} (${n.lga}): no location or no places imported`);
      continue;
    }
    done++;
    const h = info.nearest.hospital;
    console.log(
      `  ${n.name} (${n.lga}): emergency ${info.emergencyScore}, amenities ${info.amenityScore}` +
        (h ? `, hospital ${h.driveMinutes} min${h.estimated ? " (est.)" : ""}` : ""),
    );
  }
  console.log(`Done: ${done} of ${list.length}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());

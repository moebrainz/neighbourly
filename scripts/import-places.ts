// Imports hospitals, police and fire stations, markets and other
// amenities in every city we cover from OpenStreetMap into the `places` collection.
//
//   pnpm import:places
//
// Needs MONGODB_URI in .env.local. Safe to re-run: places are updated by
// their OpenStreetMap id, and places removed from OpenStreetMap are deleted.
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import { CITY_LIST } from "@/lib/cities";
import { buildOverpassQuery, fetchOverpass, parseOverpass, type ParsedPlace } from "@/lib/osm";
import Place from "@/models/Place";

async function main() {
  console.log("Downloading places from OpenStreetMap (this can take a minute)...");
  const places: ParsedPlace[] = [];
  for (const city of CITY_LIST) {
    const found = parseOverpass(await fetchOverpass(buildOverpassQuery(city.bounds)));
    // Stop here, before anything is saved: a city with no results would
    // otherwise have all its stored places deleted as stale below.
    if (found.length === 0) throw new Error(`OpenStreetMap returned no places for ${city.name}.`);
    console.log(`  ${city.name}: ${found.length} places`);
    places.push(...found);
  }

  const byCategory: Record<string, number> = {};
  for (const p of places) byCategory[p.category] = (byCategory[p.category] ?? 0) + 1;
  console.log(`Got ${places.length} places:`, byCategory);

  await connectToDatabase();
  await Place.syncIndexes();

  const BATCH = 1000;
  for (let i = 0; i < places.length; i += BATCH) {
    await Place.bulkWrite(
      places.slice(i, i + BATCH).map((p) => ({
        updateOne: { filter: { osmId: p.osmId }, update: { $set: p }, upsert: true },
      })),
    );
  }
  const removed = await Place.deleteMany({
    osmId: { $nin: places.map((p) => p.osmId) },
  });
  console.log(`Saved ${places.length} places, removed ${removed.deletedCount} stale ones.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());

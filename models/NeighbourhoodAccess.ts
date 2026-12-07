import { Schema, model, models } from "mongoose";

// Cached emergency access and amenity results for a neighbourhood, so the
// dashboard doesn't call Mapbox on every page view.
const NearestSchema = new Schema(
  {
    name: String,
    distanceKm: Number,
    driveMinutes: Number,
    estimated: Boolean,
    coords: { type: [Number], default: undefined },
  },
  { _id: false },
);

const NeighbourhoodAccessSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true },
    center: { type: [Number], required: true }, // [lng, lat]
    nearest: {
      hospital: { type: NearestSchema, default: null },
      police: { type: NearestSchema, default: null },
      fire: { type: NearestSchema, default: null },
    },
    amenities: { type: Map, of: Number, default: {} },
    emergencyScore: { type: Number, required: true },
    amenityScore: { type: Number, required: true },
    computedAt: { type: Date, required: true },
  },
  { timestamps: true },
);

const NeighbourhoodAccess =
  models?.NeighbourhoodAccess ||
  model("NeighbourhoodAccess", NeighbourhoodAccessSchema);

export default NeighbourhoodAccess;

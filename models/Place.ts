import { Schema, model, models } from "mongoose";

// A point of interest imported from OpenStreetMap (hospital, market, ...).
const PlaceSchema = new Schema(
  {
    osmId: { type: String, required: true, unique: true }, // e.g. "node/123"
    category: { type: String, required: true, index: true },
    name: { type: String, default: "" },
    location: {
      type: { type: String, enum: ["Point"], required: true },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
  },
  { timestamps: true },
);

PlaceSchema.index({ location: "2dsphere" });
PlaceSchema.index({ category: 1, location: "2dsphere" });

const Place = models?.Place || model("Place", PlaceSchema);

export default Place;

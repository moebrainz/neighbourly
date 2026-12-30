import { LOCATION_STATUSES } from "@/lib/locationCheck";
import mongoose, { Schema, model, models } from "mongoose";

const ReviewSchema = new Schema(
  {
    lga: { type: String, required: true },
    estate: { type: String, required: true },
    street: { type: String, default: "" },
    tenureYears: { type: String, default: "" },

    power: { type: Number, required: true },
    // Electricity tariff band A–D, if the reviewer knew it. Added Dec 2026.
    powerBand: { type: String, enum: ["A", "B", "C", "D"] },
    flooding: { type: Number, required: true },
    roads: { type: Number, required: true },
    security: { type: Number, required: true },
    // Added in step 2; older reviews don't have it.
    emergency: { type: Number },
    marketAccess: { type: Number, required: true },
    transport: { type: Number, required: true },
    transportCostRange: { type: String, default: "" },

    mtn: { type: Number, default: 0 },
    airtel: { type: Number, default: 0 },
    glo: { type: Number, default: 0 },
    mobile9: { type: Number, default: 0 },

    overallComment: { type: String, default: "" },
    anonymous: { type: Boolean, default: true },

    // Point picked from the Mapbox search in the form, as [lng, lat].
    location: {
      type: { type: String, enum: ["Point"] },
      coordinates: { type: [Number], default: undefined },
    },

    // Where the reviewer's device was when they sent this, if they shared it.
    // Private: never send it to the browser. Reviews before 2027 don't have it.
    locationCheck: {
      status: { type: String, enum: LOCATION_STATUSES },
      distanceKm: { type: Number },
      device: {
        lng: { type: Number },
        lat: { type: Number },
        accuracyM: { type: Number },
      },
    },
  },
  { timestamps: true },
);

ReviewSchema.index({ lga: 1, estate: 1 });
ReviewSchema.index({ location: "2dsphere" }, { sparse: true });

// If the model exists, use it. Otherwise, create it.
const Review = models?.Review || model("Review", ReviewSchema);

export default Review;

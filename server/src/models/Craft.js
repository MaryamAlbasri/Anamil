import mongoose from "mongoose";
import { schemaOptions } from "./schemaOptions.js";

const craftSchema = new mongoose.Schema(
  {
    // Short id used in URLs and the front-end, e.g. "pottery", "candle-making"
    slug: {
      type: String,
      required: [true, "Slug is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[a-z0-9-]+$/, "Slug can only contain lowercase letters, numbers and dashes"],
    },
    name: { type: String, required: [true, "Craft name is required"], trim: true, maxlength: 60 },
    description: { type: String, trim: true, maxlength: 1000, default: "" },
    image: { type: String, default: "" },
    isActive: { type: Boolean, default: true }, // admin can hide a craft
  },
  schemaOptions
);

export default mongoose.model("Craft", craftSchema);
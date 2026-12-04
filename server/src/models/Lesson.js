import mongoose from "mongoose";
import { schemaOptions, DATE_REGEX } from "./schemaOptions.js";

const slotSchema = new mongoose.Schema({
  date: { type: String, required: true, match: [DATE_REGEX, "Date must be YYYY-MM-DD"] },
  time: { type: String, required: true, trim: true }, // e.g. "4:00 - 6:00 PM"
  seatsLeft: { type: Number, required: true, min: 0 },
});

// "What to buy" checklist shown on Lesson Details
const checklistItemSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, trim: true, default: "" },
  price: { type: Number, min: 0, default: 0 },
  provided: { type: Boolean, default: false }, // true = craftsperson brings it
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" }, // optional shop link
});

const lessonSchema = new mongoose.Schema(
  {
    craftsperson: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    craft: { type: mongoose.Schema.Types.ObjectId, ref: "Craft", required: true },
    title: { type: String, required: [true, "Title is required"], trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 2000, default: "" },
    level: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced"],
      default: "Beginner",
    },
    duration: { type: String, required: [true, "Duration is required"], trim: true }, // "2 hours"
    price: { type: Number, required: [true, "Price is required"], min: [1, "Price must be greater than 0"] },
    maxLearners: { type: Number, min: 1, default: 6 },
    location: { type: String, trim: true, default: "" },
    image: { type: String, default: "" },
    slots: { type: [slotSchema], default: [] },
    checklist: { type: [checklistItemSchema], default: [] },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    reviewCount: { type: Number, min: 0, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  schemaOptions
);

lessonSchema.index({ craftsperson: 1 });
lessonSchema.index({ craft: 1, isActive: 1 });

export default mongoose.model("Lesson", lessonSchema);
import mongoose from "mongoose";
import { schemaOptions, DATE_REGEX } from "./schemaOptions.js";

// Status flow (same names as the Phase 4 pages):
// Pending -> Confirmed -> Completed
// Pending -> Declined (by craftsperson)
// Pending / Confirmed -> Cancelled (by learner)
const bookingSchema = new mongoose.Schema(
  {
    learner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    lesson: { type: mongoose.Schema.Types.ObjectId, ref: "Lesson", required: true },
    craftsperson: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    slot: {
      date: { type: String, required: true, match: [DATE_REGEX, "Date must be YYYY-MM-DD"] },
      time: { type: String, required: true },
    },
    price: { type: Number, required: true, min: 0 }, // copied from the lesson at booking time
    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Declined", "Cancelled", "Completed"],
      default: "Pending",
    },
    paymentStatus: { type: String, enum: ["unpaid", "paid", "refunded"], default: "unpaid" },
    note: { type: String, trim: true, maxlength: 500, default: "" },
    declineReason: { type: String, trim: true, default: "" },
    cancelReason: { type: String, trim: true, default: "" },
  },
  schemaOptions
);

bookingSchema.index({ learner: 1, createdAt: -1 });
bookingSchema.index({ craftsperson: 1, status: 1 });

export default mongoose.model("Booking", bookingSchema);
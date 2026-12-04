import mongoose from "mongoose";
import { schemaOptions } from "./schemaOptions.js";

const reviewSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true, unique: true }, // one review per booking
    learner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    lesson: { type: mongoose.Schema.Types.ObjectId, ref: "Lesson", required: true },
    craftsperson: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    rating: {
      type: Number,
      required: [true, "Please select a star rating"],
      min: 1,
      max: 5,
      validate: { validator: Number.isInteger, message: "Rating must be a whole number" },
    },
    comment: { type: String, required: [true, "Comment is required"], trim: true, maxlength: 1000 },
  },
  schemaOptions
);

reviewSchema.index({ lesson: 1, createdAt: -1 });
reviewSchema.index({ craftsperson: 1 });

export default mongoose.model("Review", reviewSchema);
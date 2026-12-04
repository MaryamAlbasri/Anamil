import mongoose from "mongoose";
import { schemaOptions } from "./schemaOptions.js";

// A user reports a profile, lesson, product or review; admins handle it.
const reportSchema = new mongoose.Schema(
  {
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    targetType: {
      type: String,
      enum: ["Profile", "Lesson", "Product", "Review"],
      required: [true, "Report type is required"],
    },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true }, // id of the reported item
    targetUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, // owner of that item
    reason: { type: String, required: [true, "Reason is required"], trim: true, maxlength: 500 },
    status: { type: String, enum: ["open", "resolved", "dismissed"], default: "open" },
    adminNote: { type: String, trim: true, default: "" },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  schemaOptions
);

reportSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model("Report", reportSchema);
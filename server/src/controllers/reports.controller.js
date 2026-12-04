import mongoose from "mongoose";
import { User, Lesson, Product, Review, Report } from "../models/index.js";
import { createError } from "../utils/httpError.js";

// Finds who owns the reported item, so admins know whose account it concerns
async function findTargetUser(targetType, targetId) {
  switch (targetType) {
    case "Profile": {
      const user = await User.findOne({ _id: targetId, role: "craftsperson" });
      return user?._id;
    }
    case "Lesson":
      return (await Lesson.findById(targetId))?.craftsperson;
    case "Product":
      return (await Product.findById(targetId))?.craftsperson;
    case "Review":
      return (await Review.findById(targetId))?.learner;
    default:
      return null;
  }
}

// POST /api/reports  (any logged-in user)
// body: { targetType: "Profile" | "Lesson" | "Product" | "Review", targetId, reason }
export async function createReport(req, res) {
  const { targetType, targetId, reason } = req.body;

  const targetUser = await findTargetUser(targetType, targetId);
  if (!targetUser) throw createError(404, `${targetType} not found`);
  if (String(targetUser) === String(req.user.id)) {
    throw createError(400, "You cannot report your own content");
  }

  const alreadyOpen = await Report.findOne({
    reporter: req.user.id,
    targetType,
    targetId,
    status: "open",
  });
  if (alreadyOpen) throw createError(409, "You already reported this. An admin will review it soon.");

  const report = await Report.create({
    reporter: new mongoose.Types.ObjectId(req.user.id),
    targetType,
    targetId,
    targetUser,
    reason,
  });
  res.status(201).json({ success: true, data: report });
}

import { Router } from "express";
import mongoose from "mongoose";
import { Lesson, Craft } from "../models/index.js";
import { createError } from "../utils/httpError.js";

// Owner: Hawra
// Mounted at: /api/lessons
// Endpoints (public):
//   GET    /                (list, ?craft=<slug or id>)
//   GET    /:id             (details + slots + checklist)

const router = Router();

// GET /api/lessons  (?craft=pottery)
// Public: lists active lessons, optionally for one craft.
router.get("/", async (req, res) => {
  const filter = { isActive: true };

  if (req.query.craft) {
    if (mongoose.isValidObjectId(req.query.craft)) {
      filter.craft = req.query.craft;
    } else {
      const craft = await Craft.findOne({ slug: req.query.craft });
      if (!craft) throw createError(404, "Craft not found");
      filter.craft = craft._id;
    }
  }

  const lessons = await Lesson.find(filter)
    .populate("craftsperson", "name city")
    .populate("craft", "name slug")
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, count: lessons.length, data: lessons });
});

// GET /api/lessons/:id
// Public: one lesson with its slots and "what to buy" checklist.
router.get("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw createError(400, "Invalid lesson id");
  }

  const lesson = await Lesson.findById(req.params.id)
    .populate("craftsperson", "name city")
    .populate("craft", "name slug")
    .populate("checklist.product", "name price stock");

  if (!lesson || !lesson.isActive) throw createError(404, "Lesson not found");

  res.status(200).json({ success: true, data: lesson });
});

export default router;
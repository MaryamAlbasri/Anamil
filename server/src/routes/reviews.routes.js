import { Router } from "express";
import mongoose from "mongoose";
import { Review, Booking, Lesson } from "../models/index.js";
import { createError } from "../utils/httpError.js";
import { protect, requireRole } from "../middleware/auth.js";

// Owner: Hawra
// Mounted at: /api/reviews
// Endpoints:
//   POST   /                    (learner, completed booking only, one review per booking)
//   GET    /lesson/:lessonId    (public)
//   GET    /craftsperson/:id    (public)

const router = Router();

// Recalculates a lesson's average rating and review count.
async function updateLessonRating(lessonId) {
  const reviews = await Review.find({ lesson: lessonId });
  const count = reviews.length;
  const average = count ? reviews.reduce((sum, r) => sum + r.rating, 0) / count : 0;
  await Lesson.updateOne(
    { _id: lessonId },
    { rating: Math.round(average * 10) / 10, reviewCount: count }
  );
}

// POST /api/reviews  { bookingId, rating, comment }
// Learner: reviews a lesson she has completed.
router.post("/", protect, requireRole("learner"), async (req, res) => {
  const { bookingId, rating, comment } = req.body;
  if (!mongoose.isValidObjectId(bookingId)) throw createError(400, "Invalid booking id");

  const booking = await Booking.findById(bookingId);
  if (!booking) throw createError(404, "Booking not found");
  if (booking.learner.toString() !== req.user.id) {
    throw createError(403, "You can only review your own bookings");
  }
  if (booking.status !== "Completed") {
    throw createError(400, "You can only review a completed lesson");
  }

  const existing = await Review.findOne({ booking: bookingId });
  if (existing) throw createError(409, "You already reviewed this booking");

  const review = await Review.create({
    booking: bookingId,
    learner: req.user.id,
    lesson: booking.lesson,
    craftsperson: booking.craftsperson,
    rating,
    comment,
  });

  await updateLessonRating(booking.lesson);
  res.status(201).json({ success: true, data: review });
});

// GET /api/reviews/lesson/:lessonId
// Public: reviews for one lesson, newest first.
router.get("/lesson/:lessonId", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.lessonId)) throw createError(400, "Invalid lesson id");

  const reviews = await Review.find({ lesson: req.params.lessonId })
    .populate("learner", "name")
    .sort({ createdAt: -1 });
  res.status(200).json({ success: true, count: reviews.length, data: reviews });
});

// GET /api/reviews/craftsperson/:id
// Public: reviews for all of a craftsperson's lessons.
router.get("/craftsperson/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw createError(400, "Invalid craftsperson id");

  const reviews = await Review.find({ craftsperson: req.params.id })
    .populate("learner", "name")
    .populate("lesson", "title")
    .sort({ createdAt: -1 });
  res.status(200).json({ success: true, count: reviews.length, data: reviews });
});

export default router;
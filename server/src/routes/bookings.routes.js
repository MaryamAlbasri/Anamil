import { Router } from "express";
import mongoose from "mongoose";
import { Booking, Lesson } from "../models/index.js";
import { createError } from "../utils/httpError.js";
import { simulatePayment } from "../utils/payment.js";
import { protect, requireRole } from "../middleware/auth.js";

// Owner: Hawra
// Mounted at: /api/bookings
// Endpoints:
//   POST   /                (learner books a slot and pays)
//   GET    /mine            (learner, ?status=)
//   GET    /:id             (the learner, the craftsperson or an admin)
//   PATCH  /:id/cancel      (learner, more than 24 hours before the lesson)
//   POST   /:id/pay         (learner: pays a booking that is still unpaid)

const router = Router();

// Every booking route needs a logged-in user.
router.use(protect);

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const CANCEL_LIMIT_HOURS = 24;

// Turns "2026-12-10" and "4:00 - 6:00 PM" into the lesson's start time.
function getLessonStart(date, time) {
  const start = time.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!start) return null;
  const periods = time.match(/AM|PM/gi) || [];
  const period = (start[3] || periods[periods.length - 1] || "").toUpperCase();

  let hour = Number(start[1]) % 12;
  if (period === "PM") hour += 12;

  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day, hour, Number(start[2]));
}

// Finds a booking and checks the user is allowed to see it.
async function findBookingFor(id, user) {
  if (!mongoose.isValidObjectId(id)) throw createError(400, "Invalid booking id");

  const booking = await Booking.findById(id)
    .populate("lesson", "title location duration image")
    .populate("craftsperson", "name");
  if (!booking) throw createError(404, "Booking not found");

  const isLearner = booking.learner.toString() === user.id;
  const isCraftsperson = booking.craftsperson._id.toString() === user.id;
  if (!isLearner && !isCraftsperson && user.role !== "admin") {
    throw createError(403, "You cannot view this booking");
  }
  return booking;
}

// POST /api/bookings  { lessonId, date, time, note, paymentMethod, card }
// Learner: books one seat in a lesson slot and pays for it.
router.post("/", requireRole("learner"), async (req, res) => {
  const { lessonId, date, time, note = "", paymentMethod, card } = req.body;

  if (!mongoose.isValidObjectId(lessonId)) throw createError(400, "Invalid lesson id");
  if (!DATE_REGEX.test(date || "")) throw createError(400, "date must be YYYY-MM-DD");
  if (!time) throw createError(400, "time is required");
  if (String(note).length > 500) throw createError(400, "Note must be 500 characters or less");

  const lesson = await Lesson.findById(lessonId);
  if (!lesson || !lesson.isActive) throw createError(404, "Lesson not found");

  const slot = lesson.slots.find((s) => s.date === date && s.time === time);
  if (!slot) throw createError(404, "This time slot does not exist");

  const start = getLessonStart(date, time);
  if (!start || start <= new Date()) throw createError(400, "This time slot has already passed");
  if (slot.seatsLeft < 1) throw createError(409, "This slot is fully booked");

  const alreadyBooked = await Booking.findOne({
    learner: req.user.id,
    lesson: lessonId,
    "slot.date": date,
    "slot.time": time,
    status: { $in: ["Pending", "Confirmed"] },
  });
  if (alreadyBooked) throw createError(409, "You already booked this slot");

  simulatePayment(paymentMethod, card);

  // Take one seat, only if one is still free (safe if two people book at once).
  const result = await Lesson.updateOne(
    { _id: lessonId, slots: { $elemMatch: { date, time, seatsLeft: { $gt: 0 } } } },
    { $inc: { "slots.$.seatsLeft": -1 } }
  );
  if (result.modifiedCount === 0) throw createError(409, "This slot is fully booked");

  const booking = await Booking.create({
    learner: req.user.id,
    lesson: lessonId,
    craftsperson: lesson.craftsperson,
    slot: { date, time },
    price: lesson.price,
    note,
    status: "Pending",
    paymentStatus: "paid",
  });

  res.status(201).json({ success: true, data: booking });
});

// GET /api/bookings/mine  (?status=Confirmed)
// Learner: her bookings, newest lesson date first.
router.get("/mine", requireRole("learner"), async (req, res) => {
  const filter = { learner: req.user.id };
  if (req.query.status) filter.status = req.query.status;

  const bookings = await Booking.find(filter)
    .populate("lesson", "title location duration image")
    .populate("craftsperson", "name")
    .sort({ "slot.date": -1 });

  res.status(200).json({ success: true, count: bookings.length, data: bookings });
});

// GET /api/bookings/:id
router.get("/:id", async (req, res) => {
  const booking = await findBookingFor(req.params.id, req.user);
  res.status(200).json({ success: true, data: booking });
});

// PATCH /api/bookings/:id/cancel  { reason }
// Learner: cancels a Pending or Confirmed booking more than 24 hours before it starts.
router.patch("/:id/cancel", requireRole("learner"), async (req, res) => {
  const booking = await findBookingFor(req.params.id, req.user);
  if (booking.learner.toString() !== req.user.id) {
    throw createError(403, "You can only cancel your own bookings");
  }
  if (!["Pending", "Confirmed"].includes(booking.status)) {
    throw createError(400, `A ${booking.status} booking cannot be cancelled`);
  }

  const start = getLessonStart(booking.slot.date, booking.slot.time);
  const hoursLeft = start ? (start - new Date()) / (1000 * 60 * 60) : -1;
  if (hoursLeft <= CANCEL_LIMIT_HOURS) {
    throw createError(400, `Bookings can only be cancelled more than ${CANCEL_LIMIT_HOURS} hours before the lesson`);
  }

  booking.status = "Cancelled";
  booking.cancelReason = req.body.reason || "";
  if (booking.paymentStatus === "paid") booking.paymentStatus = "refunded";
  await booking.save();

  // Give the seat back.
  await Lesson.updateOne(
    { _id: booking.lesson._id, "slots.date": booking.slot.date, "slots.time": booking.slot.time },
    { $inc: { "slots.$.seatsLeft": 1 } }
  );

  res.status(200).json({ success: true, data: booking });
});

// POST /api/bookings/:id/pay  { paymentMethod, card }
// Learner: pays a booking that is still unpaid.
router.post("/:id/pay", requireRole("learner"), async (req, res) => {
  const booking = await findBookingFor(req.params.id, req.user);
  if (booking.learner.toString() !== req.user.id) {
    throw createError(403, "You can only pay for your own bookings");
  }
  if (booking.paymentStatus !== "unpaid") throw createError(409, "This booking is already paid");

  simulatePayment(req.body.paymentMethod, req.body.card);

  booking.paymentStatus = "paid";
  await booking.save();
  res.status(200).json({ success: true, data: booking });
});

export default router;
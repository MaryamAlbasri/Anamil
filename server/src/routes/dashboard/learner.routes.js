import { Router } from "express";
import { Booking, Order, Review } from "../../models/index.js";
import { protect, requireRole } from "../../middleware/auth.js";

// Owner: Hawra
// Mounted at: /api/dashboard/learner  (protect + requireRole("learner"))
// Endpoints:
//   GET    /                (upcoming, completed, orders in progress,
//                             total spent, reviews to write)

const router = Router();
// Every dashboard route is for a logged-in learner.
router.use(protect, requireRole("learner"));

// GET /api/dashboard/learner
// Learner: a summary for the "My learning" dashboard.
router.get("/", async (req, res) => {
  const learner = req.user.id;
  const today = new Date().toISOString().slice(0, 10);

  const [bookings, orders, reviews] = await Promise.all([
    Booking.find({ learner }).populate("lesson", "title image").populate("craftsperson", "name"),
    Order.find({ learner }).populate("craftsperson", "name").sort({ createdAt: -1 }),
    Review.find({ learner }).select("booking"),
  ]);

  const upcoming = bookings
    .filter((b) => ["Pending", "Confirmed"].includes(b.status) && b.slot.date >= today)
    .sort((a, b) => a.slot.date.localeCompare(b.slot.date));

  const completed = bookings.filter((b) => b.status === "Completed");

  const reviewed = new Set(reviews.map((r) => r.booking.toString()));
  const reviewsToWrite = completed.filter((b) => !reviewed.has(b._id.toString()));

  const ordersInProgress = orders.filter((o) => !["delivered", "cancelled"].includes(o.status));

  const totalSpent =
    bookings.filter((b) => b.paymentStatus === "paid").reduce((sum, b) => sum + b.price, 0) +
    orders.filter((o) => o.paymentStatus === "paid").reduce((sum, o) => sum + o.total, 0);

  res.status(200).json({
    success: true,
    data: {
      upcoming,
      completedCount: completed.length,
      ordersInProgress,
      totalSpent,
      reviewsToWrite,
    },
  });
});

export default router;
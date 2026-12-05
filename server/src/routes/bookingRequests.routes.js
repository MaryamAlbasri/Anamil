import { Router } from "express";
import Booking from "../models/Booking.js";
import { protect, requireRole } from "../middleware/auth.js";

// Owner: Walaa
// Mounted at: /api/booking-requests
// Planned endpoints:
//   GET    /                (craftsperson's incoming bookings, ?status=)
//   PATCH  /:id/accept
//   PATCH  /:id/decline     (body: reason)
//   PATCH  /:id/complete

const router = Router();

// Add routes here, e.g.:
// router.get("/", handler);
// Owner: Walaa
// AI Assistance: ChatGPT helped implement secure booking request
// retrieval with craftsperson ownership and status filtering.

// GET /api/booking-requests
router.get("/", protect, requireRole("craftsperson"), async (req, res, next) => {
    try {
        const { status } = req.query;

        const validStatuses = [
            "Pending",
            "Confirmed",
            "Declined",
            "Cancelled",
            "Completed",
        ];

        if (
            status !== undefined &&
            (typeof status !== "string" || !validStatuses.includes(status))
        ) {
            return res.status(400).json({
                message: "Invalid booking status.",
            });
        }

        // The craftsperson can only see their own booking requests.
        const filter = { craftsperson: req.user.id };

        if (status) {
            filter.status = status;
        }

        const bookings = await Booking.find(filter)
            .populate("learner", "name email")
            .populate("lesson", "title price")
            .sort({ createdAt: -1 });

        return res.status(200).json({ bookings });
    } catch (error) {
        next(error);
    }
});

export default router;

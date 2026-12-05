import { Router } from "express";
import Booking from "../models/Booking.js";
import { protect, requireRole } from "../middleware/auth.js";
import mongoose from "mongoose";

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



// Owner: Walaa
// AI Assistance: ChatGPT helped implement secure booking acceptance
// with JWT authentication, ownership checks, and atomic status updates.

// PATCH /api/booking-requests/:id/accept
router.patch("/:id/accept", protect, requireRole("craftsperson"), async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid booking ID.",
            });
        }

        // Only the assigned craftsperson can accept a pending booking.
        const booking = await Booking.findOneAndUpdate(
            {
                _id: id,
                craftsperson: req.user.id,
                status: "Pending",
            },
            { $set: { status: "Confirmed" } },
            { new: true, runValidators: true }
        );

        if (!booking) {
            return res.status(404).json({
                message: "Pending booking not found or cannot be accepted.",
            });
        }

        return res.status(200).json({
            message: "Booking accepted successfully.",
            booking,
        });
    } catch (error) {
        next(error);
    }
});



// Owner: Walaa
// AI Assistance: ChatGPT helped implement booking rejection
// with ownership checks, reason validation, and atomic status updates.

// PATCH /api/booking-requests/:id/decline
router.patch("/:id/decline", protect, requireRole("craftsperson"), async (req, res, next) => {
    try {
        const { id } = req.params;
        const { reason } = req.body ?? {};

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid booking ID.",
            });
        }

        if (
            reason !== undefined &&
            (typeof reason !== "string" || reason.trim().length > 500)
        ) {
            return res.status(400).json({
                message: "Reason must be a text of 500 characters or fewer.",
            });
        }

        const booking = await Booking.findOneAndUpdate(
            {
                _id: id,
                craftsperson: req.user.id,
                status: "Pending",
            },
            {
                $set: {
                    status: "Declined",
                    declineReason: typeof reason === "string" ? reason.trim() : "",
                },
            },
            { new: true, runValidators: true }
        );

        if (!booking) {
            return res.status(404).json({
                message: "Pending booking not found or cannot be declined.",
            });
        }

        return res.status(200).json({
            message: "Booking declined successfully.",
            booking,
        });
    } catch (error) {
        next(error);
    }
});


// Owner: Walaa
// AI Assistance: ChatGPT helped implement booking completion
// with JWT authentication, ownership and status validation.

// PATCH /api/booking-requests/:id/complete
router.patch("/:id/complete", protect, requireRole("craftsperson"), async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid booking ID.",
            });
        }

        // Only a confirmed booking owned by this craftsperson can be completed.
        const booking = await Booking.findOneAndUpdate(
            {
                _id: id,
                craftsperson: req.user.id,
                status: "Confirmed",
            },
            { $set: { status: "Completed" } },
            { new: true, runValidators: true }
        );

        if (!booking) {
            return res.status(404).json({
                message: "Confirmed booking not found or cannot be completed.",
            });
        }

        return res.status(200).json({
            message: "Booking completed successfully.",
            booking,
        });
    } catch (error) {
        next(error);
    }
});


export default router;

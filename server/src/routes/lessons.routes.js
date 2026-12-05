import { Router } from "express";
// Owner: Walaa
// AI Assistance: ChatGPT helped prepare the dependencies
// for authenticated lesson management.
import mongoose from "mongoose";
import Lesson from "../models/Lesson.js";
import Craft from "../models/Craft.js";
import { protect, requireRole } from "../middleware/auth.js";
import Booking from "../models/Booking.js";

// Owner: Walaa
// Mounted at: /api/lessons  (mounted BEFORE lessonDetails.routes.js)
// Endpoints:
//   GET    /mine            (craftsperson's own lessons)
//   POST   /                (craftsperson)
//   PATCH  /:id             (owner only)
//   DELETE /:id             (owner only)
//   GET    /:id/stats       (owner only: seats booked, earnings)
//
// Claude-assisted: added a "success" flag to every response so these
// routes follow the same { success, ... } envelope as the rest of the API.
// Payload keys (lesson, lessons, stats, message) are unchanged, so the
// shared client and existing pages keep working.

const router = Router();

// Owner: Walaa
// AI Assistance: ChatGPT helped implement the Create Lesson API
// with JWT authentication, role checks, and input validation.

// POST /api/lessons
router.post("/", protect, requireRole("craftsperson"), async (req, res, next) => {
    try {
        const { craft, title, duration, price, ...optionalFields } = req.body ?? {};

        // Validate required fields
        if (
            typeof craft !== "string" ||
            !mongoose.isValidObjectId(craft) ||
            typeof title !== "string" ||
            !title.trim() ||
            typeof duration !== "string" ||
            !duration.trim() ||
            typeof price !== "number" ||
            !Number.isFinite(price) ||
            price < 1
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid craft, title, duration, and price are required.",
            });
        }

        // Check that the selected craft exists
        const existingCraft = await Craft.findById(craft);

        if (!existingCraft) {
            return res.status(404).json({
                success: false,
                message: "Craft not found.",
            });
        }

        // Only allow editable lesson fields from the request
        const allowedFields = [
            "description", "level", "maxLearners",
            "location", "image", "slots", "checklist"
        ];

        const lessonData = {};

        for (const field of allowedFields) {
            if (Object.prototype.hasOwnProperty.call(optionalFields, field)) {
                lessonData[field] = optionalFields[field];
            }
        }

        // The logged-in user is always the lesson owner
        const lesson = await Lesson.create({
            ...lessonData,
            craftsperson: req.user.id,
            craft,
            title: title.trim(),
            duration: duration.trim(),
            price,
        });

        return res.status(201).json({
            success: true,
            message: "Lesson created successfully.",
            lesson,
        });
    } catch (error) {
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid lesson data.",
            });
        }

        next(error);
    }
});

// Owner: Walaa
// AI Assistance: ChatGPT helped implement the authenticated
// Get My Lessons API with owner-based filtering.

// GET /api/lessons/mine
router.get("/mine", protect, requireRole("craftsperson"), async (req, res, next) => {
    try {
        const lessons = await Lesson.find({
            craftsperson: req.user.id,
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            lessons,
        });
    } catch (error) {
        next(error);
    }
});


// Owner: Walaa
// AI Assistance: ChatGPT helped implement secure lesson updates,
// ownership verification, editable-field restrictions, and validation.

// PATCH /api/lessons/:id
router.patch("/:id", protect, requireRole("craftsperson"), async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid lesson ID.",
            });
        }

        const lesson = await Lesson.findOne({
            _id: id,
            craftsperson: req.user.id,
        });

        if (!lesson) {
            return res.status(404).json({
                success: false,
                message: "Lesson not found.",
            });
        }

        // Only these fields can be changed by the lesson owner.
        const allowedFields = [
            "craft", "title", "description", "level", "duration",
            "price", "maxLearners", "location", "image",
            "slots", "checklist", "isActive",
        ];

        const updates = req.body;

        if (
            !updates ||
            typeof updates !== "object" ||
            Array.isArray(updates)
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid update object is required.",
            });
        }

        const fields = Object.keys(updates);

        if (
            fields.length === 0 ||
            fields.some((field) => !allowedFields.includes(field))
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid or empty lesson updates.",
            });
        }

        // Verify the selected craft if it is being changed.
        if (Object.hasOwn(updates, "craft")) {
            if (
                typeof updates.craft !== "string" ||
                !mongoose.isValidObjectId(updates.craft)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid craft ID.",
                });
            }

            const existingCraft = await Craft.findById(updates.craft);

            if (!existingCraft) {
                return res.status(404).json({
                    success: false,
                    message: "Craft not found.",
                });
            }
        }

        for (const field of fields) {
            lesson.set(field, updates[field]);
        }

        await lesson.save();

        return res.status(200).json({
            success: true,
            message: "Lesson updated successfully.",
            lesson,
        });
    } catch (error) {
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid lesson data.",
            });
        }

        next(error);
    }
});


// Owner: Walaa
// AI Assistance: ChatGPT helped implement secure soft deletion
// with JWT authentication and lesson ownership verification.

// DELETE /api/lessons/:id
router.delete("/:id", protect, requireRole("craftsperson"), async (req, res, next) => {
    try {
        const { id } = req.params;

        // Validate lesson ID
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid lesson ID.",
            });
        }

        // Only the lesson owner can delete their lesson.
        const lesson = await Lesson.findOne({
            _id: id,
            craftsperson: req.user.id,
        });

        if (!lesson) {
            return res.status(404).json({
                success: false,
                message: "Lesson not found.",
            });
        }

        if (!lesson.isActive) {
            return res.status(409).json({
                success: false,
                message: "Lesson is already inactive.",
            });
        }

        // Soft delete preserves lesson history and booking references.
        lesson.isActive = false;
        await lesson.save();

        return res.status(200).json({
            success: true,
            message: "Lesson removed from active listings successfully.",
        });
    } catch (error) {
        next(error);
    }
});


// Owner: Walaa
// AI Assistance: ChatGPT helped implement lesson statistics
// using booking statuses, payment status, and owner verification.

// GET /api/lessons/:id/stats
router.get("/:id/stats", protect, requireRole("craftsperson"), async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid lesson ID.",
            });
        }

        // Only the lesson owner can view its statistics.
        const lesson = await Lesson.findOne({
            _id: id,
            craftsperson: req.user.id,
        });

        if (!lesson) {
            return res.status(404).json({
                success: false,
                message: "Lesson not found.",
            });
        }

        const [activeBookings, completedBookings, paidBookings] = await Promise.all([
            Booking.countDocuments({
                lesson: id,
                status: { $in: ["Pending", "Confirmed"] },
            }),
            Booking.countDocuments({
                lesson: id,
                status: "Completed",
            }),
            Booking.find({
                lesson: id,
                status: "Completed",
                paymentStatus: "paid",
            }).select("price"),
        ]);

        const earnings = paidBookings.reduce(
            (total, booking) => total + booking.price,
            0
        );

        return res.status(200).json({
            success: true,
            lessonId: lesson._id.toString(),
            stats: {
                activeBookings,
                completedBookings,
                earnings,
            },
        });
    } catch (error) {
        next(error);
    }
});


export default router;

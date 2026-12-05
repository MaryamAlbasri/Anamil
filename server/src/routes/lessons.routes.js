import { Router } from "express";
// Owner: Walaa
// AI Assistance: ChatGPT helped prepare the dependencies
// for authenticated lesson management.
import mongoose from "mongoose";
import Lesson from "../models/Lesson.js";
import Craft from "../models/Craft.js";
import { protect, requireRole } from "../middleware/auth.js";

// Owner: Walaa
// Mounted at: /api/lessons  (mounted BEFORE lessonDetails.routes.js)
// Planned endpoints:
//   GET    /mine            (craftsperson's own lessons)
//   POST   /                (craftsperson)
//   PATCH  /:id             (owner only)
//   DELETE /:id             (owner only)
//   GET    /:id/stats       (owner only: seats booked, earnings)

const router = Router();

// Add routes here, e.g.:
// router.get("/", handler);

export default router;

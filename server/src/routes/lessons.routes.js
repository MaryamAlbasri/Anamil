import { Router } from "express";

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

import { Router } from "express";

// Owner: Hawra
// Mounted at: /api/dashboard/learner  (protect + requireRole("learner"))
// Planned endpoints:
//   GET    /                (upcoming, completed, orders in progress,
//                             total spent, reviews to write)

const router = Router();

// Add routes here, e.g.:
// router.get("/", handler);

export default router;

import { Router } from "express";

// Owner: Maryam
// Mounted at: /api/dashboard/admin  (protect + requireRole("admin"))
// Planned endpoints:
//   GET    /                (users, pending verifications, open reports,
//                             bookings and orders this month)

const router = Router();

// Add routes here, e.g.:
// router.get("/", handler);

export default router;

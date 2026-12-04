import { Router } from "express";
import { protect, requireRole } from "../../middleware/auth.js";
import { adminStats } from "../../controllers/dashboard/admin.controller.js";

// Owner: Maryam
// Mounted at: /api/dashboard/admin  (logged in + admin)
//   GET    /                (users, pending verifications, open reports, crafts,
//                             bookings, orders and sales this month, latest reports)

const router = Router();

router.get("/", protect, requireRole("admin"), adminStats);

export default router;

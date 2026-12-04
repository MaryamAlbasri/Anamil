import { Router } from "express";

// Owner: Walaa
// Mounted at: /api/dashboard/craftsperson  (protect + requireRole("craftsperson"))
// Planned endpoints:
//   GET    /                (earnings, pending requests, upcoming lessons,
//                             orders to prepare, low stock, rating)

const router = Router();

// Add routes here, e.g.:
// router.get("/", handler);

export default router;

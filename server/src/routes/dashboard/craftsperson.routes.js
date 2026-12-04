import { Router } from "express";
import { protect, requireRole } from "../../middleware/auth.js";
import { craftspersonStats, productInsights } from "../../controllers/dashboard/craftsperson.controller.js";

// Owner: Walaa (Overview stats built by Maryam with Walaa's agreement)
// Mounted at: /api/dashboard/craftsperson  (logged in + craftsperson)
//   GET    /                (earnings this month vs last month, orders to prepare,
//                             pending requests, upcoming lessons, rating,
//                             best sellers, low stock)
//   GET    /products        (each product's sales, stock and demand, and the
//                             lesson tools learners with upcoming bookings need)

const router = Router();

router.get("/", protect, requireRole("craftsperson"), craftspersonStats);
router.get("/products", protect, requireRole("craftsperson"), productInsights);

export default router;

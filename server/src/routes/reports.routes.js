import { Router } from "express";
import { body } from "express-validator";
import { protect } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { createReport } from "../controllers/reports.controller.js";

// Owner: Maryam
// Mounted at: /api/reports
//   POST   /                (any logged-in user reports a profile, lesson, product or review)

const router = Router();

router.post(
  "/",
  protect,
  [
    body("targetType").isIn(["Profile", "Lesson", "Product", "Review"]).withMessage("targetType must be Profile, Lesson, Product or Review"),
    body("targetId").isMongoId().withMessage("Invalid targetId"),
    body("reason").isString().withMessage("Reason is required").bail().trim()
      .isLength({ min: 5, max: 500 }).withMessage("Reason must be 5 to 500 characters"),
  ],
  validate,
  createReport
);

export default router;

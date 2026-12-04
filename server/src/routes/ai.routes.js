import { Router } from "express";
import { body } from "express-validator";
import { protect, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { matchHobbies, draftProfileBio } from "../controllers/ai.controller.js";

// Owner: Maryam
// Mounted at: /api/ai
//   POST   /match           (plain-language hobby description -> up to 3 crafts)
//   POST   /profile-draft   (craftsperson, drafts a bio from their notes)

const router = Router();

router.post(
  "/match",
  [
    body("description")
      .isString().withMessage("Description is required")
      .bail()
      .trim()
      .isLength({ min: 10, max: 500 }).withMessage("Description must be 10 to 500 characters"),
  ],
  validate,
  matchHobbies
);

const note = (field, label) =>
  body(field)
    .isString().withMessage(`${label} is required`)
    .bail()
    .trim()
    .isLength({ min: 2, max: 300 }).withMessage(`${label} must be 2 to 300 characters`);

router.post(
  "/profile-draft",
  protect,
  requireRole("craftsperson"),
  [
    note("craft", "Craft"),
    body("city").optional().isString().trim().isLength({ max: 60 }).withMessage("City is too long"),
    note("experience", "Experience"),
    note("style", "Style"),
    note("teaching", "What you teach"),
  ],
  validate,
  draftProfileBio
);

export default router;

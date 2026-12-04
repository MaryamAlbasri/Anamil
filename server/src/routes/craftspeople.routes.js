import { Router } from "express";
import { param, query } from "express-validator";
import { validate } from "../middleware/validate.js";
import { listCraftspeople, getCraftsperson } from "../controllers/craftspeople.controller.js";

// Owner: Maryam
// Mounted at: /api/craftspeople
//   GET    /                (browse, ?craft=pottery&city=Riyadh&maxPrice=200&limit=4)
//   GET    /:id             (public profile + lessons + products + reviews)

const router = Router();

router.get(
  "/",
  [
    query("craft").optional().matches(/^[a-z0-9-]+$/).withMessage("Invalid craft slug"),
    query("city").optional().isString().trim().isLength({ max: 60 }),
    query("maxPrice").optional().isFloat({ min: 0 }).withMessage("maxPrice must be a number of 0 or more"),
    query("limit").optional().isInt({ min: 1, max: 50 }).withMessage("limit must be between 1 and 50"),
  ],
  validate,
  listCraftspeople
);

router.get("/:id", [param("id").isMongoId().withMessage("Invalid craftsperson id")], validate, getCraftsperson);

export default router;

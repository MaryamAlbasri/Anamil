import { Router } from "express";
import { body, param } from "express-validator";
import { protect, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { listCrafts, getCraft, createCraft, updateCraft, deleteCraft } from "../controllers/crafts.controller.js";

// Owner: Maryam
// Mounted at: /api/crafts
//   GET    /                (list active crafts)
//   GET    /:slug
//   POST   /                (admin)
//   PATCH  /:id             (admin)
//   DELETE /:id             (admin, only if no craftspeople or lessons use it)

const router = Router();

const adminOnly = [protect, requireRole("admin")];
const idRule = param("id").isMongoId().withMessage("Invalid craft id");

router.get("/", listCrafts);

router.get(
  "/:slug",
  [param("slug").matches(/^[a-z0-9-]+$/).withMessage("Invalid craft slug")],
  validate,
  getCraft
);

router.post(
  "/",
  adminOnly,
  [
    body("name").isString().trim().isLength({ min: 2, max: 60 }).withMessage("Name must be 2 to 60 characters"),
    body("description").optional().isString().isLength({ max: 1000 }).withMessage("Description is too long"),
    body("image").optional().isString(),
  ],
  validate,
  createCraft
);

router.patch(
  "/:id",
  adminOnly,
  [
    idRule,
    body("name").optional().isString().trim().isLength({ min: 2, max: 60 }).withMessage("Name must be 2 to 60 characters"),
    body("description").optional().isString().isLength({ max: 1000 }).withMessage("Description is too long"),
    body("image").optional().isString(),
    body("isActive").optional().isBoolean().withMessage("isActive must be true or false"),
  ],
  validate,
  updateCraft
);

router.delete("/:id", adminOnly, [idRule], validate, deleteCraft);

export default router;

import { Router } from "express";
import { body, param, query } from "express-validator";
import { protect, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  listVerifications,
  decideVerification,
  listReports,
  decideReport,
  setUserStatus,
  listAllCrafts,
} from "../controllers/admin.controller.js";

// Owner: Maryam
// Mounted at: /api/admin  (every route: logged in + admin)
//   GET    /verifications
//   PATCH  /verifications/:userId    (body: status approved|rejected, reason)
//   GET    /reports                  (?status=open|resolved|dismissed)
//   PATCH  /reports/:id              (body: status resolved|dismissed, adminNote, suspendUser)
//   PATCH  /users/:id/status         (body: status active|suspended)
//   GET    /crafts                   (all crafts incl. hidden, with usage counts)

const router = Router();
router.use(protect, requireRole("admin"));

const mongoId = (name) => param(name).isMongoId().withMessage(`Invalid ${name}`);

router.get("/verifications", listVerifications);

router.patch(
  "/verifications/:userId",
  [
    mongoId("userId"),
    body("status").isIn(["approved", "rejected"]).withMessage("status must be approved or rejected"),
    body("reason")
      .if(body("status").equals("rejected"))
      .isString().withMessage("A reason is required when rejecting").bail()
      .trim().isLength({ min: 5, max: 500 }).withMessage("Reason must be 5 to 500 characters"),
  ],
  validate,
  decideVerification
);

router.get(
  "/reports",
  [query("status").optional().isIn(["open", "resolved", "dismissed"]).withMessage("status must be open, resolved or dismissed")],
  validate,
  listReports
);

router.patch(
  "/reports/:id",
  [
    mongoId("id"),
    body("status").isIn(["resolved", "dismissed"]).withMessage("status must be resolved or dismissed"),
    body("adminNote").optional().isString().isLength({ max: 500 }).withMessage("Note is too long"),
    body("suspendUser").optional().isBoolean().withMessage("suspendUser must be true or false"),
  ],
  validate,
  decideReport
);

router.patch(
  "/users/:id/status",
  [mongoId("id"), body("status").isIn(["active", "suspended"]).withMessage("status must be active or suspended")],
  validate,
  setUserStatus
);

router.get("/crafts", listAllCrafts);

export default router;

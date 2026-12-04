import mongoose from "mongoose";
import { createError } from "../utils/httpError.js";

// TEMPORARY AUTH STUB (until Walaa merges real JWT auth)
// ------------------------------------------------------
// Walaa replaces the inside of protect() with JWT checks.
// Keep the SAME export names and the SAME req.user shape: { id, role }
// so nobody else has to change their code.
//
// Testing in Postman while the stub is active, send two headers:
//   x-user-id:   a User _id from the seed data
//   x-user-role: learner | craftsperson | admin
//
// The stub is switched off in production (Render), so nobody can
// fake a login on the live site.
const ROLES = ["learner", "craftsperson", "admin"];

export function protect(req, res, next) {
  if (process.env.NODE_ENV === "production") {
    return next(createError(401, "Login is not available yet"));
  }

  const id = req.get("x-user-id");
  const role = req.get("x-user-role");

  if (!id || !ROLES.includes(role)) {
    return next(createError(401, "Not logged in (send x-user-id and x-user-role headers while auth is a stub)"));
  }
  if (!mongoose.isValidObjectId(id)) {
    return next(createError(401, "x-user-id is not a valid id"));
  }

  req.user = { id, role };
  next();
}

// Usage: router.get("/", protect, requireRole("admin"), handler)
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(createError(401, "Not logged in"));
    if (!roles.includes(req.user.role)) {
      return next(createError(403, "You do not have permission to do this"));
    }
    next();
  };
}

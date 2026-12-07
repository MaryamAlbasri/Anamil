
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";
import { createError } from "../utils/httpError.js";

// Owner: Walaa
// AI Assistance: ChatGPT helped replace temporary
// header-based authentication with real JWT verification.

// Protect routes using a Bearer token.
export async function protect(req, res, next) {
  try {

    // Owner: Walaa
// AI Assistance: ChatGPT helped restore development-only
// test authentication while keeping production JWT-only.
    if (process.env.NODE_ENV !== "production") {
      const devUserId = req.get("x-user-id");
      const devUserRole = req.get("x-user-role");

      // Use test headers only when no Bearer token is provided.
      if (devUserId && devUserRole && !req.get("Authorization")) {
        if (!mongoose.isValidObjectId(devUserId)) {
          return next(createError(401, "Invalid development user ID"));
        }

        const user = await User.findById(devUserId);

        if (
            !user ||
            user.status !== "active" ||
            user.role !== devUserRole
        ) {
          return next(createError(401, "Invalid development user"));
        }

        req.user = {
          id: user._id.toString(),
          role: user.role,
        };

        return next();
      }
    }
    const authorization = req.get("Authorization") || "";
    const match = authorization.match(/^Bearer\s+(\S+)$/i);

    if (!match) {
      return next(createError(401, "Authentication token required"));
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
      return next(new Error("JWT_SECRET is not configured"));
    }

    let payload;

    try {
      payload = jwt.verify(match[1], secret, {
        algorithms: ["HS256"],
      });
    } catch {
      return next(createError(401, "Invalid or expired token"));
    }

    if (
        !payload ||
        typeof payload !== "object" ||
        !mongoose.isValidObjectId(payload.sub)
    ) {
      return next(createError(401, "Invalid token payload"));
    }

    const user = await User.findById(payload.sub);

    if (!user || user.status !== "active") {
      return next(createError(401, "Account unavailable"));
    }

    // Preserve the shape expected by existing routes.
    req.user = {
      id: user._id.toString(),
      role: user.role,
    };

    next();
  } catch (error) {
    next(error);
  }
}

// Restrict access to the specified user roles.
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(createError(401, "Not logged in"));
    }

    if (!roles.includes(req.user.role)) {
      return next(
          createError(403, "You do not have permission to do this")
      );
    }

    next();
  };
}

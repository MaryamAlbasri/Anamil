import { createError } from "../utils/httpError.js";

// 404 for any /api route that does not exist
export function notFound(req, res, next) {
  next(createError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// One place that turns every error into the same JSON shape:
// { success: false, message: "...", details: [...] }
// Express 5 sends errors from async controllers here automatically.
export function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message || "Something went wrong";
  let details;

  if (err.name === "ValidationError") {
    // Mongoose model validation (required, min, enum, ...)
    status = 400;
    message = "Validation failed";
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err.name === "CastError") {
    // e.g. /api/lessons/abc where "abc" is not a valid id
    status = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.code === 11000) {
    // Duplicate unique field, e.g. email already registered
    status = 409;
    const field = Object.keys(err.keyValue || {})[0] || "Field";
    message = `${field} already exists`;
  } else if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    status = 401;
    message = "Invalid or expired token";
  } else if (err.type === "entity.parse.failed") {
    // Request body is not valid JSON
    status = 400;
    message = "Request body is not valid JSON";
  }

  if (status >= 500) {
    console.error(err);
    if (process.env.NODE_ENV === "production") message = "Something went wrong";
  }

  res.status(status).json({
    success: false,
    message,
    ...(details && { details }),
  });
}

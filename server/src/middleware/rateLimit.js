import { rateLimit } from "express-rate-limit";

// Rate limiting for the login and forgot-password routes (Phase 6 security).
// Each visitor (by IP address) gets a fixed number of tries per 15 minutes; after that
// the API answers 429 in our usual error format until the window resets.
// The limit is lower in production; locally it is higher so Postman/newman runs still work.
const WINDOW_MS = 15 * 60 * 1000;
const isProduction = process.env.NODE_ENV === "production";

function limiter(maxInProduction, message) {
  return rateLimit({
    windowMs: WINDOW_MS,
    limit: isProduction ? maxInProduction : 200,
    standardHeaders: "draft-7", // sends RateLimit headers so clients can see the limit
    legacyHeaders: false,
    handler: (req, res, next, options) =>
      res.status(options.statusCode).json({ success: false, message }),
  });
}

// 10 login attempts per 15 minutes per IP (slows down password guessing)
export const loginLimiter = limiter(10, "Too many login attempts. Please try again in 15 minutes.");

// 5 reset requests per 15 minutes per IP (stops email spamming)
export const forgotPasswordLimiter = limiter(
  5,
  "Too many password reset requests. Please try again in 15 minutes."
);

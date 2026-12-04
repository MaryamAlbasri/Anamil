import { validationResult } from "express-validator";

// Put this after express-validator rules in a route:
// router.post("/", [body("title").notEmpty()], validate, createLesson);
// It answers 400 with the list of problems, or continues if all is fine.
export function validate(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();

  res.status(400).json({
    success: false,
    message: "Validation failed",
    details: errors.array().map((e) => ({ field: e.path, message: e.msg })),
  });
}

import { Router } from "express";

// Owner: Maryam
// Mounted at: /api/admin  (every route: protect + requireRole("admin"))
// Planned endpoints:
//   GET    /verifications
//   PATCH  /verifications/:userId   (body: status approved|rejected, reason)
//   GET    /reports         (?status=open)
//   PATCH  /reports/:id     (resolve / dismiss)
//   PATCH  /users/:id/status        (suspend / activate)

const router = Router();

// Add routes here, e.g.:
// router.get("/", handler);

export default router;

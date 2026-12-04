import { Router } from "express";

// Owner: Hawra
// Mounted at: /api/bookings
// Planned endpoints:
//   POST   /                (learner books a slot)
//   GET    /mine
//   GET    /:id
//   PATCH  /:id/cancel
//   POST   /:id/pay         (payment simulation)

const router = Router();

// Add routes here, e.g.:
// router.get("/", handler);

export default router;

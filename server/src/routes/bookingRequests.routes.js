import { Router } from "express";

// Owner: Walaa
// Mounted at: /api/booking-requests
// Planned endpoints:
//   GET    /                (craftsperson's incoming bookings, ?status=)
//   PATCH  /:id/accept
//   PATCH  /:id/decline     (body: reason)
//   PATCH  /:id/complete

const router = Router();

// Add routes here, e.g.:
// router.get("/", handler);

export default router;

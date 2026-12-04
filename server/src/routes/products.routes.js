import { Router } from "express";

// Owner: Hawra
// Mounted at: /api/products
// Planned endpoints:
//   GET    /                (?craftsperson=)
//   GET    /mine            (craftsperson)
//   GET    /:id
//   POST   /                (craftsperson)
//   PATCH  /:id             (owner only)
//   DELETE /:id             (owner only)

const router = Router();

// Add routes here, e.g.:
// router.get("/", handler);

export default router;

import { Router } from "express";

// Owner: Hawra
// Mounted at: /api/cart
// Planned endpoints:
//   GET    /
//   POST   /items           (body: productId, quantity)
//   PATCH  /items/:productId
//   DELETE /items/:productId
//   DELETE /                (empty cart)

const router = Router();

// Add routes here, e.g.:
// router.get("/", handler);

export default router;

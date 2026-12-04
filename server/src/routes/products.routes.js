import { Router } from "express";
import mongoose from "mongoose";
import { Product } from "../models/index.js";
import { createError } from "../utils/httpError.js";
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

// GET /api/products  (?craftsperson=<id> to filter)
// Public: lists the active products in the shop.
router.get("/", async (req, res) => {
  const filter = { isActive: true };

  if (req.query.craftsperson) {
    if (!mongoose.isValidObjectId(req.query.craftsperson)) {
      throw createError(400, "craftsperson is not a valid id");
    }
    filter.craftsperson = req.query.craftsperson;
  }

  const products = await Product.find(filter)
    .populate("craftsperson", "name")
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, count: products.length, data: products });
});

export default router;

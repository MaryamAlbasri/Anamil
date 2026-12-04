import { Router } from "express";
import mongoose from "mongoose";
import { Product } from "../models/index.js";
import { createError } from "../utils/httpError.js";
import { protect, requireRole } from "../middleware/auth.js";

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

// Finds a product and checks it belongs to the logged-in craftsperson.
async function findOwnProduct(id, userId) {
  if (!mongoose.isValidObjectId(id)) {
    throw createError(400, "Invalid product id");
  }
  const product = await Product.findById(id);
  if (!product) {
    throw createError(404, "Product not found");
  }
  if (product.craftsperson.toString() !== userId) {
    throw createError(403, "You can only change your own products");
  }
  return product;
}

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
// GET /api/products/mine
// Craftsperson: lists her own products (including inactive ones).
router.get("/mine", protect, requireRole("craftsperson"), async (req, res) => {
  const products = await Product.find({ craftsperson: req.user.id }).sort({ createdAt: -1 });
  res.status(200).json({ success: true, count: products.length, data: products });
});

// GET /api/products/:id
// Public: one product with its craftsperson's name.
router.get("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw createError(400, "Invalid product id");
  }

  const product = await Product.findById(req.params.id).populate("craftsperson", "name");
  if (!product || !product.isActive) {
    throw createError(404, "Product not found");
  }

  res.status(200).json({ success: true, data: product });
});

// POST /api/products
// Craftsperson: adds a new product.
router.post("/", protect, requireRole("craftsperson"), async (req, res) => {
  const { name, description, price, stock, craft, images } = req.body;

  const product = await Product.create({
    craftsperson: req.user.id,
    name,
    description,
    price,
    stock,
    craft,
    images,
  });

  res.status(201).json({ success: true, data: product });
});

// PATCH /api/products/:id
// Owner only: updates the fields that were sent.
router.patch("/:id", protect, requireRole("craftsperson"), async (req, res) => {
  const product = await findOwnProduct(req.params.id, req.user.id);

  const allowed = ["name", "description", "price", "stock", "craft", "images", "isActive"];
  for (const field of allowed) {
    if (req.body[field] !== undefined) product[field] = req.body[field];
  }

  await product.save();
  res.status(200).json({ success: true, data: product });
});

// DELETE /api/products/:id
// Owner only: removes the product.
router.delete("/:id", protect, requireRole("craftsperson"), async (req, res) => {
  const product = await findOwnProduct(req.params.id, req.user.id);
  await product.deleteOne();
  res.status(200).json({ success: true, message: "Product deleted" });
});

export default router;

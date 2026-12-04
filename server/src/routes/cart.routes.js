import { Router } from "express";
import mongoose from "mongoose";
import { User, Product } from "../models/index.js";
import { createError } from "../utils/httpError.js";
import { protect, requireRole } from "../middleware/auth.js";

// Owner: Hawra
// Mounted at: /api/cart
// Planned endpoints:
//   GET    /
//   POST   /items           (body: productId, quantity)
//   PATCH  /items/:productId
//   DELETE /items/:productId
//   DELETE /                (empty cart)

const router = Router();

// Every cart route is for a logged-in learner.
router.use(protect, requireRole("learner"));

// Loads the learner with her cart and the product details.
async function loadCart(userId) {
  const user = await User.findById(userId).populate({
    path: "cart.product",
    select: "name price stock images craftsperson isActive",
    populate: { path: "craftsperson", select: "name" },
  });
  if (!user) throw createError(404, "User not found");
  return user;
}

// Builds the response: items, subtotal and item count.
function cartResponse(user) {
  const items = user.cart.filter((item) => item.product);
  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  return { items, subtotal, count: items.length };
}

// Checks the product id and the quantity sent in the request.
async function checkProductAndQuantity(productId, quantity) {
  if (!mongoose.isValidObjectId(productId)) {
    throw createError(400, "Invalid product id");
  }
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw createError(400, "Quantity must be a whole number of 1 or more");
  }
  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    throw createError(404, "Product not found");
  }
  if (quantity > product.stock) {
    throw createError(409, `Only ${product.stock} left in stock`);
  }
  return product;
}

// GET /api/cart
// Learner: shows her cart with product details and the subtotal.
router.get("/", async (req, res) => {
  const user = await loadCart(req.user.id);
  res.status(200).json({ success: true, data: cartResponse(user) });
});

// POST /api/cart/items  { productId, quantity }
// Adds a product, or increases its quantity if it is already in the cart.
router.post("/items", async (req, res) => {
  const { productId } = req.body;
  const quantity = req.body.quantity ?? 1;

  const user = await User.findById(req.user.id);
  if (!user) throw createError(404, "User not found");

  const existing = user.cart.find((item) => item.product.toString() === productId);
  const newQuantity = existing ? existing.quantity + quantity : quantity;

  await checkProductAndQuantity(productId, newQuantity);

  if (existing) existing.quantity = newQuantity;
  else user.cart.push({ product: productId, quantity });

  await user.save();
  res.status(200).json({ success: true, data: cartResponse(await loadCart(req.user.id)) });
});
// PATCH /api/cart/items/:productId  { quantity }
// Sets a new quantity for a product already in the cart.
router.patch("/items/:productId", async (req, res) => {
  const { productId } = req.params;
  const { quantity } = req.body;

  const user = await User.findById(req.user.id);
  if (!user) throw createError(404, "User not found");

  const item = user.cart.find((i) => i.product.toString() === productId);
  if (!item) throw createError(404, "This product is not in your cart");

  await checkProductAndQuantity(productId, quantity);

  item.quantity = quantity;
  await user.save();
  res.status(200).json({ success: true, data: cartResponse(await loadCart(req.user.id)) });
});

// DELETE /api/cart/items/:productId
// Removes one product from the cart.
router.delete("/items/:productId", async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw createError(404, "User not found");

  const before = user.cart.length;
  user.cart = user.cart.filter((i) => i.product.toString() !== req.params.productId);
  if (user.cart.length === before) throw createError(404, "This product is not in your cart");

  await user.save();
  res.status(200).json({ success: true, data: cartResponse(await loadCart(req.user.id)) });
});

// DELETE /api/cart
// Empties the whole cart.
router.delete("/", async (req, res) => {
  await User.findByIdAndUpdate(req.user.id, { cart: [] });
  res.status(200).json({ success: true, data: { items: [], subtotal: 0, count: 0 } });
});

export default router;
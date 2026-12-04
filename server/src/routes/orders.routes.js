import { Router } from "express";
import mongoose from "mongoose";
import { Order, Product, User } from "../models/index.js";
import { DELIVERY_FEE } from "../models/Order.js";
import { createError } from "../utils/httpError.js";
import { simulatePayment } from "../utils/payment.js";
import { protect, requireRole } from "../middleware/auth.js";

// Owner: Hawra
// Mounted at: /api/orders
// Endpoints:
//   POST   /checkout        (learner: one order per craftsperson, payment simulation)
//   GET    /mine            (learner)
//   GET    /incoming        (craftsperson, ?status=)
//   GET    /:id             (the learner, the craftsperson or an admin)
//   POST   /:id/pay         (learner: pays an unpaid order)
//   PATCH  /:id/status      (craftsperson: preparing, shipped/ready, delivered)

const router = Router();

// Every order route needs a logged-in user.
router.use(protect);

// Which status can come next. shipped is for delivery, ready is for pickup.
const NEXT_STATUS = {
  new: ["preparing", "cancelled"],
  preparing: ["shipped", "ready"],
  shipped: ["delivered"],
  ready: ["delivered"],
};

// Finds an order and checks the user is allowed to see it.
async function findOrderFor(id, user) {
  if (!mongoose.isValidObjectId(id)) throw createError(400, "Invalid order id");

  const order = await Order.findById(id).populate("learner", "name").populate("craftsperson", "name");
  if (!order) throw createError(404, "Order not found");

  const isLearner = order.learner._id.toString() === user.id;
  const isCraftsperson = order.craftsperson._id.toString() === user.id;
  if (!isLearner && !isCraftsperson && user.role !== "admin") {
    throw createError(403, "You cannot view this order");
  }
  return order;
}

// POST /api/orders/checkout  { method, address, paymentMethod, card }
// Learner: turns the cart into one order per craftsperson.
router.post("/checkout", requireRole("learner"), async (req, res) => {
  const { method, address, paymentMethod, card } = req.body;
  if (!["delivery", "pickup"].includes(method)) {
    throw createError(400, "method must be delivery or pickup");
  }

  const user = await User.findById(req.user.id).populate("cart.product");
  if (!user) throw createError(404, "User not found");

  const items = user.cart.filter((item) => item.product && item.product.isActive);
  if (items.length === 0) throw createError(400, "Your cart is empty");

  for (const item of items) {
    if (item.quantity > item.product.stock) {
      throw createError(409, `Only ${item.product.stock} left of ${item.product.name}`);
    }
  }

  // Group the cart items by craftsperson.
  const groups = {};
  for (const item of items) {
    const key = item.product.craftsperson.toString();
    if (!groups[key]) groups[key] = [];
    groups[key].push({
      product: item.product._id,
      name: item.product.name,
      price: item.product.price,
      quantity: item.quantity,
    });
  }

  const shipping = method === "delivery" ? DELIVERY_FEE : 0;
  const orders = Object.entries(groups).map(([craftsperson, orderItems]) => {
    const subtotal = orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
    return new Order({
      learner: user._id,
      craftsperson,
      items: orderItems,
      subtotal,
      shipping,
      total: subtotal + shipping,
      method,
      address: method === "delivery" ? address : undefined,
      paymentMethod,
      paymentStatus: "paid",
    });
  });

  // Check every order (address, totals) before taking the payment.
  for (const order of orders) await order.validate();

  simulatePayment(paymentMethod, card);

  for (const order of orders) await order.save();
  for (const item of items) {
    await Product.updateOne({ _id: item.product._id }, { $inc: { stock: -item.quantity } });
  }
  user.cart = [];
  await user.save();

  res.status(201).json({ success: true, count: orders.length, data: orders });
});

// GET /api/orders/mine
// Learner: her orders, newest first.
router.get("/mine", requireRole("learner"), async (req, res) => {
  const orders = await Order.find({ learner: req.user.id })
    .populate("craftsperson", "name")
    .sort({ createdAt: -1 });
  res.status(200).json({ success: true, count: orders.length, data: orders });
});

// GET /api/orders/incoming  (?status=new)
// Craftsperson: orders for her products.
router.get("/incoming", requireRole("craftsperson"), async (req, res) => {
  const filter = { craftsperson: req.user.id };
  if (req.query.status) filter.status = req.query.status;

  const orders = await Order.find(filter).populate("learner", "name").sort({ createdAt: -1 });
  res.status(200).json({ success: true, count: orders.length, data: orders });
});

// GET /api/orders/:id
router.get("/:id", async (req, res) => {
  const order = await findOrderFor(req.params.id, req.user);
  res.status(200).json({ success: true, data: order });
});

// POST /api/orders/:id/pay  { paymentMethod, card }
// Learner: pays an order that is still unpaid.
router.post("/:id/pay", requireRole("learner"), async (req, res) => {
  const order = await findOrderFor(req.params.id, req.user);
  if (order.learner._id.toString() !== req.user.id) {
    throw createError(403, "You can only pay for your own orders");
  }
  if (order.paymentStatus === "paid") throw createError(409, "This order is already paid");

  simulatePayment(req.body.paymentMethod, req.body.card);

  order.paymentMethod = req.body.paymentMethod;
  order.paymentStatus = "paid";
  await order.save();
  res.status(200).json({ success: true, data: order });
});

// PATCH /api/orders/:id/status  { status }
// Craftsperson: moves her order to the next status.
router.patch("/:id/status", requireRole("craftsperson"), async (req, res) => {
  const order = await findOrderFor(req.params.id, req.user);
  if (order.craftsperson._id.toString() !== req.user.id) {
    throw createError(403, "You can only update your own orders");
  }

  const { status } = req.body;
  const allowed = NEXT_STATUS[order.status] || [];
  if (!allowed.includes(status)) {
    throw createError(400, `Status can change from ${order.status} to: ${allowed.join(", ") || "nothing"}`);
  }
  if (status === "shipped" && order.method !== "delivery") {
    throw createError(400, "Pickup orders use ready, not shipped");
  }
  if (status === "ready" && order.method !== "pickup") {
    throw createError(400, "Delivery orders use shipped, not ready");
  }

  order.status = status;
  await order.save();
  res.status(200).json({ success: true, data: order });
});

export default router;
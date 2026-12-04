import mongoose from "mongoose";
import { schemaOptions } from "./schemaOptions.js";

// Name and price are copied into the order so it stays correct
// even if the product is edited or deleted later.
const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

// One order per craftsperson: if the cart has products from two
// craftspeople, checkout creates two orders.
// Status flow: new -> preparing -> shipped (delivery) or ready (pickup) -> delivered
const orderSchema = new mongoose.Schema(
  {
    learner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    craftsperson: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    items: {
      type: [orderItemSchema],
      validate: { validator: (items) => items.length > 0, message: "Order must have at least one item" },
    },
    total: { type: Number, required: true, min: 0 },
    method: { type: String, enum: ["delivery", "pickup"], required: true },
    address: {
      type: String,
      trim: true,
      default: "",
      validate: {
        validator: function (value) {
          return this.method !== "delivery" || value.length > 0;
        },
        message: "Address is required for delivery",
      },
    },
    status: {
      type: String,
      enum: ["new", "preparing", "ready", "shipped", "delivered", "cancelled"],
      default: "new",
    },
    paymentStatus: { type: String, enum: ["unpaid", "paid", "refunded"], default: "unpaid" },
  },
  schemaOptions
);

orderSchema.index({ learner: 1, createdAt: -1 });
orderSchema.index({ craftsperson: 1, status: 1 });

export default mongoose.model("Order", orderSchema);
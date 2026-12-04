import mongoose from "mongoose";
import { schemaOptions } from "./schemaOptions.js";

export const DELIVERY_FEE = 25; // SAR, same as the Cart page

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

// Same fields as the Cart page address form
const addressSchema = new mongoose.Schema(
  {
    city: { type: String, trim: true, default: "" },
    district: { type: String, trim: true, default: "" },
    street: { type: String, trim: true, default: "" },
    building: { type: String, trim: true, default: "" },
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
    subtotal: { type: Number, required: true, min: 0 }, // sum of price x quantity
    shipping: { type: Number, required: true, min: 0, default: 0 }, // DELIVERY_FEE for delivery, 0 for pickup
    total: { type: Number, required: true, min: 0 }, // subtotal + shipping
    method: { type: String, enum: ["delivery", "pickup"], required: true },
    address: { type: addressSchema, default: () => ({}) },
    paymentMethod: { type: String, enum: ["Card", "Apple Pay"] },
    status: {
      type: String,
      enum: ["new", "preparing", "ready", "shipped", "delivered", "cancelled"],
      default: "new",
    },
    paymentStatus: { type: String, enum: ["unpaid", "paid", "refunded"], default: "unpaid" },
  },
  schemaOptions
);

// Checks that need more than one field
orderSchema.pre("validate", function () {
  if (this.method === "delivery") {
    for (const field of ["city", "district", "street", "building"]) {
      if (!this.address?.[field]) {
        this.invalidate(`address.${field}`, `Address ${field} is required for delivery`);
      }
    }
  }

  const expectedSubtotal = (this.items || []).reduce((sum, item) => sum + item.price * item.quantity, 0);
  if (this.subtotal !== expectedSubtotal) {
    this.invalidate("subtotal", `Subtotal must be ${expectedSubtotal} (sum of the items)`);
  }

  const expectedShipping = this.method === "delivery" ? DELIVERY_FEE : 0;
  if (this.shipping !== expectedShipping) {
    this.invalidate("shipping", `Shipping must be ${expectedShipping} for ${this.method}`);
  }

  if (this.total !== this.subtotal + this.shipping) {
    this.invalidate("total", "Total must equal subtotal + shipping");
  }
});

orderSchema.index({ learner: 1, createdAt: -1 });
orderSchema.index({ craftsperson: 1, status: 1 });

export default mongoose.model("Order", orderSchema);

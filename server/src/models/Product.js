import mongoose from "mongoose";
import { schemaOptions } from "./schemaOptions.js";

const productSchema = new mongoose.Schema(
  {
    craftsperson: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    craft: { type: mongoose.Schema.Types.ObjectId, ref: "Craft" },
    name: { type: String, required: [true, "Product name is required"], trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 2000, default: "" },
    price: { type: Number, required: [true, "Price is required"], min: [0.01, "Price must be greater than 0"] },
    stock: {
      type: Number,
      required: [true, "Stock is required"],
      min: [0, "Stock must be 0 or more"],
      validate: { validator: Number.isInteger, message: "Stock must be a whole number" },
    },
    images: [{ type: String }],
    isActive: { type: Boolean, default: true },
  },
  schemaOptions
);

productSchema.index({ craftsperson: 1 });

export default mongoose.model("Product", productSchema);
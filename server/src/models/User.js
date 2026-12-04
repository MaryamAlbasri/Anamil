import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { schemaOptions } from "./schemaOptions.js";

// Extra profile for users with role "craftsperson" (Profile Setup page)
const craftspersonProfileSchema = new mongoose.Schema(
  {
    craft: { type: mongoose.Schema.Types.ObjectId, ref: "Craft" },
    experience: { type: String, trim: true, maxlength: 500 },
    style: { type: String, trim: true, maxlength: 500 },
    teaching: { type: String, trim: true, maxlength: 500 },
    bio: { type: String, trim: true, maxlength: 2000 },
    photos: [{ type: String }],
    image: { type: String, default: "" },
    bg: { type: String, default: "#F6DCCB" }, // card background colour on Browse
    priceFrom: { type: Number, min: 0, default: 0 },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    reviewCount: { type: Number, min: 0, default: 0 },
    verification: {
      status: {
        type: String,
        enum: ["none", "pending", "approved", "rejected"],
        default: "none",
      },
      reason: { type: String, trim: true, default: "" }, // shown if rejected
    },
  },
  { _id: false }
);

const cartItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    quantity: { type: Number, required: true, min: 1, default: 1 },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Name is required"], trim: true, maxlength: 100 },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Email is not valid"],
    },
    // select: false means the password is never returned unless asked for
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      select: false,
    },
    phone: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "" },
    role: {
      type: String,
      enum: ["learner", "craftsperson", "admin"],
      default: "learner",
    },
    status: { type: String, enum: ["active", "suspended"], default: "active" },
    craftspersonProfile: { type: craftspersonProfileSchema, default: undefined },
    cart: { type: [cartItemSchema], default: [] },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
  },
  schemaOptions
);

// Hash the password whenever it is created or changed
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

// Usage: const ok = await user.matchPassword(req.body.password)
// (load the user with .select("+password") first)
userSchema.methods.matchPassword = function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

userSchema.index({ role: 1, "craftspersonProfile.verification.status": 1 });

export default mongoose.model("User", userSchema);
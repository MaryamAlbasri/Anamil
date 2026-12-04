// Seed runner: fills the database with demo data for testing.
//
//   npm run seed          -> deletes ALL data, then inserts the demo data
//   npm run seed:check    -> only checks the demo data against the models (writes nothing)
//
// Each area has its own file, so each person edits only their own:
//   crafts.js, users.js, reports.js         (Maryam)
//   lessons.js                              (Walaa)
//   products.js, bookings.js, orders.js,
//   reviews.js                              (Hawra)
import "dotenv/config";
import mongoose from "mongoose";
import { User, Craft, Lesson, Product, Booking, Order, Review, Report } from "../models/index.js";

import { seedCrafts } from "./crafts.js";
import { seedUsers, DEMO_PASSWORD } from "./users.js";
import { seedLessons } from "./lessons.js";
import { seedProducts } from "./products.js";
import { seedBookings } from "./bookings.js";
import { seedOrders } from "./orders.js";
import { seedReviews } from "./reviews.js";
import { seedReports } from "./reports.js";

const CHECK_ONLY = process.argv.includes("--check");

// create() inserts documents, or only validates them in check mode.
// It runs model hooks, so demo passwords are hashed.
async function create(Model, docs) {
  if (CHECK_ONLY) {
    const built = docs.map((doc) => new Model(doc));
    for (const doc of built) await doc.validate();
    return built;
  }
  return Model.create(docs);
}

async function run() {
  if (process.env.NODE_ENV === "production" && !process.argv.includes("--force")) {
    throw new Error("Refusing to seed in production. Add --force if you really mean it.");
  }

  if (!CHECK_ONLY) {
    await mongoose.connect(process.env.MONGO_URI);
    console.log(`Connected to "${mongoose.connection.name}". Deleting old data...`);
    await Promise.all(
      [User, Craft, Lesson, Product, Booking, Order, Review, Report].map((Model) => Model.deleteMany({}))
    );
  }

  // Order matters: later areas use the ids created by earlier ones
  const ctx = { create };
  ctx.crafts = await seedCrafts(ctx);
  ctx.users = await seedUsers(ctx);
  ctx.lessons = await seedLessons(ctx);
  ctx.products = await seedProducts(ctx);
  ctx.bookings = await seedBookings(ctx);
  ctx.orders = await seedOrders(ctx);
  ctx.reviews = await seedReviews(ctx);
  ctx.reports = await seedReports(ctx);

  console.log(CHECK_ONLY ? "Check passed (nothing written):" : "Seed complete:");
  for (const key of ["crafts", "users", "lessons", "products", "bookings", "orders", "reviews", "reports"]) {
    const value = ctx[key];
    const count = Array.isArray(value) ? value.length : Object.keys(value).length;
    console.log(`  ${key.padEnd(9)} ${count}`);
  }
  if (!CHECK_ONLY) console.log(`Demo password for every account: ${DEMO_PASSWORD}`);
}

run()
  .catch((err) => {
    console.error("Seed failed:", err.message);
    if (err.errors) {
      for (const e of Object.values(err.errors)) console.error(`  - ${e.path}: ${e.message}`);
    }
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());

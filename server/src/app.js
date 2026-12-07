import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";

import { notFound, errorHandler } from "./middleware/errorHandler.js";
import { loginLimiter, forgotPasswordLimiter } from "./middleware/rateLimit.js";

import authRoutes from "./routes/auth.routes.js";
import craftRoutes from "./routes/crafts.routes.js";
import craftspeopleRoutes from "./routes/craftspeople.routes.js";
import lessonRoutes from "./routes/lessons.routes.js";
import lessonDetailRoutes from "./routes/lessonDetails.routes.js";
import bookingRequestRoutes from "./routes/bookingRequests.routes.js";
import bookingRoutes from "./routes/bookings.routes.js";
import reviewRoutes from "./routes/reviews.routes.js";
import productRoutes from "./routes/products.routes.js";
import cartRoutes from "./routes/cart.routes.js";
import orderRoutes from "./routes/orders.routes.js";
import reportRoutes from "./routes/reports.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import aiRoutes from "./routes/ai.routes.js";
import craftspersonDashboardRoutes from "./routes/dashboard/craftsperson.routes.js";
import learnerDashboardRoutes from "./routes/dashboard/learner.routes.js";
import adminDashboardRoutes from "./routes/dashboard/admin.routes.js";

const app = express();

// Render runs the app behind a proxy: trust it so req.ip and HTTPS are read correctly
app.set("trust proxy", 1);

// Middleware
// Security headers (helmet): hides "X-Powered-By: Express", blocks MIME sniffing and
// click-jacking, and sets HSTS for HTTPS. The API only returns JSON, so the defaults fit.
app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));

// Health check: used by us, Postman and Render to confirm the API is up
app.get("/api/health", (req, res) => {
  const dbStates = ["disconnected", "connected", "connecting", "disconnecting"];
  res.status(200).json({
    status: "ok",
    database: dbStates[mongoose.connection.readyState] || "unknown",
    time: new Date().toISOString(),
  });
});

// Routers (owner in brackets)
// Rate limits on the two auth routes that attackers would hammer (Phase 6 security)
app.use("/api/auth/login", loginLimiter);
app.use("/api/auth/forgot-password", forgotPasswordLimiter);
app.use("/api/auth", authRoutes); // Walaa
app.use("/api/crafts", craftRoutes); // Maryam
app.use("/api/craftspeople", craftspeopleRoutes); // Maryam
app.use("/api/lessons", lessonRoutes); // Walaa (must stay before lessonDetailRoutes)
app.use("/api/lessons", lessonDetailRoutes); // Hawra
app.use("/api/booking-requests", bookingRequestRoutes); // Walaa
app.use("/api/bookings", bookingRoutes); // Hawra
app.use("/api/reviews", reviewRoutes); // Hawra
app.use("/api/products", productRoutes); // Hawra
app.use("/api/cart", cartRoutes); // Hawra
app.use("/api/orders", orderRoutes); // Hawra
app.use("/api/reports", reportRoutes); // Maryam
app.use("/api/admin", adminRoutes); // Maryam
app.use("/api/ai", aiRoutes); // Maryam
app.use("/api/dashboard/craftsperson", craftspersonDashboardRoutes); // Walaa
app.use("/api/dashboard/learner", learnerDashboardRoutes); // Hawra
app.use("/api/dashboard/admin", adminDashboardRoutes); // Maryam

// Errors (must be last)
app.use("/api", notFound);
app.use(errorHandler);

export default app;

import express from "express";
import cors from "cors";
import mongoose from "mongoose";

const app = express();

// Middleware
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

// Routers and the error handler are added in Step 4.

export default app;
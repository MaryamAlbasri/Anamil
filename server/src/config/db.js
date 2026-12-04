import mongoose from "mongoose";

// Connects to MongoDB once at startup. Throws if MONGO_URI is missing
// so the server never runs without a database.
export async function connectDB(uri) {
  if (!uri) {
    throw new Error("MONGO_URI is not set. Copy .env.example to .env and fill it in.");
  }

  mongoose.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected");
  });

  await mongoose.connect(uri);
  console.log(`MongoDB connected: database "${mongoose.connection.name}"`);
}
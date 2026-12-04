import "dotenv/config";
import app from "./app.js";
import { connectDB } from "./config/db.js";

const PORT = process.env.PORT || 4000;

try {
  await connectDB(process.env.MONGO_URI);
  app.listen(PORT, () => {
    console.log(`Anamil API running on http://localhost:${PORT}`);
  });
} catch (err) {
  console.error("Failed to start server:", err.message);
  process.exit(1);
}
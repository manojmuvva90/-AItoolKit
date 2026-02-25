import mongoose from "mongoose";

const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 5000; // 5 seconds

export const connectDB = async (): Promise<void> => {
  const mongoURI = process.env.MONGO_URI;

  if (!mongoURI) {
    console.error("MONGO_URI not found in environment variables.");
    process.exit(1);
  }

  let attempts = 0;

  const connectWithRetry = async (): Promise<void> => {
    try {
      await mongoose.connect(mongoURI, {
        autoIndex: process.env.NODE_ENV !== "production",
      });

      console.log(`MongoDB connected: ${mongoose.connection.host}`);

      // Event listeners (useful for monitoring)
      mongoose.connection.on("disconnected", () => {
        console.warn("MongoDB disconnected. Retrying...");
        setTimeout(connectWithRetry, RETRY_DELAY_MS);
      });

      mongoose.connection.on("error", (err) => {
        console.error("MongoDB error:", err.message);
      });
    } catch (error: any) {
      attempts++;
      console.error(
        `MongoDB connection failed (attempt ${attempts}): ${error.message}`
      );

      if (attempts < MAX_RETRIES) {
        console.log(`Retrying in ${RETRY_DELAY_MS / 1000} seconds...`);
        setTimeout(connectWithRetry, RETRY_DELAY_MS);
      } else {
        console.error("Max retries reached. Exiting...");
        process.exit(1);
      }
    }
  };

  await connectWithRetry();
};

process.on("SIGINT", async () => {
  await mongoose.connection.close();
  console.log("🧹 MongoDB connection closed due to app termination.");
  process.exit(0);
});

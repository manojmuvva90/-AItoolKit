"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectDB = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 5000; // 5 seconds
const connectDB = async () => {
    const mongoURI = process.env.MONGO_URI;
    if (!mongoURI) {
        console.error("MONGO_URI not found in environment variables.");
        process.exit(1);
    }
    let attempts = 0;
    const connectWithRetry = async () => {
        try {
            await mongoose_1.default.connect(mongoURI, {
                autoIndex: process.env.NODE_ENV !== "production",
            });
            console.log(`MongoDB connected: ${mongoose_1.default.connection.host}`);
            // Event listeners (useful for monitoring)
            mongoose_1.default.connection.on("disconnected", () => {
                console.warn("MongoDB disconnected. Retrying...");
                setTimeout(connectWithRetry, RETRY_DELAY_MS);
            });
            mongoose_1.default.connection.on("error", (err) => {
                console.error("MongoDB error:", err.message);
            });
        }
        catch (error) {
            attempts++;
            console.error(`MongoDB connection failed (attempt ${attempts}): ${error.message}`);
            if (attempts < MAX_RETRIES) {
                console.log(`Retrying in ${RETRY_DELAY_MS / 1000} seconds...`);
                setTimeout(connectWithRetry, RETRY_DELAY_MS);
            }
            else {
                console.error("Max retries reached. Exiting...");
                process.exit(1);
            }
        }
    };
    await connectWithRetry();
};
exports.connectDB = connectDB;
process.on("SIGINT", async () => {
    await mongoose_1.default.connection.close();
    console.log("🧹 MongoDB connection closed due to app termination.");
    process.exit(0);
});

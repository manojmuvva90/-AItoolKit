import "dotenv/config";
import express, { Application, Request, Response, NextFunction } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import morgan from "morgan";
import path from "path";
import { connectDB } from "./db";

// Routes
import authRoutes from "./routes/auth";
import toolRoutes from "./routes/tools";
import storyRoutes from "./routes/stories";
import userRoutes from "./routes/users";

const app: Application = express();
const PORT = process.env.PORT || 4000;

// Helmet must run before other middleware
app.use(helmet());

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    credentials: true,
  }),
);

app.use(cookieParser());

// P2-6: Reduced from 10mb — text-only API doesn't need it
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// Logging
app.use(morgan("dev"));

// Serve uploaded files publicly
// Allow frontend (5173) to load images from backend (4000)
app.use("/uploads", (req, res, next) => {
  // If you want to lock this down, use your env var origin instead of "*"
  res.setHeader(
    "Access-Control-Allow-Origin",
    process.env.CORS_ORIGIN || "http://localhost:5173",
  );
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  next();
});

app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

// P2-7: General rate limit (generous for normal use)
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  message: "Too many requests, please try again later.",
});
app.use(generalLimiter);

// P2-7: Strict auth rate limit (brute-force protection)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: "Too many login attempts. Please try again later.",
});

app.get("/", (_req: Request, res: Response) => {
  res.send("AI Tools Backend API is running...");
});

app.get("/healthz", (_req, res) => {
  res.status(200).json({ status: "ok", time: new Date().toISOString() });
});

app.use("/api/auth", authLimiter, authRoutes); // Stricter limit on auth
app.use("/api/tools", toolRoutes);
app.use("/api/stories", storyRoutes);
app.use("/api/users", userRoutes);

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error("Error:", err.message);
  res.status(500).json({ message: "Internal Server Error" });
});

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("DB connection failed:", err.message);
    process.exit(1);
  });

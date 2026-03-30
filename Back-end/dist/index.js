"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const helmet_1 = __importDefault(require("helmet"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const morgan_1 = __importDefault(require("morgan"));
const path_1 = __importDefault(require("path"));
const db_1 = require("./db");
// Routes
const auth_1 = __importDefault(require("./routes/auth"));
const tools_1 = __importDefault(require("./routes/tools"));
const stories_1 = __importDefault(require("./routes/stories"));
const users_1 = __importDefault(require("./routes/users"));
const app = (0, express_1.default)();
const PORT = process.env.PORT || 4000;
// Helmet must run before other middleware
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    credentials: true,
}));
app.use((0, cookie_parser_1.default)());
// P2-6: Reduced from 10mb — text-only API doesn't need it
app.use(express_1.default.json({ limit: "1mb" }));
app.use(express_1.default.urlencoded({ extended: true }));
// Logging
app.use((0, morgan_1.default)("dev"));
// Serve uploaded files publicly
// Allow frontend (5173) to load images from backend (4000)
app.use("/uploads", (req, res, next) => {
    // If you want to lock this down, use your env var origin instead of "*"
    res.setHeader("Access-Control-Allow-Origin", process.env.CORS_ORIGIN || "http://localhost:5173");
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    next();
});
app.use("/uploads", express_1.default.static(path_1.default.join(process.cwd(), "uploads")));
// P2-7: General rate limit (generous for normal use)
const generalLimiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000,
    max: 300,
    message: "Too many requests, please try again later.",
});
app.use(generalLimiter);
// P2-7: Strict auth rate limit (brute-force protection)
const authLimiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000,
    max: 15,
    message: "Too many login attempts. Please try again later.",
});
app.get("/", (_req, res) => {
    res.send("AI Tools Backend API is running...");
});
app.get("/healthz", (_req, res) => {
    res.status(200).json({ status: "ok", time: new Date().toISOString() });
});
app.use("/api/auth", authLimiter, auth_1.default); // Stricter limit on auth
app.use("/api/tools", tools_1.default);
app.use("/api/stories", stories_1.default);
app.use("/api/users", users_1.default);
app.use((err, _req, res, _next) => {
    console.error("Error:", err.message);
    res.status(500).json({ message: "Internal Server Error" });
});
(0, db_1.connectDB)()
    .then(() => {
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
})
    .catch((err) => {
    console.error("DB connection failed:", err.message);
    process.exit(1);
});

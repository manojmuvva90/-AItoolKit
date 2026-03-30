"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authMiddleware = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const User_1 = __importDefault(require("../models/User"));
// P0-1: Fail hard at startup if JWT_SECRET is missing
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
    console.error("FATAL: JWT_SECRET environment variable is not set.");
    process.exit(1);
}
const authMiddleware = async (req, res, next) => {
    try {
        const headerToken = req.headers.authorization?.startsWith("Bearer ")
            ? req.headers.authorization.split(" ")[1]
            : null;
        const cookieToken = req.cookies?.token || null;
        const token = cookieToken || headerToken;
        if (!token) {
            return res.status(401).json({ message: "Not authenticated." });
        }
        const decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
        req.userId = decoded.userId || decoded.id;
        req.userRole = decoded.role;
        if (!req.userId) {
            return res.status(401).json({ message: "Invalid token payload." });
        }
        // Enforce suspended status globally
        const user = await User_1.default.findById(req.userId).select("status role");
        if (!user) {
            return res.status(401).json({ message: "User not found." });
        }
        if (user.status === "suspended") {
            return res.status(403).json({
                message: "Your account is suspended. Please contact an administrator.",
            });
        }
        // Keep role in sync with DB (prevents stale tokens)
        req.userRole = user.role;
        return next();
    }
    catch (err) {
        return res.status(401).json({ message: "Invalid or expired token." });
    }
};
exports.authMiddleware = authMiddleware;

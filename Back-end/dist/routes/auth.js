"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const zod_1 = require("zod");
const User_1 = __importDefault(require("../models/User"));
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
// P0-1 + P1-4: Read at startup, crash if missing
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
    console.error("FATAL: JWT_SECRET environment variable is not set.");
    process.exit(1);
}
const TOKEN_EXPIRY = "7d";
// P0-3: Shared cookie config so clearCookie matches setCookie
const cookieOptions = (isProduction) => ({
    httpOnly: true,
    secure: isProduction,
    sameSite: (isProduction ? "none" : "lax"),
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
});
// P0-5: Removed "staff" and "faculty" from register schema.
// Users can only self-register as "student".
const registerSchema = zod_1.z.object({
    name: zod_1.z.string().min(2, "Name must be at least 2 characters."),
    email: zod_1.z.string().email("Invalid email."),
    password: zod_1.z.string().min(6, "Password must be at least 6 characters."),
});
const loginSchema = zod_1.z.object({
    email: zod_1.z.string().email("Invalid email."),
    password: zod_1.z.string().min(6, "Password must be at least 6 characters."),
});
// ---------- Register ----------
router.post("/register", async (req, res) => {
    try {
        const parsed = registerSchema.parse(req.body);
        const { name, email, password } = parsed;
        const existingUser = await User_1.default.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: "User already exists." });
        }
        const hashedPassword = await bcryptjs_1.default.hash(password, 12);
        const user = new User_1.default({
            name,
            email,
            password: hashedPassword,
            role: "student", // P0-5: Always student on self-registration
        });
        await user.save();
        res.status(201).json({ message: "Registration successful!" });
    }
    catch (error) {
        if (error.name === "ZodError") {
            return res.status(400).json({ message: error.errors[0].message });
        }
        console.error("Registration error:", error);
        res.status(500).json({ message: "Server error during registration." });
    }
});
// ---------- Login (SINGLE handler — merged from duplicates) ----------
// P0-2 + P1-1: Suspended check is here in the only login handler.
router.post("/login", async (req, res) => {
    try {
        const parsed = loginSchema.parse(req.body);
        const { email, password } = parsed;
        const user = (await User_1.default.findOne({ email }));
        if (!user) {
            return res.status(400).json({ message: "Invalid credentials." });
        }
        // P0-2: Block suspended users at login
        if (user.status === "suspended") {
            return res.status(403).json({
                message: "Your account is suspended. Please contact an administrator.",
            });
        }
        const isMatch = await bcryptjs_1.default.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: "Invalid credentials." });
        }
        const token = jsonwebtoken_1.default.sign({ userId: user._id, role: user.role }, JWT_SECRET, {
            expiresIn: TOKEN_EXPIRY,
        });
        const isProduction = process.env.NODE_ENV === "production";
        res.cookie("token", token, cookieOptions(isProduction));
        return res.status(200).json({
            message: "Login successful",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        });
    }
    catch (error) {
        if (error.name === "ZodError") {
            return res.status(400).json({ message: error.errors[0].message });
        }
        console.error("Login error:", error);
        return res.status(500).json({ message: "Server error during login." });
    }
});
// ---------- Logout ----------
// P0-3: clearCookie now uses matching options
router.post("/logout", (_req, res) => {
    const isProduction = process.env.NODE_ENV === "production";
    res.clearCookie("token", {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax",
        path: "/",
    });
    res.status(200).json({ message: "Logout successful." });
});
// ---------- Get current user ----------
router.get("/me", auth_1.authMiddleware, async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({ message: "Not authenticated." });
        }
        const user = await User_1.default.findById(req.userId).select("-password");
        if (!user) {
            return res.status(404).json({ message: "User not found." });
        }
        if (user.status === "suspended") {
            return res.status(403).json({
                message: "Your account is suspended. Please contact an administrator.",
            });
        }
        return res.json({ user });
    }
    catch (err) {
        console.error("Auth check failed:", err);
        return res.status(401).json({ message: "Invalid or expired token." });
    }
});
exports.default = router;

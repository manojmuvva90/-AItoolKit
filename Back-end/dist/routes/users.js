"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const User_1 = __importDefault(require("../models/User"));
const auth_1 = require("../middleware/auth");
const role_1 = require("../middleware/role");
const uploads_1 = require("../middleware/uploads");
const router = (0, express_1.Router)();
const adminGuard = [
    auth_1.authMiddleware,
    (0, role_1.requireRole)("staff", "faculty", "admin", "superadmin"),
];
// P1-5: Escape special regex characters in user input
function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
// Upload profile image (logged-in users)
router.post("/profile-image", auth_1.authMiddleware, uploads_1.uploadProfileImage.single("profileImage"), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "No file uploaded." });
        }
        if (!req.userId) {
            return res.status(401).json({ message: "Unauthorized." });
        }
        // Make a full URL so the frontend can load it easily
        const baseUrl = `${req.protocol}://${req.get("host")}`;
        const imageUrl = `${baseUrl}/uploads/${req.file.filename}`;
        const updatedUser = await User_1.default.findByIdAndUpdate(req.userId, { profileImage: imageUrl }, { new: true }).select("-password");
        return res
            .status(200)
            .json({ message: "Profile image updated.", user: updatedUser });
    }
    catch (err) {
        console.error("Error uploading profile image:", err);
        return res.status(500).json({ message: err.message || "Upload failed." });
    }
});
// GET /api/users — Optional: ?q=searchTerm
router.get("/", ...adminGuard, async (req, res) => {
    try {
        const q = req.query.q?.trim();
        const filter = q
            ? {
                $or: [
                    { name: { $regex: escapeRegex(q), $options: "i" } },
                    { email: { $regex: escapeRegex(q), $options: "i" } },
                    { role: { $regex: escapeRegex(q), $options: "i" } },
                    { status: { $regex: escapeRegex(q), $options: "i" } },
                ],
            }
            : {};
        const users = await User_1.default.find(filter)
            .select("-password")
            .sort({ createdAt: -1 });
        res.status(200).json({ users });
    }
    catch (err) {
        console.error("Error fetching users:", err);
        res.status(500).json({ message: "Failed to fetch users." });
    }
});
const updateUserSchema = zod_1.z.object({
    role: zod_1.z
        .enum(["student", "staff", "faculty", "admin", "superadmin"])
        .optional(),
    status: zod_1.z.enum(["active", "suspended"]).optional(),
});
// PATCH /api/users/:id
router.patch("/:id", ...adminGuard, async (req, res) => {
    try {
        const parsed = updateUserSchema.parse(req.body);
        if (!parsed.role && !parsed.status) {
            return res.status(400).json({ message: "Nothing to update." });
        }
        // Prevent admins from suspending themselves
        if (req.userId &&
            req.userId === req.params.id &&
            parsed.status === "suspended") {
            return res
                .status(400)
                .json({ message: "You cannot suspend your own account." });
        }
        const updated = await User_1.default.findByIdAndUpdate(req.params.id, { $set: parsed }, { new: true }).select("-password");
        if (!updated) {
            return res.status(404).json({ message: "User not found." });
        }
        res.status(200).json({ message: "User updated.", user: updated });
    }
    catch (error) {
        if (error?.name === "ZodError") {
            return res.status(400).json({ message: error.errors[0].message });
        }
        console.error("Error updating user:", error);
        res.status(500).json({ message: "Failed to update user." });
    }
});
// DELETE /api/users/:id
router.delete("/:id", ...adminGuard, async (req, res) => {
    try {
        if (req.userId && req.userId === req.params.id) {
            return res
                .status(400)
                .json({ message: "You cannot delete your own account." });
        }
        const deleted = await User_1.default.findByIdAndDelete(req.params.id);
        if (!deleted)
            return res.status(404).json({ message: "User not found." });
        res.status(200).json({ message: "User deleted." });
    }
    catch (err) {
        console.error("Error deleting user:", err);
        res.status(500).json({ message: "Failed to delete user." });
    }
});
exports.default = router;

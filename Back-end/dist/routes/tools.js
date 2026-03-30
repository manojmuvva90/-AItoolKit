"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const zod_1 = require("zod");
const Tools_1 = __importDefault(require("../models/Tools"));
const auth_1 = require("../middleware/auth");
const role_1 = require("../middleware/role");
const router = express_1.default.Router();
const adminRoles = (0, role_1.requireRole)("staff", "faculty", "admin", "superadmin");
// Create uploads folder if it does not exist
const uploadsDir = path_1.default.join(process.cwd(), "uploads");
if (!fs_1.default.existsSync(uploadsDir)) {
    fs_1.default.mkdirSync(uploadsDir, { recursive: true });
}
const storage = multer_1.default.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (_req, file, cb) => {
        const uniqueName = `${Date.now()}-${file.originalname.replace(/\s+/g, "-")}`;
        cb(null, uniqueName);
    },
});
const upload = (0, multer_1.default)({ storage });
// ---------- Zod schemas ----------
const toolCreateSchema = zod_1.z.object({
    title: zod_1.z.string().trim().min(1, "Title is required."),
    description: zod_1.z.string().trim().min(1, "Description is required."),
    toolURL: zod_1.z
        .string()
        .trim()
        .min(1, "Tool URL is required.")
        .refine((v) => /^https?:\/\/.+/i.test(v), {
        message: "Tool URL must start with http:// or https://",
    }),
    keyWords: zod_1.z.string().trim().optional(),
    aiToolUsed: zod_1.z.string().trim().optional(),
    category: zod_1.z.string().trim().optional(),
    primaryUser: zod_1.z.string().trim().optional(),
    exampleInput: zod_1.z.string().trim().optional(),
    exampleOutput: zod_1.z.string().trim().optional(),
    strengths: zod_1.z.string().trim().optional(),
    weaknesses: zod_1.z.string().trim().optional(),
    otherComments: zod_1.z.string().trim().optional(),
});
const toolUpdateSchema = zod_1.z.object({
    title: zod_1.z.string().trim().min(1).optional(),
    description: zod_1.z.string().trim().min(1).optional(),
    toolURL: zod_1.z
        .string()
        .trim()
        .min(1)
        .optional()
        .refine((v) => !v || /^https?:\/\/.+/i.test(v), {
        message: "Tool URL must start with http:// or https://",
    }),
    keyWords: zod_1.z.string().trim().optional(),
    aiToolUsed: zod_1.z.string().trim().optional(),
    category: zod_1.z.string().trim().optional(),
    primaryUser: zod_1.z.string().trim().optional(),
    exampleInput: zod_1.z.string().trim().optional(),
    exampleOutput: zod_1.z.string().trim().optional(),
    strengths: zod_1.z.string().trim().optional(),
    weaknesses: zod_1.z.string().trim().optional(),
    otherComments: zod_1.z.string().trim().optional(),
});
const adminToolUpdateSchema = toolUpdateSchema.extend({
    status: zod_1.z.enum(["pending", "approved", "rejected"]).optional(),
});
// ---------- Public ----------
router.get("/", async (_req, res) => {
    try {
        const tools = await Tools_1.default.find({ status: "approved" }).sort({
            createdAt: -1,
        });
        return res.status(200).json(tools);
    }
    catch (err) {
        console.error("Error fetching tools:", err);
        return res.status(500).json({ message: "Failed to fetch tools" });
    }
});
// ---------- Authenticated user routes ----------
router.post("/", auth_1.authMiddleware, upload.single("image"), async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({ message: "Not authenticated." });
        }
        const parsed = toolCreateSchema.safeParse(req.body);
        if (!parsed.success) {
            return res
                .status(400)
                .json({ message: parsed.error.issues[0].message });
        }
        const tool = new Tools_1.default({
            ...parsed.data,
            submittedBy: req.userId,
            status: "pending",
            image: req.file ? req.file.filename : "",
        });
        await tool.save();
        return res.status(201).json({
            message: "Tool submitted successfully (pending approval).",
            tool,
        });
    }
    catch (err) {
        console.error("Error submitting tool:", err);
        return res.status(500).json({ message: "Failed to submit tool" });
    }
});
router.get("/mine", auth_1.authMiddleware, async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({ message: "Not authenticated." });
        }
        const myTools = await Tools_1.default.find({ submittedBy: req.userId }).sort({
            createdAt: -1,
        });
        return res.status(200).json(myTools);
    }
    catch (err) {
        console.error("Error fetching my submissions:", err);
        return res.status(500).json({ message: "Failed to load submissions." });
    }
});
router.patch("/:id", auth_1.authMiddleware, upload.none(), async (req, res) => {
    try {
        if (!req.userId)
            return res.status(401).json({ message: "Not authenticated." });
        const parsed = toolUpdateSchema.safeParse(req.body);
        if (!parsed.success) {
            return res
                .status(400)
                .json({ message: parsed.error.issues[0].message });
        }
        if (Object.keys(parsed.data).length === 0) {
            return res.status(400).json({ message: "Nothing to update." });
        }
        const tool = await Tools_1.default.findById(req.params.id);
        if (!tool)
            return res.status(404).json({ message: "Tool not found." });
        if (tool.submittedBy.toString() !== req.userId) {
            return res.status(403).json({ message: "Not authorized." });
        }
        if (tool.status !== "pending") {
            return res.status(400).json({
                message: "Only pending submissions can be edited.",
            });
        }
        Object.assign(tool, parsed.data);
        await tool.save();
        return res.status(200).json({ message: "Updated.", tool });
    }
    catch (err) {
        console.error("Error updating tool:", err);
        return res.status(500).json({ message: "Failed to update tool." });
    }
});
router.patch("/:id/admin", auth_1.authMiddleware, adminRoles, upload.none(), async (req, res) => {
    try {
        const parsed = adminToolUpdateSchema.safeParse(req.body);
        if (!parsed.success) {
            return res
                .status(400)
                .json({ message: parsed.error.issues[0].message });
        }
        const tool = await Tools_1.default.findById(req.params.id);
        if (!tool)
            return res.status(404).json({ message: "Tool not found." });
        Object.assign(tool, parsed.data);
        await tool.save();
        const populated = await Tools_1.default.findById(tool._id).populate("submittedBy", "name email role");
        return res.status(200).json({ message: "Updated.", tool: populated });
    }
    catch (err) {
        console.error("Error admin-updating tool:", err);
        return res.status(500).json({ message: "Failed to update tool." });
    }
});
router.delete("/:id/user", auth_1.authMiddleware, async (req, res) => {
    try {
        if (!req.userId)
            return res.status(401).json({ message: "Not authenticated." });
        const tool = await Tools_1.default.findById(req.params.id);
        if (!tool)
            return res.status(404).json({ message: "Tool not found." });
        if (tool.submittedBy.toString() !== req.userId) {
            return res.status(403).json({ message: "Not authorized." });
        }
        if (tool.status !== "pending") {
            return res.status(400).json({
                message: "Only pending submissions can be deleted.",
            });
        }
        await Tools_1.default.findByIdAndDelete(req.params.id);
        return res.status(200).json({ message: "Deleted." });
    }
    catch (err) {
        console.error("Error deleting tool:", err);
        return res.status(500).json({ message: "Failed to delete tool." });
    }
});
// ---------- Admin routes ----------
router.get("/all", auth_1.authMiddleware, adminRoles, async (_req, res) => {
    try {
        const tools = await Tools_1.default.find()
            .populate("submittedBy", "name email role")
            .sort({ createdAt: -1 });
        return res.status(200).json(tools);
    }
    catch (err) {
        console.error("Error fetching all tools:", err);
        return res.status(500).json({ message: "Failed to fetch tools" });
    }
});
router.get("/pending", auth_1.authMiddleware, adminRoles, async (_req, res) => {
    try {
        const tools = await Tools_1.default.find({ status: "pending" })
            .populate("submittedBy", "name email role")
            .sort({ createdAt: -1 });
        return res.status(200).json(tools);
    }
    catch (err) {
        console.error("Error fetching pending tools:", err);
        return res.status(500).json({ message: "Failed to fetch pending tools" });
    }
});
router.get("/rejected", auth_1.authMiddleware, adminRoles, async (_req, res) => {
    try {
        const tools = await Tools_1.default.find({ status: "rejected" })
            .populate("submittedBy", "name email role")
            .sort({ createdAt: -1 });
        return res.status(200).json(tools);
    }
    catch (err) {
        console.error("Error fetching rejected tools:", err);
        return res
            .status(500)
            .json({ message: "Failed to fetch rejected tools" });
    }
});
router.patch("/:id/approve", auth_1.authMiddleware, adminRoles, async (req, res) => {
    try {
        const updated = await Tools_1.default.findByIdAndUpdate(req.params.id, { status: "approved" }, { new: true });
        if (!updated)
            return res.status(404).json({ message: "Tool not found." });
        return res.status(200).json({ message: "Tool approved.", tool: updated });
    }
    catch (err) {
        console.error("Error approving tool:", err);
        return res.status(500).json({ message: "Failed to approve tool" });
    }
});
router.patch("/:id/reject", auth_1.authMiddleware, adminRoles, async (req, res) => {
    try {
        const updated = await Tools_1.default.findByIdAndUpdate(req.params.id, { status: "rejected" }, { new: true });
        if (!updated)
            return res.status(404).json({ message: "Tool not found." });
        return res.status(200).json({ message: "Tool rejected.", tool: updated });
    }
    catch (err) {
        console.error("Error rejecting tool:", err);
        return res.status(500).json({ message: "Failed to reject tool" });
    }
});
router.delete("/:id", auth_1.authMiddleware, adminRoles, async (req, res) => {
    try {
        const deleted = await Tools_1.default.findByIdAndDelete(req.params.id);
        if (!deleted)
            return res.status(404).json({ message: "Tool not found." });
        return res.status(200).json({ message: "Tool deleted." });
    }
    catch (err) {
        console.error("Error deleting tool:", err);
        return res.status(500).json({ message: "Failed to delete tool" });
    }
});
exports.default = router;

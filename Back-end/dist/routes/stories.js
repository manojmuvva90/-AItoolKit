"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const mongoose_1 = __importDefault(require("mongoose"));
const Story_1 = __importDefault(require("../models/Story"));
const auth_1 = require("../middleware/auth");
const constants_1 = require("../utils/constants");
const router = (0, express_1.Router)();
// ---------- Zod schemas ----------
const storyCreateSchema = zod_1.z.object({
    title: zod_1.z.string().trim().min(1, "Title is required."),
    content: zod_1.z.string().trim().min(1, "Content is required."),
    imageUrl: zod_1.z
        .string()
        .trim()
        .optional()
        .refine((v) => !v || /^https?:\/\/.+/i.test(v), {
        message: "Image URL must start with http:// or https://",
    }),
    videoUrl: zod_1.z
        .string()
        .trim()
        .optional()
        .refine((v) => !v || /^https?:\/\/.+/i.test(v), {
        message: "Video URL must start with http:// or https://",
    }),
});
const commentCreateSchema = zod_1.z.object({
    text: zod_1.z.string().trim().min(1, "Comment cannot be empty."),
});
// Get all stories
router.get("/", async (_, res) => {
    try {
        const stories = await Story_1.default.find()
            .populate("author", "name email role")
            .sort({ createdAt: -1 });
        return res.status(200).json(stories);
    }
    catch (err) {
        return res.status(500).json({ message: "Error fetching stories" });
    }
});
// Post new story (protected)
router.post("/", auth_1.authMiddleware, async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({ message: "Not authenticated." });
        }
        const parsed = storyCreateSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ message: parsed.error.issues[0].message });
        }
        const story = await Story_1.default.create({
            ...parsed.data,
            author: new mongoose_1.default.Types.ObjectId(req.userId),
        });
        const populated = await Story_1.default.findById(story._id).populate("author", "name email role");
        return res.status(201).json(populated);
    }
    catch (err) {
        return res.status(500).json({ message: "Error creating story" });
    }
});
// Delete a story (ONLY owner OR admin/superadmin)
router.delete("/:id", auth_1.authMiddleware, async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({ message: "Not authenticated." });
        }
        const story = await Story_1.default.findById(req.params.id);
        if (!story)
            return res.status(404).json({ message: "Story not found" });
        const isOwner = story.author?.toString() === req.userId.toString();
        // ONLY allow admin/superadmin (not staff/faculty)
        const isAdmin = req.userRole === "admin" || req.userRole === "superadmin";
        if (!isOwner && !isAdmin) {
            return res
                .status(403)
                .json({ message: "Not authorized to delete this story" });
        }
        await story.deleteOne();
        return res.status(200).json({ message: "Story deleted." });
    }
    catch (err) {
        return res.status(500).json({ message: "Error deleting story" });
    }
});
// Add comment
router.post("/:id/comments", auth_1.authMiddleware, async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({ message: "Not authenticated." });
        }
        const parsed = commentCreateSchema.safeParse(req.body);
        if (!parsed.success) {
            return res
                .status(400)
                .json({ message: parsed.error.issues[0].message });
        }
        const story = await Story_1.default.findById(req.params.id);
        if (!story)
            return res.status(404).json({ message: "Story not found" });
        story.comments.push({
            text: parsed.data.text,
            author: new mongoose_1.default.Types.ObjectId(req.userId),
        });
        await story.save();
        const updated = await Story_1.default.findById(req.params.id).populate("author", "name email role");
        return res.status(200).json(updated);
    }
    catch (err) {
        return res.status(500).json({ message: "Error adding comment" });
    }
});
// Delete comment (owner OR moderator)
router.delete("/:storyId/comments/:commentId", auth_1.authMiddleware, async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({ message: "Not authenticated." });
        }
        const { storyId, commentId } = req.params;
        const story = await Story_1.default.findById(storyId);
        if (!story)
            return res.status(404).json({ message: "Story not found" });
        const comment = story.comments.id(commentId);
        if (!comment)
            return res.status(404).json({ message: "Comment not found" });
        const isOwner = comment.author?.toString() === req.userId.toString();
        const isModerator = constants_1.MODERATOR_ROLES.includes(req.userRole ?? "");
        if (!isOwner && !isModerator) {
            return res
                .status(403)
                .json({ message: "Not authorized to delete this comment" });
        }
        comment.deleteOne();
        await story.save();
        const updated = await Story_1.default.findById(storyId).populate("author", "name email role");
        return res.status(200).json(updated);
    }
    catch (err) {
        return res.status(500).json({ message: "Error deleting comment" });
    }
});
exports.default = router;

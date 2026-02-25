import { Router, Request, Response } from "express";
import { z } from "zod";
import mongoose from "mongoose";
import Story from "../models/Story";
import { authMiddleware } from "../middleware/auth";

const router = Router();

// --------------------
// Zod schemas
// --------------------
const storyCreateSchema = z.object({
  title: z.string().trim().min(1, "Title is required."),
  content: z.string().trim().min(1, "Content is required."),
  imageUrl: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || /^https?:\/\/.+/i.test(v), {
      message: "Image URL must start with http:// or https://",
    }),
  videoUrl: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || /^https?:\/\/.+/i.test(v), {
      message: "Video URL must start with http:// or https://",
    }),
});

const commentCreateSchema = z.object({
  text: z.string().trim().min(1, "Comment cannot be empty."),
});

// Get all stories
router.get("/", async (_: Request, res: Response) => {
  try {
    const stories = await Story.find()
      .populate("author", "name email role")
      .sort({ createdAt: -1 });

    return res.status(200).json(stories);
  } catch (err) {
    return res.status(500).json({ message: "Error fetching stories" });
  }
});

// Post new story (protected)
router.post("/", authMiddleware, async (req: Request, res: Response) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ message: "Not authenticated." });
    }

    const parsed = storyCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0].message });
    }

    const story = await Story.create({
      ...parsed.data,
      author: new mongoose.Types.ObjectId(req.userId),
    });

    const populated = await Story.findById(story._id).populate(
      "author",
      "name email role",
    );

    return res.status(201).json(populated);
  } catch (err) {
    return res.status(500).json({ message: "Error creating story" });
  }
});

// Add comment
router.post(
  "/:id/comments",
  authMiddleware,
  async (req: Request, res: Response) => {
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

      const story = await Story.findById(req.params.id);
      if (!story) return res.status(404).json({ message: "Story not found" });

      // TS fix: author should be ObjectId; push type can be strict in TS
      story.comments.push({
        text: parsed.data.text,
        author: new mongoose.Types.ObjectId(req.userId),
      } as any);

      await story.save();

      const updated = await Story.findById(req.params.id).populate(
        "author",
        "name email role",
      );

      return res.status(200).json(updated);
    } catch (err) {
      return res.status(500).json({ message: "Error adding comment" });
    }
  },
);

// Delete a comment (owner only)
router.delete(
  "/:storyId/comments/:commentId",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      if (!req.userId) {
        return res.status(401).json({ message: "Not authenticated." });
      }

      const { storyId, commentId } = req.params;

      const story = await Story.findById(storyId);
      if (!story) return res.status(404).json({ message: "Story not found" });

      // TS fix: comments.id() is a mongoose DocumentArray method
      const comment = (story.comments as any).id(commentId);
      if (!comment)
        return res.status(404).json({ message: "Comment not found" });

      const isOwner = comment.author?.toString() === req.userId.toString();
      if (!isOwner) {
        return res
          .status(403)
          .json({ message: "Not authorized to delete this comment" });
      }

      comment.deleteOne();
      await story.save();

      const updated = await Story.findById(storyId).populate(
        "author",
        "name email role",
      );

      return res.status(200).json(updated);
    } catch (err) {
      return res.status(500).json({ message: "Error deleting comment" });
    }
  },
);

// Delete a comment (owner OR moderator)
router.delete(
  "/:storyId/comments/:commentId",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      if (!req.userId) {
        return res.status(401).json({ message: "Not authenticated." });
      }

      const { storyId, commentId } = req.params;

      const story = await Story.findById(storyId);
      if (!story) return res.status(404).json({ message: "Story not found" });

      // TS fix: comments.id() is a mongoose DocumentArray method
      const comment = (story.comments as any).id(commentId);
      if (!comment)
        return res.status(404).json({ message: "Comment not found" });

      const isOwner = comment.author?.toString() === req.userId.toString();

      const isModerator =
        req.userRole === "staff" ||
        req.userRole === "faculty" ||
        req.userRole === "admin" ||
        req.userRole === "superadmin";

      if (!isOwner && !isModerator) {
        return res
          .status(403)
          .json({ message: "Not authorized to delete this comment" });
      }

      comment.deleteOne();
      await story.save();

      const updated = await Story.findById(storyId).populate(
        "author",
        "name email role",
      );

      return res.status(200).json(updated);
    } catch (err) {
      return res.status(500).json({ message: "Error deleting comment" });
    }
  },
);

export default router;

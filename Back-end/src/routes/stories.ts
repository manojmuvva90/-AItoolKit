import { Router, Request, Response } from "express";
import { z } from "zod";
import mongoose from "mongoose";
import multer from "multer";
import Story from "../models/Story";
import { authMiddleware } from "../middleware/auth";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB per file
});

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
  hashtags: z.string().trim().optional(),
});

const commentCreateSchema = z.object({
  text: z.string().trim().min(1, "Comment cannot be empty."),
});

// Helper: parse hashtags from comma-separated string
function parseHashtags(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((tag) => tag.trim().replace(/^#/, "").toLowerCase())
    .filter((tag) => tag.length > 0);
}

// Get all stories (optionally filter by hashtag)
router.get("/", async (req: Request, res: Response) => {
  try {
    const { hashtag } = req.query;

    let filter: Record<string, unknown> = {};
    if (hashtag && typeof hashtag === "string") {
      filter = { hashtags: hashtag.toLowerCase().replace(/^#/, "") };
    }

    const stories = await Story.find(filter)
      .populate("author", "name email role")
      .sort({ createdAt: -1 });

    return res.status(200).json(stories);
  } catch (err) {
    return res.status(500).json({ message: "Error fetching stories" });
  }
});

// Get all unique hashtags
router.get("/hashtags", async (_req: Request, res: Response) => {
  try {
    const hashtags = await Story.distinct("hashtags");
    return res.status(200).json(hashtags.sort());
  } catch (err) {
    return res.status(500).json({ message: "Error fetching hashtags" });
  }
});

// Post new story (protected) — supports file uploads
router.post(
  "/",
  authMiddleware,
  upload.fields([
    { name: "imageFile", maxCount: 1 },
    { name: "videoFile", maxCount: 1 },
  ]),
  async (req: Request, res: Response) => {
    try {
      if (!req.userId) {
        return res.status(401).json({ message: "Not authenticated." });
      }

      const parsed = storyCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res
          .status(400)
          .json({ message: parsed.error.issues[0].message });
      }

      const files = req.files as
        | { [fieldname: string]: Express.Multer.File[] }
        | undefined;

      // Build image data from uploaded file
      let imageData: string | undefined;
      if (files?.imageFile?.[0]) {
        const file = files.imageFile[0];
        imageData = `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;
      }

      // Build video data from uploaded file
      let videoData: string | undefined;
      if (files?.videoFile?.[0]) {
        const file = files.videoFile[0];
        videoData = `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;
      }

      const hashtags = parseHashtags(parsed.data.hashtags);

      const story = await Story.create({
        title: parsed.data.title,
        content: parsed.data.content,
        imageUrl: parsed.data.imageUrl || undefined,
        videoUrl: parsed.data.videoUrl || undefined,
        imageData,
        videoData,
        hashtags,
        author: new mongoose.Types.ObjectId(req.userId),
      });

      const populated = await Story.findById(story._id).populate(
        "author",
        "name email role",
      );

      return res.status(201).json(populated);
    } catch (err) {
      console.error("Error creating story:", err);
      return res.status(500).json({ message: "Error creating story" });
    }
  },
);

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

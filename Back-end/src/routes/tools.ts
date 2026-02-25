import express, { Request, Response } from "express";
import multer from "multer";
import { z } from "zod";
import Tool from "../models/Tools";
import { authMiddleware } from "../middleware/auth";
import { requireRole } from "../middleware/role";

const upload = multer();
const router = express.Router();
const adminRoles = requireRole("staff", "faculty", "admin", "superadmin");

// --------------------
// Zod schemas
// --------------------
const toolCreateSchema = z.object({
  title: z.string().trim().min(1, "Title is required."),
  description: z.string().trim().min(1, "Description is required."),
  toolURL: z
    .string()
    .trim()
    .min(1, "Tool URL is required.")
    .refine((v) => /^https?:\/\/.+/i.test(v), {
      message: "Tool URL must start with http:// or https://",
    }),

  keyWords: z.string().trim().optional(),
  aiToolUsed: z.string().trim().optional(),
  category: z.string().trim().optional(),
  primaryUser: z.string().trim().optional(),

  exampleInput: z.string().trim().optional(),
  exampleOutput: z.string().trim().optional(),

  strengths: z.string().trim().optional(),
  weaknesses: z.string().trim().optional(),
  otherComments: z.string().trim().optional(),
});

const toolUpdateSchema = z.object({
  title: z.string().trim().min(1).optional(),
  description: z.string().trim().min(1).optional(),
  toolURL: z
    .string()
    .trim()
    .min(1)
    .optional()
    .refine((v) => !v || /^https?:\/\/.+/i.test(v), {
      message: "Tool URL must start with http:// or https://",
    }),

  keyWords: z.string().trim().optional(),
  aiToolUsed: z.string().trim().optional(),
  category: z.string().trim().optional(),
  primaryUser: z.string().trim().optional(),

  exampleInput: z.string().trim().optional(),
  exampleOutput: z.string().trim().optional(),

  strengths: z.string().trim().optional(),
  weaknesses: z.string().trim().optional(),
  otherComments: z.string().trim().optional(),
});

// --------------------
// Public Routes
// --------------------

// GET approved tools (public)
router.get("/", async (_req: Request, res: Response) => {
  try {
    const tools = await Tool.find({ status: "approved" }).sort({
      createdAt: -1,
    });
    return res.status(200).json(tools);
  } catch (err) {
    console.error("Error fetching tools:", err);
    return res.status(500).json({ message: "Failed to fetch tools" });
  }
});

// --------------------
// Authenticated user routes
// --------------------

// Submit a tool (authenticated) -> pending
router.post(
  "/",
  authMiddleware,
  upload.none(),
  async (req: Request, res: Response) => {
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

      const tool = new Tool({
        ...parsed.data,
        submittedBy: req.userId,
        status: "pending",
      });

      await tool.save();

      return res.status(201).json({
        message: "Tool submitted successfully (pending approval).",
        tool,
      });
    } catch (err) {
      console.error("Error submitting tool:", err);
      return res.status(500).json({ message: "Failed to submit tool" });
    }
  },
);

// GET my submissions (protected)
router.get("/mine", authMiddleware, async (req: Request, res: Response) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ message: "Not authenticated." });
    }

    const myTools = await Tool.find({ submittedBy: req.userId }).sort({
      createdAt: -1,
    });
    return res.status(200).json(myTools);
  } catch (err) {
    console.error("Error fetching my submissions:", err);
    return res.status(500).json({ message: "Failed to load submissions." });
  }
});

// UPDATE pending tool (owner only)
router.patch(
  "/:id",
  authMiddleware,
  upload.none(),
  async (req: Request, res: Response) => {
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

      const tool = await Tool.findById(req.params.id);
      if (!tool) return res.status(404).json({ message: "Tool not found." });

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
    } catch (err) {
      console.error("Error updating tool:", err);
      return res.status(500).json({ message: "Failed to update tool." });
    }
  },
);

// UPDATE tool (admin can edit any tool)
// UPDATE tool (admin can edit any tool)
router.patch(
  "/:id/admin",
  authMiddleware,
  adminRoles,
  upload.none(),
  async (req: Request, res: Response) => {
    try {
      const tool = await Tool.findById(req.params.id);
      if (!tool) return res.status(404).json({ message: "Tool not found." });

      // Admin editable fields
      const allowedFields = [
        "title",
        "description",
        "toolURL",
        "keyWords",
        "aiToolUsed",
        "category",
        "primaryUser",
        "exampleInput",
        "exampleOutput",
        "strengths",
        "weaknesses",
        "otherComments",
        "status", // admin can change status
      ] as const;

      for (const field of allowedFields) {
        if (req.body[field] !== undefined) {
          (tool as any)[field] = req.body[field];
        }
      }

      await tool.save();

      const populated = await Tool.findById(tool._id).populate(
        "submittedBy",
        "name email role",
      );

      return res.status(200).json({ message: "Updated.", tool: populated });
    } catch (err) {
      console.error("Error admin-updating tool:", err);
      return res.status(500).json({ message: "Failed to update tool." });
    }
  },
);

// DELETE pending tool (owner only)
router.delete(
  "/:id/user",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      if (!req.userId)
        return res.status(401).json({ message: "Not authenticated." });

      const tool = await Tool.findById(req.params.id);
      if (!tool) return res.status(404).json({ message: "Tool not found." });

      if (tool.submittedBy.toString() !== req.userId) {
        return res.status(403).json({ message: "Not authorized." });
      }

      if (tool.status !== "pending") {
        return res.status(400).json({
          message: "Only pending submissions can be deleted.",
        });
      }

      await Tool.findByIdAndDelete(req.params.id);
      return res.status(200).json({ message: "Deleted." });
    } catch (err) {
      console.error("Error deleting tool:", err);
      return res.status(500).json({ message: "Failed to delete tool." });
    }
  },
);

// --------------------
// Admin routes
// --------------------

// Get all tools (admin)
router.get(
  "/all",
  authMiddleware,
  adminRoles,
  async (_req: Request, res: Response) => {
    try {
      const tools = await Tool.find()
        .populate("submittedBy", "name email role")
        .sort({ createdAt: -1 });

      return res.status(200).json(tools);
    } catch (err) {
      console.error("Error fetching all tools:", err);
      return res.status(500).json({ message: "Failed to fetch tools" });
    }
  },
);

// Get pending tools (admin)
router.get(
  "/pending",
  authMiddleware,
  adminRoles,
  async (_req: Request, res: Response) => {
    try {
      const tools = await Tool.find({ status: "pending" })
        .populate("submittedBy", "name email role")
        .sort({ createdAt: -1 });

      return res.status(200).json(tools);
    } catch (err) {
      console.error("Error fetching pending tools:", err);
      return res.status(500).json({ message: "Failed to fetch pending tools" });
    }
  },
);

// Get rejected tools (admin)
router.get(
  "/rejected",
  authMiddleware,
  adminRoles,
  async (_req: Request, res: Response) => {
    try {
      const tools = await Tool.find({ status: "rejected" })
        .populate("submittedBy", "name email role")
        .sort({ createdAt: -1 });

      return res.status(200).json(tools);
    } catch (err) {
      console.error("Error fetching rejected tools:", err);
      return res
        .status(500)
        .json({ message: "Failed to fetch rejected tools" });
    }
  },
);

// Approve tool (admin)
router.patch(
  "/:id/approve",
  authMiddleware,
  adminRoles,
  async (req: Request, res: Response) => {
    try {
      const updated = await Tool.findByIdAndUpdate(
        req.params.id,
        { status: "approved" },
        { new: true },
      );

      if (!updated) return res.status(404).json({ message: "Tool not found." });

      return res.status(200).json({ message: "Tool approved.", tool: updated });
    } catch (err) {
      console.error("Error approving tool:", err);
      return res.status(500).json({ message: "Failed to approve tool" });
    }
  },
);

// Reject tool (admin)
router.patch(
  "/:id/reject",
  authMiddleware,
  adminRoles,
  async (req: Request, res: Response) => {
    try {
      const updated = await Tool.findByIdAndUpdate(
        req.params.id,
        { status: "rejected" },
        { new: true },
      );

      if (!updated) return res.status(404).json({ message: "Tool not found." });

      return res.status(200).json({ message: "Tool rejected.", tool: updated });
    } catch (err) {
      console.error("Error rejecting tool:", err);
      return res.status(500).json({ message: "Failed to reject tool" });
    }
  },
);

// Delete tool (admin)
router.delete(
  "/:id",
  authMiddleware,
  adminRoles,
  async (req: Request, res: Response) => {
    try {
      const deleted = await Tool.findByIdAndDelete(req.params.id);
      if (!deleted) return res.status(404).json({ message: "Tool not found." });

      return res.status(200).json({ message: "Tool deleted." });
    } catch (err) {
      console.error("Error deleting tool:", err);
      return res.status(500).json({ message: "Failed to delete tool" });
    }
  },
);

export default router;

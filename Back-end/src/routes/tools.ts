import express, { Request, Response } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { z } from "zod";
import Tool from "../models/Tools";
import { authMiddleware } from "../middleware/auth";
import { requireRole } from "../middleware/role";

const router = express.Router();
const adminRoles = requireRole("staff", "faculty", "admin", "superadmin");

// Create uploads folder if it does not exist
const uploadsDir = path.join(process.cwd(), "uploads");

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname.replace(/\s+/g, "-")}`;
    cb(null, uniqueName);
  },
});

const upload = multer({ storage });

// ---------- Zod schemas ----------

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
  rating: z.coerce.number().min(0).max(5).optional(),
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
  rating: z.coerce.number().min(0).max(5).optional(),
});

const adminToolUpdateSchema = toolUpdateSchema.extend({
  status: z.enum(["pending", "approved", "rejected"]).optional(),
});

// ---------- Public ----------

router.get("/", async (req: Request, res: Response) => {
  try {
    const tools = await Tool.find({ status: "approved" }).sort({
      createdAt: -1,
    });

    const baseUrl = `${req.protocol}://${req.get("host")}`;

    const toolsWithImageUrl = tools.map((tool) => {
      const obj = tool.toObject();
      return {
        ...obj,
        image: obj.image ? `${baseUrl}/uploads/${obj.image}` : "",
      };
    });

    return res.status(200).json(toolsWithImageUrl);
  } catch (err) {
    console.error("Error fetching tools:", err);
    return res.status(500).json({ message: "Failed to fetch tools" });
  }
});

router.get("/featured", async (req: Request, res: Response) => {
  try {
    const baseUrl = `${req.protocol}://${req.get("host")}`;

    const tools = await Tool.find({
      status: "approved",
      submittedBy: { $exists: true, $ne: null },
    })
      .sort({ rating: -1, createdAt: -1 })
      .limit(5);

    const toolsWithImageUrl = tools.map((tool) => {
      const obj = tool.toObject();
      return {
        ...obj,
        image: obj.image ? `${baseUrl}/uploads/${obj.image}` : "",
      };
    });

    return res.status(200).json(toolsWithImageUrl);
  } catch (err) {
    console.error("Error fetching featured tools:", err);
    return res.status(500).json({ message: "Failed to fetch featured tools" });
  }
});

// ---------- Authenticated user routes ----------

router.post(
  "/",
  authMiddleware,
  upload.single("image"),
  async (req: Request, res: Response) => {
    try {
      console.log("Incoming tool submission body:", req.body);
      console.log("Incoming tool submission file:", req.file);

      if (!req.userId) {
        return res.status(401).json({ message: "Not authenticated." });
      }

      const parsed = toolCreateSchema.safeParse(req.body);

      if (!parsed.success) {
        console.log("Zod validation errors:", parsed.error.flatten());

        return res.status(400).json({
          message: parsed.error.issues[0].message,
          errors: parsed.error.flatten(),
        });
      }

      const tool = new Tool({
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
    } catch (err) {
      console.error("Error submitting tool:", err);
      return res.status(500).json({ message: "Failed to submit tool" });
    }
  },
);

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

router.patch(
  "/:id/admin",
  authMiddleware,
  adminRoles,
  upload.none(),
  async (req: Request, res: Response) => {
    try {
      const parsed = adminToolUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res
          .status(400)
          .json({ message: parsed.error.issues[0].message });
      }

      const tool = await Tool.findById(req.params.id);
      if (!tool) return res.status(404).json({ message: "Tool not found." });

      Object.assign(tool, parsed.data);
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

// ---------- Admin routes ----------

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

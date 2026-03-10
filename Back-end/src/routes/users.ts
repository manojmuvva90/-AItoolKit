import { Router, Request, Response } from "express";
import { z } from "zod";
import User from "../models/User";
import { authMiddleware } from "../middleware/auth";
import { requireRole } from "../middleware/role";
import { uploadProfileImage } from "../middleware/uploads";

const router = Router();

const adminGuard = [
  authMiddleware,
  requireRole("staff", "faculty", "admin", "superadmin"),
] as const;

// P1-5: Escape special regex characters in user input
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Upload profile image (logged-in users)
router.post(
  "/profile-image",
  authMiddleware,
  uploadProfileImage.single("profileImage"),
  async (req: Request, res: Response) => {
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

      const updatedUser = await User.findByIdAndUpdate(
        req.userId,
        { profileImage: imageUrl },
        { new: true },
      ).select("-password");

      return res
        .status(200)
        .json({ message: "Profile image updated.", user: updatedUser });
    } catch (err: any) {
      console.error("Error uploading profile image:", err);
      return res.status(500).json({ message: err.message || "Upload failed." });
    }
  },
);

// GET /api/users — Optional: ?q=searchTerm
router.get("/", ...adminGuard, async (req: Request, res: Response) => {
  try {
    const q = (req.query.q as string | undefined)?.trim();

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

    const users = await User.find(filter)
      .select("-password")
      .sort({ createdAt: -1 });

    res.status(200).json({ users });
  } catch (err) {
    console.error("Error fetching users:", err);
    res.status(500).json({ message: "Failed to fetch users." });
  }
});

const updateUserSchema = z.object({
  role: z
    .enum(["student", "staff", "faculty", "admin", "superadmin"])
    .optional(),
  status: z.enum(["active", "suspended"]).optional(),
});

// PATCH /api/users/:id
router.patch("/:id", ...adminGuard, async (req: Request, res: Response) => {
  try {
    const parsed = updateUserSchema.parse(req.body);

    if (!parsed.role && !parsed.status) {
      return res.status(400).json({ message: "Nothing to update." });
    }

    // Prevent admins from suspending themselves
    if (
      req.userId &&
      req.userId === req.params.id &&
      parsed.status === "suspended"
    ) {
      return res
        .status(400)
        .json({ message: "You cannot suspend your own account." });
    }

    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { $set: parsed },
      { new: true },
    ).select("-password");

    if (!updated) {
      return res.status(404).json({ message: "User not found." });
    }

    res.status(200).json({ message: "User updated.", user: updated });
  } catch (error: any) {
    if (error?.name === "ZodError") {
      return res.status(400).json({ message: error.errors[0].message });
    }
    console.error("Error updating user:", error);
    res.status(500).json({ message: "Failed to update user." });
  }
});

// DELETE /api/users/:id
router.delete("/:id", ...adminGuard, async (req: Request, res: Response) => {
  try {
    if (req.userId && req.userId === req.params.id) {
      return res
        .status(400)
        .json({ message: "You cannot delete your own account." });
    }

    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "User not found." });

    res.status(200).json({ message: "User deleted." });
  } catch (err) {
    console.error("Error deleting user:", err);
    res.status(500).json({ message: "Failed to delete user." });
  }
});

export default router;

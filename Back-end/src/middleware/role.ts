import { Request, Response, NextFunction } from "express";

/**
 * Middleware to restrict access to users with specific roles
 * Usage example:
 *   router.get("/admin", authMiddleware, requireRole("admin", "superadmin"), handler)
 */

export const requireRole = (...allowedRoles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.userRole) {
        return res
          .status(401)
          .json({ message: "User role not found. Please log in again." });
      }

      if (!allowedRoles.includes(req.userRole)) {
        return res.status(403).json({
          message:
            "Forbidden: You don't have permission to perform this action.",
        });
      }

      next();
    } catch (err) {
      console.error("Role middleware error:", err);
      res.status(500).json({ message: "Server error in role middleware." });
    }
  };
};

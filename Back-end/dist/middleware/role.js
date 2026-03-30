"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireRole = void 0;
/**
 * Middleware to restrict access to users with specific roles
 * Usage example:
 *   router.get("/admin", authMiddleware, requireRole("admin", "superadmin"), handler)
 */
const requireRole = (...allowedRoles) => {
    return (req, res, next) => {
        try {
            if (!req.userRole) {
                return res
                    .status(401)
                    .json({ message: "User role not found. Please log in again." });
            }
            if (!allowedRoles.includes(req.userRole)) {
                return res.status(403).json({
                    message: "Forbidden: You don't have permission to perform this action.",
                });
            }
            next();
        }
        catch (err) {
            console.error("Role middleware error:", err);
            res.status(500).json({ message: "Server error in role middleware." });
        }
    };
};
exports.requireRole = requireRole;

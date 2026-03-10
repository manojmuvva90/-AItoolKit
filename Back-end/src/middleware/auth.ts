import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import User from "../models/User";

// P0-1: Fail hard at startup if JWT_SECRET is missing
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error("FATAL: JWT_SECRET environment variable is not set.");
  process.exit(1);
}

type JwtDecoded = {
  userId?: string;
  id?: string;
  role?: string;
  iat?: number;
  exp?: number;
};

type RequestWithCookies = Request & {
  cookies?: Record<string, string>;
};

export const authMiddleware = async (
  req: RequestWithCookies,
  res: Response,
  next: NextFunction,
) => {
  try {
    const headerToken = req.headers.authorization?.startsWith("Bearer ")
      ? req.headers.authorization.split(" ")[1]
      : null;

    const cookieToken = req.cookies?.token || null;
    const token = cookieToken || headerToken;

    if (!token) {
      return res.status(401).json({ message: "Not authenticated." });
    }

    const decoded = jwt.verify(token, JWT_SECRET) as JwtDecoded;

    req.userId = decoded.userId || decoded.id;
    req.userRole = decoded.role;

    if (!req.userId) {
      return res.status(401).json({ message: "Invalid token payload." });
    }

    // Enforce suspended status globally
    const user = await User.findById(req.userId).select("status role");
    if (!user) {
      return res.status(401).json({ message: "User not found." });
    }

    if (user.status === "suspended") {
      return res.status(403).json({
        message: "Your account is suspended. Please contact an administrator.",
      });
    }

    // Keep role in sync with DB (prevents stale tokens)
    req.userRole = user.role;

    return next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token." });
  }
};

import type { Database } from "better-sqlite3";
import type { NextFunction, Request, Response } from "express";
import { ApiError } from "./errors.js";
import { readBearerToken, verifyToken, type AuthUser } from "./auth.js";

declare module "express-serve-static-core" {
  interface Request {
    user?: AuthUser;
  }
}

export function authenticate(secret: string, db?: Database) {
  return (request: Request, _response: Response, next: NextFunction) => {
    const token = readBearerToken(request);
    if (!token) {
      throw new ApiError(401, "UNAUTHORIZED", "Authentication is required");
    }
    try {
      const user = verifyToken(token, secret);
      if (db) {
        const record = db
          .prepare("SELECT id, role FROM users WHERE id = ?")
          .get(user.id) as { id: number; role: "user" | "admin" } | undefined;
        if (!record) {
          throw new ApiError(401, "UNAUTHORIZED", "The authentication token is invalid");
        }
        request.user = { id: record.id, role: record.role };
      } else {
        request.user = user;
      }
      next();
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(401, "UNAUTHORIZED", "The authentication token is invalid");
    }
  };
}

export function requireAdmin(
  request: Request,
  _response: Response,
  next: NextFunction,
) {
  if (request.user?.role !== "admin") {
    throw new ApiError(403, "FORBIDDEN", "Administrator access is required");
  }
  next();
}

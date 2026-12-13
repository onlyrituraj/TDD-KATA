import type { NextFunction, Request, Response } from "express";
import { ApiError } from "./errors.js";
import { readBearerToken, verifyToken, type AuthUser } from "./auth.js";

declare module "express-serve-static-core" {
  interface Request {
    user?: AuthUser;
  }
}

export function authenticate(secret: string) {
  return (request: Request, _response: Response, next: NextFunction) => {
    const token = readBearerToken(request);
    if (!token) {
      throw new ApiError(401, "UNAUTHORIZED", "Authentication is required");
    }
    try {
      request.user = verifyToken(token, secret);
      next();
    } catch {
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

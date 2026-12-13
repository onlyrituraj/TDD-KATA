import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { Request } from "express";

export interface AuthUser {
  id: number;
  role: "user" | "admin";
}

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 12);
}

export function verifyPassword(password: string, hash: string): boolean {
  return bcrypt.compareSync(password, hash);
}

export function createToken(user: AuthUser, secret: string): string {
  return jwt.sign({ sub: user.id, role: user.role }, secret, {
    expiresIn: "7d",
  });
}

export function readBearerToken(request: Request): string | undefined {
  const [scheme, token] = request.headers.authorization?.split(" ") ?? [];
  return scheme?.toLowerCase() === "bearer" && token ? token : undefined;
}

export function verifyToken(token: string, secret: string): AuthUser {
  const payload = jwt.verify(token, secret);
  if (
    typeof payload !== "object" ||
    typeof payload.sub !== "number" ||
    (payload.role !== "user" && payload.role !== "admin")
  ) {
    throw new jwt.JsonWebTokenError("Invalid token payload");
  }
  return { id: payload.sub, role: payload.role };
}

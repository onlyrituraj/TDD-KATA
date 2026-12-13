import type { Database } from "better-sqlite3";
import { Router } from "express";
import { createToken, hashPassword, verifyPassword } from "../auth.js";
import { ApiError } from "../errors.js";
import { loginSchema, registerSchema } from "../validation.js";

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: "user" | "admin";
}

export function authRouter(db: Database, secret: string): Router {
  const router = Router();

  router.post("/register", (request, response) => {
    const input = registerSchema.parse(request.body);
    const existing = db
      .prepare("SELECT id FROM users WHERE email = ?")
      .get(input.email);
    if (existing) {
      throw new ApiError(409, "EMAIL_EXISTS", "An account already uses this email");
    }

    const result = db
      .prepare(
        "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'user')",
      )
      .run(input.name, input.email, hashPassword(input.password));
    const user = { id: Number(result.lastInsertRowid), role: "user" as const };
    response.status(201).json({
      data: {
        user: { id: user.id, name: input.name, email: input.email, role: user.role },
        token: createToken(user, secret),
      },
    });
  });

  router.post("/login", (request, response) => {
    const input = loginSchema.parse(request.body);
    const user = db
      .prepare(
        "SELECT id, name, email, password_hash, role FROM users WHERE email = ?",
      )
      .get(input.email) as UserRow | undefined;
    if (!user || !verifyPassword(input.password, user.password_hash)) {
      throw new ApiError(401, "INVALID_CREDENTIALS", "Email or password is incorrect");
    }

    response.json({
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        token: createToken({ id: user.id, role: user.role }, secret),
      },
    });
  });

  return router;
}

import type { Database } from "better-sqlite3";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import { ZodError } from "zod";
import { ApiError } from "./errors.js";
import { authenticate } from "./middleware.js";
import { authRouter } from "./routes/auth.js";
import { bookingsRouter } from "./routes/bookings.js";
import { eventsRouter } from "./routes/events.js";

export function createApp(db: Database): express.Application {
  const secret = process.env.JWT_SECRET ?? "development-only-secret-change-me";
  const app = express();
  app.disable("x-powered-by");
  app.use(
    cors({
      origin: process.env.CORS_ORIGIN ?? "http://localhost:5173",
    }),
  );
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", (_request, response) => {
    response.json({ status: "ok" });
  });
  app.use("/api/auth", authRouter(db, secret));
  app.use("/api/events", authenticate(secret, db), eventsRouter(db));
  app.use("/api/bookings", authenticate(secret, db), bookingsRouter(db));

  app.use((_request, response) => {
    response.status(404).json({
      error: { code: "NOT_FOUND", message: "Route was not found" },
    });
  });
  app.use(
    (
      error: unknown,
      _request: Request,
      response: Response,
      next: NextFunction,
    ) => {
      void next;
      if (error instanceof ZodError) {
        response.status(400).json({
          error: {
            code: "VALIDATION_ERROR",
            message: error.issues[0]?.message ?? "Request is invalid",
            details: error.issues,
          },
        });
        return;
      }
      if (error instanceof ApiError) {
        response.status(error.status).json({
          error: { code: error.code, message: error.message },
        });
        return;
      }
      console.error(error);
      response.status(500).json({
        error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" },
      });
    },
  );

  return app;
}

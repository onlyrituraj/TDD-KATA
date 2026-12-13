import type { Database } from "better-sqlite3";
import { Router } from "express";
import { ApiError } from "../errors.js";
import { requireAdmin } from "../middleware.js";
import {
  addSeatsSchema,
  createEventSchema,
  eventSearchSchema,
  ticketSchema,
  updateEventSchema,
} from "../validation.js";

interface EventRow {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: string;
  starts_at: string;
  ticket_price: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

function mapEvent(row: EventRow) {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    startsAt: row.starts_at,
    ticketPrice: row.ticket_price,
    seatsAvailable: row.seats_available,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function parseEventId(raw: string | string[] | undefined): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new ApiError(400, "INVALID_EVENT_ID", "Event ID is invalid");
  }
  return id;
}

function findEvent(db: Database, id: number): EventRow {
  const event = db.prepare("SELECT * FROM events WHERE id = ?").get(id) as
    | EventRow
    | undefined;
  if (!event) {
    throw new ApiError(404, "EVENT_NOT_FOUND", "Event was not found");
  }
  return event;
}

export function eventsRouter(db: Database): Router {
  const router = Router();

  router.post("/", requireAdmin, (request, response) => {
    const input = createEventSchema.parse(request.body);
    const existing = db.prepare("SELECT id FROM events WHERE code = ?").get(input.code);
    if (existing) {
      throw new ApiError(409, "EVENT_CODE_EXISTS", "An event already uses this code");
    }

    const result = db
      .prepare(
        `INSERT INTO events
          (code, name, venue, category, starts_at, ticket_price, seats_available)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        input.code,
        input.name,
        input.venue,
        input.category,
        input.startsAt,
        input.ticketPrice,
        input.seatsAvailable,
      );
    response.status(201).json({
      data: mapEvent(findEvent(db, Number(result.lastInsertRowid))),
    });
  });

  router.get("/", (_request, response) => {
    const rows = db
      .prepare("SELECT * FROM events WHERE starts_at > ? ORDER BY starts_at ASC")
      .all(new Date().toISOString()) as EventRow[];
    response.json({ data: rows.map(mapEvent) });
  });

  router.get("/manage", requireAdmin, (_request, response) => {
    const rows = db
      .prepare("SELECT * FROM events ORDER BY starts_at ASC")
      .all() as EventRow[];
    response.json({ data: rows.map(mapEvent) });
  });

  router.get("/search", (request, response) => {
    const input = eventSearchSchema.parse(request.query);
    const conditions = ["starts_at > ?"];
    const parameters: (string | number)[] = [new Date().toISOString()];
    if (input.name) {
      conditions.push("name LIKE ?");
      parameters.push(`%${input.name}%`);
    }
    if (input.venue) {
      conditions.push("venue LIKE ?");
      parameters.push(`%${input.venue}%`);
    }
    if (input.category) {
      conditions.push("category = ?");
      parameters.push(input.category);
    }
    if (input.from) {
      conditions.push("starts_at >= ?");
      parameters.push(input.from);
    }
    if (input.to) {
      conditions.push("starts_at <= ?");
      parameters.push(input.to);
    }
    if (input.minPrice !== undefined) {
      conditions.push("ticket_price >= ?");
      parameters.push(input.minPrice);
    }
    if (input.maxPrice !== undefined) {
      conditions.push("ticket_price <= ?");
      parameters.push(input.maxPrice);
    }
    if (
      input.minPrice !== undefined &&
      input.maxPrice !== undefined &&
      input.minPrice > input.maxPrice
    ) {
      throw new ApiError(400, "INVALID_PRICE_RANGE", "Minimum price exceeds maximum price");
    }

    const rows = db
      .prepare(
        `SELECT * FROM events WHERE ${conditions.join(" AND ")}
         ORDER BY starts_at ASC`,
      )
      .all(...parameters) as EventRow[];
    response.json({ data: rows.map(mapEvent) });
  });

  router.put("/:id", requireAdmin, (request, response) => {
    const id = parseEventId(request.params.id);
    findEvent(db, id);
    const input = updateEventSchema.parse(request.body);
    if (input.code) {
      const existing = db
        .prepare("SELECT id FROM events WHERE code = ? AND id <> ?")
        .get(input.code, id);
      if (existing) {
        throw new ApiError(409, "EVENT_CODE_EXISTS", "An event already uses this code");
      }
    }
    const columns = {
      code: "code",
      name: "name",
      venue: "venue",
      category: "category",
      startsAt: "starts_at",
      ticketPrice: "ticket_price",
      seatsAvailable: "seats_available",
    } as const;
    const assignments = Object.entries(input)
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) => {
        const column = columns[key as keyof typeof columns];
        return { column, value };
      });
    if (assignments.length === 0) {
      throw new ApiError(400, "VALIDATION_ERROR", "At least one event field is required");
    }
    db.prepare(
      `UPDATE events SET ${assignments
        .map(({ column }) => `${column} = ?`)
        .join(", ")}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    ).run(...assignments.map(({ value }) => value), id);
    response.json({ data: mapEvent(findEvent(db, id)) });
  });

  router.delete("/:id", requireAdmin, (request, response) => {
    const id = parseEventId(request.params.id);
    findEvent(db, id);
    db.prepare("DELETE FROM events WHERE id = ?").run(id);
    response.status(204).send();
  });

  router.post("/:id/add-seats", requireAdmin, (request, response) => {
    const id = parseEventId(request.params.id);
    findEvent(db, id);
    const { seats } = addSeatsSchema.parse(request.body);
    db.prepare("UPDATE events SET seats_available = seats_available + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(
      seats,
      id,
    );
    response.json({ data: mapEvent(findEvent(db, id)) });
  });

  router.post("/:id/book", (request, response) => {
    const id = parseEventId(request.params.id);
    const event = findEvent(db, id);
    const { tickets } = ticketSchema.parse(request.body);
    if (new Date(event.starts_at).getTime() <= Date.now()) {
      throw new ApiError(409, "EVENT_STARTED", "Tickets cannot be booked for a past event");
    }
    if (tickets > event.seats_available) {
      throw new ApiError(400, "NOT_ENOUGH_SEATS", "Not enough seats are available");
    }

    const transaction = db.transaction(() => {
      const updated = db
        .prepare(
          "UPDATE events SET seats_available = seats_available - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND seats_available >= ?",
        )
        .run(tickets, id, tickets);
      if (updated.changes !== 1) {
        throw new ApiError(409, "SEATS_CHANGED", "Seat availability changed; please retry");
      }
      const result = db
        .prepare(
          "INSERT INTO bookings (user_id, event_id, tickets, total_price, status) VALUES (?, ?, ?, ?, 'confirmed')",
        )
        .run(request.user!.id, id, tickets, event.ticket_price * tickets);
      return Number(result.lastInsertRowid);
    });
    const bookingId = transaction();
    response.status(201).json({
      data: {
        id: bookingId,
        eventId: id,
        tickets,
        totalPrice: event.ticket_price * tickets,
        status: "confirmed",
      },
    });
  });

  return router;
}

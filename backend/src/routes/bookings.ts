import type { Database } from "better-sqlite3";
import { Router } from "express";
import { ApiError } from "../errors.js";

interface BookingRow {
  id: number;
  event_id: number;
  event_code: string;
  event_name: string;
  venue: string;
  starts_at: string;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: "confirmed" | "cancelled";
}

function mapBooking(row: BookingRow) {
  return {
    id: row.id,
    eventId: row.event_id,
    eventCode: row.event_code,
    eventName: row.event_name,
    venue: row.venue,
    startsAt: row.starts_at,
    tickets: row.tickets,
    totalPrice: row.total_price,
    bookedAt: row.booked_at,
    status: row.status,
  };
}

export function bookingsRouter(db: Database): Router {
  const router = Router();

  router.get("/me", (request, response) => {
    const rows = db
      .prepare(
        `SELECT b.id, b.event_id, e.code AS event_code, e.name AS event_name,
                e.venue, e.starts_at, b.tickets, b.total_price, b.booked_at, b.status
         FROM bookings b
         JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ?
         ORDER BY b.booked_at DESC`,
      )
      .all(request.user!.id) as BookingRow[];
    response.json({ data: rows.map(mapBooking) });
  });

  router.post("/:id/cancel", (request, response) => {
    const rawId = Array.isArray(request.params.id)
      ? request.params.id[0]
      : request.params.id;
    const id = Number(rawId);
    if (!Number.isInteger(id) || id < 1) {
      throw new ApiError(400, "INVALID_BOOKING_ID", "Booking ID is invalid");
    }
    const booking = db
      .prepare(
        `SELECT b.*, e.starts_at
         FROM bookings b JOIN events e ON e.id = b.event_id
         WHERE b.id = ?`,
      )
      .get(id) as
      | (BookingRow & { user_id: number; starts_at: string })
      | undefined;
    if (!booking) {
      throw new ApiError(404, "BOOKING_NOT_FOUND", "Booking was not found");
    }
    if (booking.user_id !== request.user!.id) {
      throw new ApiError(403, "FORBIDDEN", "Only the booking owner can cancel it");
    }
    if (booking.status !== "confirmed") {
      throw new ApiError(409, "BOOKING_ALREADY_CANCELLED", "Booking has already been cancelled");
    }
    if (new Date(booking.starts_at).getTime() <= Date.now()) {
      throw new ApiError(409, "EVENT_STARTED", "The event has already started");
    }

    const transaction = db.transaction(() => {
      const updated = db
        .prepare(
          "UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status = 'confirmed'",
        )
        .run(id);
      if (updated.changes !== 1) {
        throw new ApiError(409, "BOOKING_ALREADY_CANCELLED", "Booking has already been cancelled");
      }
      db.prepare(
        "UPDATE events SET seats_available = seats_available + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      ).run(booking.tickets, booking.event_id);
    });
    transaction();

    const cancelled = db
      .prepare(
        `SELECT b.id, b.event_id, e.code AS event_code, e.name AS event_name,
                e.venue, e.starts_at, b.tickets, b.total_price, b.booked_at, b.status
         FROM bookings b JOIN events e ON e.id = b.event_id WHERE b.id = ?`,
      )
      .get(id) as BookingRow;
    response.json({ data: mapBooking(cancelled) });
  });

  return router;
}

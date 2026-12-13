import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { createDatabase } from "../src/database.js";
import type Database from "better-sqlite3";

const future = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

function event(overrides: Record<string, unknown> = {}) {
  return {
    code: "EVT-001",
    name: "Future Fest",
    venue: "Central Hall",
    category: "concert",
    startsAt: future,
    ticketPrice: 1250,
    seatsAvailable: 100,
    ...overrides,
  };
}

async function register(
  app: Express.Application,
  role: "user" | "admin" = "user",
) {
  const email = `${role}-${Math.random()}@example.com`;
  const response = await request(app).post("/api/auth/register").send({
    name: role === "admin" ? "Admin" : "User",
    email,
    password: "Secure123!",
    role,
  });
  return { email, token: response.body.data.token as string };
}

describe("Event Ticket Booking API", () => {
  let db: Database.Database;
  let app: Express.Application;

  beforeEach(() => {
    db = createDatabase(":memory:");
    app = createApp(db);
  });

  it("registers and logs in a user", async () => {
    const registered = await request(app).post("/api/auth/register").send({
      name: "Ada",
      email: "ada@example.com",
      password: "Secure123!",
    });
    expect(registered.status).toBe(201);
    expect(registered.body.data.user.role).toBe("user");

    const loggedIn = await request(app).post("/api/auth/login").send({
      email: "ada@example.com",
      password: "Secure123!",
    });
    expect(loggedIn.status).toBe(200);
    expect(loggedIn.body.data.token).toBeTruthy();
  });

  it("rejects registration with a duplicate email", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Ada",
      email: "ada@example.com",
      password: "Secure123!",
    });
    const response = await request(app).post("/api/auth/register").send({
      name: "Ada",
      email: "ada@example.com",
      password: "Secure123!",
    });
    expect(response.status).toBe(409);
  });

  it("requires authentication for event routes", async () => {
    const response = await request(app).get("/api/events");
    expect(response.status).toBe(401);
  });

  it("allows only admins to create events and rejects duplicate codes", async () => {
    const user = await register(app);
    const admin = await register(app, "admin");

    const forbidden = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${user.token}`)
      .send(event());
    expect(forbidden.status).toBe(403);

    const created = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${admin.token}`)
      .send(event());
    expect(created.status).toBe(201);

    const duplicate = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${admin.token}`)
      .send(event());
    expect(duplicate.status).toBe(409);
  });

  it("searches events by supported filters", async () => {
    const admin = await register(app, "admin");
    await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${admin.token}`)
      .send(event());
    await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${admin.token}`)
      .send(
        event({
          code: "EVT-002",
          name: "Code Summit",
          venue: "Tech Arena",
          category: "conference",
          ticketPrice: 2500,
        }),
      );

    const response = await request(app)
      .get("/api/events/search")
      .set("Authorization", `Bearer ${admin.token}`)
      .query({
        name: "code",
        venue: "tech",
        category: "conference",
        minPrice: "2000",
        maxPrice: "3000",
      });
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].code).toBe("EVT-002");
  });

  it("books tickets atomically and stores the booking price", async () => {
    const admin = await register(app, "admin");
    const user = await register(app);
    const created = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${admin.token}`)
      .send(event());
    const eventId = created.body.data.id as number;

    const booking = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${user.token}`)
      .send({ tickets: 2 });
    expect(booking.status).toBe(201);
    expect(booking.body.data.totalPrice).toBe(2500);

    const list = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${user.token}`);
    expect(list.body.data[0].seatsAvailable).toBe(98);
  });

  it("rejects invalid ticket counts without changing seats", async () => {
    const admin = await register(app, "admin");
    const user = await register(app);
    const created = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${admin.token}`)
      .send(event({ seatsAvailable: 2 }));
    const eventId = created.body.data.id as number;

    const invalid = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${user.token}`)
      .send({ tickets: 3 });
    expect(invalid.status).toBe(400);

    const list = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${user.token}`);
    expect(list.body.data[0].seatsAvailable).toBe(2);
  });

  it("allows a booking owner to cancel and restores seats", async () => {
    const admin = await register(app, "admin");
    const owner = await register(app);
    const other = await register(app);
    const created = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${admin.token}`)
      .send(event());
    const eventId = created.body.data.id as number;
    const booking = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ tickets: 3 });
    const bookingId = booking.body.data.id as number;

    const forbidden = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${other.token}`);
    expect(forbidden.status).toBe(403);

    const cancelled = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${owner.token}`);
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.data.status).toBe("cancelled");

    const repeat = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${owner.token}`);
    expect(repeat.status).toBe(409);

    const eventList = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${owner.token}`);
    expect(eventList.body.data[0].seatsAvailable).toBe(100);
  });

  it("blocks bookings for past events", async () => {
    const admin = await register(app, "admin");
    const user = await register(app);
    const created = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${admin.token}`)
      .send(event({ startsAt: new Date(Date.now() - 1000).toISOString() }));
    const eventId = created.body.data.id as number;

    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${user.token}`)
      .send({ tickets: 1 });
    expect(response.status).toBe(409);
  });

  it("allows admins to update, add seats, and delete events", async () => {
    const admin = await register(app, "admin");
    const created = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${admin.token}`)
      .send(event());
    const eventId = created.body.data.id as number;

    const updated = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ name: "Future Fest Live", ticketPrice: 1500 });
    expect(updated.status).toBe(200);
    expect(updated.body.data.name).toBe("Future Fest Live");

    const seats = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ seats: 50 });
    expect(seats.body.data.seatsAvailable).toBe(150);

    const deleted = await request(app)
      .delete(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${admin.token}`);
    expect(deleted.status).toBe(204);
  });
});

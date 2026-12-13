import { describe, expect, it, vi } from "vitest";
import { api } from "../src/lib/api";

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify({ data }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("API client", () => {
  it("supports authentication, event management, and booking endpoints", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() => Promise.resolve(jsonResponse({ ok: true })));
    const eventInput = {
      code: "EVT-1",
      name: "Test",
      venue: "Hall",
      category: "concert",
      startsAt: new Date(Date.now() + 86400000).toISOString(),
      ticketPrice: 100,
      seatsAvailable: 10,
    };

    await api.register({ name: "Ada", email: "ada@example.com", password: "Secure123!" });
    await api.login({ email: "ada@example.com", password: "Secure123!" });
    await api.events("token");
    await api.manageEvents("token");
    await api.search("token", new URLSearchParams({ name: "test" }));
    await api.createEvent("token", eventInput);
    await api.updateEvent("token", 1, { name: "Updated" });
    await api.addSeats("token", 1, 5);
    await api.book("token", 1, 2);
    await api.bookings("token");
    await api.cancel("token", 1);
    await api.deleteEvent("token", 1);

    expect(fetchMock).toHaveBeenCalledTimes(12);
  });

  it("throws a clear API error for failed responses", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: { message: "Invalid request" } }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await expect(api.events("token")).rejects.toMatchObject({
      message: "Invalid request",
      status: 400,
    });
  });
});

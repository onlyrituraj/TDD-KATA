import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";
import { AuthProvider } from "../src/context/AuthContext";

const session = {
  user: {
    id: 1,
    name: "Ada",
    email: "ada@example.com",
    role: "user",
  },
  token: "test-token",
};

const event = {
  id: 1,
  code: "EVT-001",
  name: "Future Fest",
  venue: "Central Hall",
  category: "concert",
  startsAt: new Date(Date.now() + 86400000).toISOString(),
  ticketPrice: 1250,
  seatsAvailable: 100,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify({ data }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function renderApp(route = "/") {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.clear();
});

describe("Seatly SPA", () => {
  it("logs a user in and displays upcoming events", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse(session))
      .mockResolvedValueOnce(jsonResponse([event]));
    renderApp("/login");

    await userEvent.type(screen.getByLabelText(/email address/i), "ada@example.com");
    await userEvent.type(screen.getByLabelText(/password/i), "Secure123!");
    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByText("Future Fest")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("registers a new account", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse(session))
      .mockResolvedValueOnce(jsonResponse([event]));
    renderApp("/register");

    await userEvent.type(screen.getByLabelText(/full name/i), "Ada");
    await userEvent.type(screen.getByLabelText(/email address/i), "ada@example.com");
    await userEvent.type(screen.getByLabelText(/password/i), "Secure123!");
    await userEvent.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByText("Future Fest")).toBeInTheDocument();
  });

  it("opens mobile navigation and logs out", async () => {
    localStorage.setItem("seatly-session", JSON.stringify(session));
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse([event]));
    renderApp("/");

    await screen.findByText("Future Fest");
    await userEvent.click(screen.getByRole("button", { name: /toggle navigation/i }));
    expect(screen.getAllByRole("link", { name: "My bookings" })).toHaveLength(2);
    await userEvent.click(screen.getAllByRole("button", { name: /log out/i })[1]);
    expect(await screen.findByRole("heading", { name: /sign in to continue/i })).toBeInTheDocument();
  });

  it("searches events with name and category filters", async () => {
    localStorage.setItem("seatly-session", JSON.stringify(session));
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse([event]))
      .mockResolvedValueOnce(jsonResponse([{ ...event, name: "Code Summit", category: "conference" }]));
    renderApp("/");

    await screen.findByText("Future Fest");
    await userEvent.type(screen.getByLabelText(/event name/i), "code");
    await userEvent.selectOptions(screen.getByLabelText(/category/i), "conference");
    await userEvent.click(screen.getByRole("button", { name: /^search$/i }));

    expect(await screen.findByText("Code Summit")).toBeInTheDocument();
  });

  it("books tickets and refreshes event availability", async () => {
    localStorage.setItem("seatly-session", JSON.stringify(session));
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse([event]))
      .mockResolvedValueOnce(jsonResponse({ id: 10, tickets: 2, totalPrice: 2500 }))
      .mockResolvedValueOnce(jsonResponse([{ ...event, seatsAvailable: 98 }]));
    renderApp("/");

    await screen.findByText("Future Fest");
    await userEvent.click(screen.getByRole("button", { name: /book tickets/i }));
    await userEvent.click(screen.getByRole("button", { name: /increase tickets/i }));
    await userEvent.click(screen.getByRole("button", { name: /confirm booking/i }));

    await waitFor(() => expect(screen.getByText("98 seats left")).toBeInTheDocument());
  });

  it("lists bookings and allows cancellation", async () => {
    localStorage.setItem("seatly-session", JSON.stringify(session));
    const booking = {
      id: 9,
      eventId: 1,
      eventCode: "EVT-001",
      eventName: "Future Fest",
      venue: "Central Hall",
      startsAt: event.startsAt,
      tickets: 2,
      totalPrice: 2500,
      bookedAt: new Date().toISOString(),
      status: "confirmed",
    };
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse([booking]))
      .mockResolvedValueOnce(jsonResponse({ ...booking, status: "cancelled" }))
      .mockResolvedValueOnce(jsonResponse([{ ...booking, status: "cancelled" }]));
    renderApp("/bookings");

    expect(await screen.findByText("Future Fest")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /cancel booking/i }));
    await waitFor(() => expect(screen.getByText("cancelled")).toBeInTheDocument());
  });

  it("allows an admin to create an event", async () => {
    const adminSession = {
      ...session,
      user: { ...session.user, role: "admin" },
    };
    localStorage.setItem("seatly-session", JSON.stringify(adminSession));
    const created = { ...event, id: 2, code: "EVT-002", name: "New Event" };
    let managedEvents: (typeof event)[] = [];
    vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      if (method === "POST" && url.endsWith("/events")) {
        managedEvents = [created];
        return Promise.resolve(jsonResponse(created, 201));
      }
      if (method === "POST" && url.endsWith("/events/2/add-seats")) {
        managedEvents = [{ ...created, seatsAvailable: 60 }];
        return Promise.resolve(jsonResponse(managedEvents[0]));
      }
      if (method === "PUT") {
        managedEvents = [{ ...created, name: "Updated Event" }];
        return Promise.resolve(jsonResponse(managedEvents[0]));
      }
      if (method === "DELETE") {
        managedEvents = [];
        return Promise.resolve(new Response(null, { status: 204 }));
      }
      return Promise.resolve(jsonResponse(managedEvents));
    });
    renderApp("/admin");

    await userEvent.type(screen.getByLabelText(/event code/i), "EVT-002");
    await userEvent.type(screen.getByLabelText(/event name/i), "New Event");
    await userEvent.type(screen.getByLabelText(/venue/i), "Arena");
    await userEvent.type(screen.getByLabelText(/date and time/i), "2030-01-01T10:00");
    await userEvent.clear(screen.getByLabelText(/ticket price/i));
    await userEvent.type(screen.getByLabelText(/ticket price/i), "1500");
    await userEvent.clear(screen.getByLabelText(/seats available/i));
    await userEvent.type(screen.getByLabelText(/seats available/i), "50");
    await userEvent.click(screen.getByRole("button", { name: /create event/i }));

    expect(await screen.findByText("Event created.")).toBeInTheDocument();
    expect(await screen.findByText("New Event")).toBeInTheDocument();

    vi.spyOn(window, "prompt").mockReturnValue("10");
    await userEvent.click(screen.getByRole("button", { name: "+ Seats" }));
    expect(await screen.findByText(/60 seats/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Edit New Event" }));
    const editName = screen.getAllByLabelText(/event name/i).at(-1)!;
    await userEvent.clear(editName);
    await userEvent.type(editName, "Updated Event");
    await userEvent.click(screen.getByRole("button", { name: /save changes/i }));
    expect(await screen.findByText("Updated Event")).toBeInTheDocument();

    vi.spyOn(window, "confirm").mockReturnValue(true);
    await userEvent.click(screen.getByRole("button", { name: "Delete Updated Event" }));
    await waitFor(() => expect(screen.queryByText("Updated Event")).not.toBeInTheDocument());
  });

  it("redirects logged-out /admin visitors back to /admin after admin login and resets edit forms", async () => {
    const adminSession = {
      ...session,
      user: { ...session.user, role: "admin" },
    };
    const first = { ...event, id: 1, code: "EVT-001", name: "Alpha Event" };
    const second = { ...event, id: 2, code: "EVT-002", name: "Beta Event" };
    vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      if (method === "POST" && url.endsWith("/auth/login")) {
        return Promise.resolve(jsonResponse(adminSession));
      }
      if (url.endsWith("/events/manage")) {
        return Promise.resolve(jsonResponse([first, second]));
      }
      return Promise.resolve(jsonResponse([first, second]));
    });

    renderApp("/admin");
    expect(await screen.findByRole("heading", { name: /sign in to continue/i })).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText(/email address/i), "admin@example.com");
    await userEvent.type(screen.getByLabelText(/password/i), "Admin123!");
    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByRole("heading", { name: /manage events/i })).toBeInTheDocument();
    expect(await screen.findByText("Alpha Event")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Edit Alpha Event" }));
    expect(screen.getAllByLabelText(/event name/i).at(-1)).toHaveValue("Alpha Event");

    await userEvent.click(screen.getByRole("button", { name: "Edit Beta Event" }));
    expect(screen.getAllByLabelText(/event name/i).at(-1)).toHaveValue("Beta Event");
  });
});

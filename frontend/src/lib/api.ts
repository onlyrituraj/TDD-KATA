import type { Booking, EventItem, Session } from "../types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000/api";

interface ApiEnvelope<T> {
  data: T;
}

interface ApiErrorBody {
  error?: {
    message?: string;
  };
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string,
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as ApiErrorBody;
    throw new ApiError(
      body.error?.message ?? "Something went wrong. Please try again.",
      response.status,
    );
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return ((await response.json()) as ApiEnvelope<T>).data;
}

export const api = {
  register(input: {
    name: string;
    email: string;
    password: string;
  }): Promise<Session> {
    return request("/auth/register", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  login(input: { email: string; password: string }): Promise<Session> {
    return request("/auth/login", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  events(token: string): Promise<EventItem[]> {
    return request("/events", {}, token);
  },
  manageEvents(token: string): Promise<EventItem[]> {
    return request("/events/manage", {}, token);
  },
  search(token: string, params: URLSearchParams): Promise<EventItem[]> {
    return request(`/events/search?${params.toString()}`, {}, token);
  },
  createEvent(token: string, input: Omit<EventItem, "id" | "createdAt" | "updatedAt">): Promise<EventItem> {
    return request(
      "/events",
      { method: "POST", body: JSON.stringify(input) },
      token,
    );
  },
  updateEvent(token: string, id: number, input: Partial<EventItem>): Promise<EventItem> {
    return request(
      `/events/${id}`,
      { method: "PUT", body: JSON.stringify(input) },
      token,
    );
  },
  deleteEvent(token: string, id: number): Promise<void> {
    return request(`/events/${id}`, { method: "DELETE" }, token);
  },
  addSeats(token: string, id: number, seats: number): Promise<EventItem> {
    return request(
      `/events/${id}/add-seats`,
      { method: "POST", body: JSON.stringify({ seats }) },
      token,
    );
  },
  book(token: string, id: number, tickets: number): Promise<Booking> {
    return request(
      `/events/${id}/book`,
      { method: "POST", body: JSON.stringify({ tickets }) },
      token,
    );
  },
  bookings(token: string): Promise<Booking[]> {
    return request("/bookings/me", {}, token);
  },
  cancel(token: string, id: number): Promise<Booking> {
    return request(`/bookings/${id}/cancel`, { method: "POST" }, token);
  },
};

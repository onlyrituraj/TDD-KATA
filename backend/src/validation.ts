import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().toLowerCase(),
  password: z
    .string()
    .min(8)
    .max(72)
    .regex(/[A-Z]/, "Password must contain an uppercase letter")
    .regex(/[a-z]/, "Password must contain a lowercase letter")
    .regex(/[0-9]/, "Password must contain a number"),
});

export const loginSchema = z.object({
  email: z.email().toLowerCase(),
  password: z.string().min(1),
});

const eventFields = {
  code: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(120),
  venue: z.string().trim().min(2).max(160),
  category: z.enum(["concert", "conference", "sports", "theatre", "other"]),
  startsAt: z.iso.datetime(),
  ticketPrice: z.number().int().nonnegative(),
  seatsAvailable: z.number().int().nonnegative(),
};

export const createEventSchema = z.object(eventFields);

export const updateEventSchema = z
  .object({
    code: eventFields.code.optional(),
    name: eventFields.name.optional(),
    venue: eventFields.venue.optional(),
    category: eventFields.category.optional(),
    startsAt: eventFields.startsAt.optional(),
    ticketPrice: eventFields.ticketPrice.optional(),
    seatsAvailable: eventFields.seatsAvailable.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one event field is required",
  });

export const ticketSchema = z.object({
  tickets: z.number().int().min(1),
});

export const addSeatsSchema = z.object({
  seats: z.number().int().min(1),
});

export const eventSearchSchema = z.object({
  name: z.string().trim().min(1).optional(),
  venue: z.string().trim().min(1).optional(),
  category: z.string().trim().min(1).optional(),
  from: z.iso.datetime().optional(),
  to: z.iso.datetime().optional(),
  minPrice: z.coerce.number().int().nonnegative().optional(),
  maxPrice: z.coerce.number().int().nonnegative().optional(),
});

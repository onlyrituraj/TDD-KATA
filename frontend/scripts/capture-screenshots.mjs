import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const outputDirectory = new URL("../docs/screenshots/", import.meta.url);
await mkdir(outputDirectory, { recursive: true });

const events = [
  {
    id: 1,
    code: "EVT-001",
    name: "Future Fest",
    venue: "Central Arena",
    category: "concert",
    startsAt: new Date(Date.now() + 7 * 86400000).toISOString(),
    ticketPrice: 1250,
    seatsAvailable: 84,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 2,
    code: "EVT-002",
    name: "Code & Coffee",
    venue: "Innovation Hub",
    category: "conference",
    startsAt: new Date(Date.now() + 12 * 86400000).toISOString(),
    ticketPrice: 800,
    seatsAvailable: 42,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 3,
    code: "EVT-003",
    name: "City Derby",
    venue: "National Stadium",
    category: "sports",
    startsAt: new Date(Date.now() + 18 * 86400000).toISOString(),
    ticketPrice: 2100,
    seatsAvailable: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
});
await context.route("http://localhost:4000/api/events", async (route) => {
  await route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: events }),
  });
});

const page = await context.newPage();
await page.goto("http://127.0.0.1:5173/login", { waitUntil: "domcontentloaded" });
await page.screenshot({
  path: fileURLToPath(new URL("login.png", outputDirectory)),
  fullPage: true,
});

await page.addInitScript(() => {
  localStorage.setItem(
    "seatly-session",
    JSON.stringify({
      user: {
        id: 1,
        name: "Ada Lovelace",
        email: "ada@example.com",
        role: "user",
      },
      token: "screenshot-token",
    }),
  );
});
await page.goto("http://127.0.0.1:5173/", { waitUntil: "domcontentloaded" });
await page.getByText("Future Fest").waitFor();
await page.screenshot({
  path: fileURLToPath(new URL("events.png", outputDirectory)),
  fullPage: true,
});

await browser.close();

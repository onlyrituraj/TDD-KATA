import { existsSync } from "node:fs";
import { createApp } from "./app.js";
import { createDatabase, ensureDefaultAdmin } from "./database.js";

if (existsSync(".env")) {
  process.loadEnvFile?.(".env");
}

const port = Number(process.env.PORT ?? 4000);
const databasePath = process.env.DATABASE_PATH ?? "./data/events.db";
const db = createDatabase(databasePath);
const adminEmail = (process.env.ADMIN_EMAIL ?? "admin@example.com")
  .trim()
  .toLowerCase();
if (ensureDefaultAdmin(db)) {
  console.log(`Seeded default admin account: ${adminEmail}`);
}
const app = createApp(db);

const server = app.listen(port, () => {
  console.log(`Event Ticket Booking API listening on http://localhost:${port}`);
});

function shutdown(): void {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

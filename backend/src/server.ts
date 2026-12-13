import { createApp } from "./app.js";
import { createDatabase } from "./database.js";

const port = Number(process.env.PORT ?? 4000);
const databasePath = process.env.DATABASE_PATH ?? "./data/events.db";
const db = createDatabase(databasePath);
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

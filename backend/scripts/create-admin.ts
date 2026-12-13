import { createDatabase } from "../src/database.js";
import { hashPassword } from "../src/auth.js";

function argument(name: string): string {
  const index = process.argv.indexOf(`--${name}`);
  const value = index >= 0 ? process.argv[index + 1] : undefined;
  if (!value) {
    throw new Error(`Missing required --${name} argument`);
  }
  return value;
}

const name = argument("name");
const email = argument("email").toLowerCase();
const password = argument("password");
if (password.length < 8) {
  throw new Error("Admin password must contain at least 8 characters");
}

const db = createDatabase(process.env.DATABASE_PATH ?? "./data/events.db");
try {
  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (existing) {
    throw new Error("An account already uses this email");
  }
  db.prepare(
    "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')",
  ).run(name, email, hashPassword(password));
  console.log(`Created admin account for ${email}`);
} finally {
  db.close();
}

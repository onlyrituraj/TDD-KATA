# Seatly — Event Ticket Booking System

Seatly is a full-stack event ticket booking application built for the Incubyte TDD Kata. It provides JWT-authenticated registration and login, searchable upcoming events, atomic ticket booking, owner-only cancellation, and an administrator workspace for event lifecycle management.

## Features

- Registration and login with hashed passwords and seven-day JWT sessions
- SQLite persistence with foreign keys and transactional booking/cancellation operations
- Event creation, editing, deletion, seat additions, and unique event-code validation
- Search by name, venue, category, date range, and price range
- Whole-ticket validation, capacity checks, past-event protection, and stored booking prices
- Responsive React SPA with event discovery, booking modal, booking history, and admin controls
- Clear API error messages and protected routes

## Technology

| Layer | Stack |
| --- | --- |
| Backend | Node.js, TypeScript, Express 5, SQLite (`better-sqlite3`), Zod, JWT |
| Frontend | React 19, TypeScript, React Router, Tailwind CSS, Vite |
| Tests | Vitest, Supertest, Testing Library, V8 coverage |

## Project Structure

```text
backend/
  src/
    routes/      Authentication, events, and bookings
    auth.ts      Password hashing and JWT helpers
    database.ts  Schema and SQLite setup
    app.ts       Express composition and error handling
  test/          API integration tests
frontend/
  src/
    pages/       Login, discovery, bookings, and admin screens
    components/  Shared layout and event card
    context/     Authentication state
    lib/api.ts   Typed API client
  test/          UI integration and API client tests
docs/screenshots/
```

## Local Setup

Requirements:

- Node.js 20 or newer
- npm 10 or newer

Install all workspace dependencies:

```bash
npm install
```

### Backend

Copy the environment template:

```bash
cp backend/.env.example backend/.env
```

Set `JWT_SECRET` to a long random value and `ADMIN_PASSWORD` to a unique password of at least eight characters. The backend will not start with a new database until this admin password is configured. Then start the API:

```bash
npm run dev -w backend
```

The API listens at `http://localhost:4000`. SQLite data is written to `backend/data/events.db` by default.

When the backend starts with no existing administrator account, it seeds an admin account using `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` from `backend/.env`. The default email is `admin@example.com`; no default password is provided.

You can also create additional administrator accounts:

```bash
npm run create-admin -w backend -- \
  --name "Admin User" \
  --email another-admin@example.com \
  --password "ChangeMe123!"
```

The public registration endpoint intentionally creates user accounts only. Admin accounts are provisioned separately.

### Frontend

Copy the frontend environment template:

```bash
cp frontend/.env.example frontend/.env
```

Start the SPA in a second terminal:

```bash
npm run dev -w frontend
```

Open `http://localhost:5173`.

## API

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Register a user |
| POST | `/api/auth/login` | Public | Log in |
| POST | `/api/events` | Admin | Create an event |
| GET | `/api/events` | Authenticated | List upcoming events |
| GET | `/api/events/manage` | Admin | List all events (upcoming & past) |
| GET | `/api/events/search` | Authenticated | Search and filter events |
| PUT | `/api/events/:id` | Admin | Update an event |
| DELETE | `/api/events/:id` | Admin | Delete an event |
| POST | `/api/events/:id/book` | Authenticated | Book tickets |
| POST | `/api/events/:id/add-seats` | Admin | Add seats |
| GET | `/api/bookings/me` | Authenticated | List current user's bookings |
| POST | `/api/bookings/:id/cancel` | Owner | Cancel a confirmed booking |

Authentication uses `Authorization: Bearer <token>`.

## Tests and Quality

Run all tests:

```bash
npm test
```

Run builds and lint checks:

```bash
npm run build
npm run lint
```

### Test Report

| Suite | Tests | Statements | Branches | Functions | Lines |
| --- | ---: | ---: | ---: | ---: | ---: |
| Backend integration | 14 passed | 91.23% | 75.30% | 97.29% | 91.23% |
| Frontend interaction/API | 9 passed | 84.73% | 67.56% | 86.17% | 89.31% |

The backend suite covers authentication, authorization, duplicate codes, search filters, atomic booking, seat conservation, cancellation ownership, and past-event protection. The frontend suite covers login, registration, discovery, search, booking, cancellation, responsive navigation, admin event management, and API behavior.

## Screenshots

### Login

![Seatly login page](frontend/docs/screenshots/login.png)

### Event discovery

![Seatly event discovery dashboard](frontend/docs/screenshots/events.png)

# EventHive

Backend for a community event and ticket booking platform. Organizers create events. Attendees browse events and book seats. Inventory is tracked with `available_seats`.

## Stack

- Node.js, TypeScript (`strict: true`)
- Express 5
- PostgreSQL via `pg`
- bcrypt (10 salt rounds)
- jsonwebtoken

## Setup

```bash
npm install
```

Create a `.env` file in the project root:

```env
PORT=3000
DATABASE_URL=postgresql://user:password@localhost:1234/eventhive
JWT_SECRET=your_secret
JWT_EXPIRES_IN=7d
```

Apply the schema (optional — the server also creates the tables on startup):

```bash
psql "$DATABASE_URL" -f schema.sql
```

Start the API:

```bash
npm run dev
```

## Roles

| Role | What they can do |
| --- | --- |
| `attendee` | Register, log in, browse events, book tickets, view and cancel own bookings |
| `organizer` | Everything an attendee can do, plus create, update, and delete their own events. An organizer cannot book their own event |

## Auth

Protected routes read the token from `Authorization: Bearer <token>` or `Authorization: <token>`.

JWT payload: `{ "id": <user id>, "role": "<role>" }`.

Missing, malformed, expired, or invalid token returns `401`. A valid token with the wrong role returns `403`. For routes with `:id`, a missing resource returns `404` before the ownership check returns `403`.

## API

Base path: `/api/v1`

| Method | Path | Access |
| --- | --- | --- |
| POST | `/auth/signup` | Public |
| POST | `/auth/login` | Public |
| POST | `/events` | Organizer |
| GET | `/events` | Public. 
| GET | `/events/:id` | Public. Includes nested `organizer` |
| PATCH | `/events/:id` | Event owner |
| DELETE | `/events/:id` | Event owner |
| POST | `/bookings` | Authenticated user |
| GET | `/bookings` | Authenticated user. Own bookings only, newest first |
| PATCH | `/bookings/:id/cancel` | Booking owner |

Success body:

```json
{ "success": true, "message": "Operation description", "data": {} }
```

Validation error body:

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```


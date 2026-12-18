# Seat Reservation Engine

A ticket booking backend for studying what happens when many requests try to book the same seats at once. It compares two ways to stop a seat from being sold twice: optimistic locking in PostgreSQL and a per-seat lock in Redis.

Built with AI coding tools. Srikar Kolli designed the system and directed the build.

## Architecture

One Express app in TypeScript, with booking, event, queue and admin logic split into four service classes (`BookingService`, `EventService`, `QueueService`, `AdminService`). PostgreSQL stores users, events, seats and bookings. Redis holds the per-seat booking locks and the waiting-room access tokens. Kafka carries waiting-room join messages. The client is a single-page React app on Vite with Tailwind CSS, Zustand for the cart and TanStack Query for server state.

```mermaid
graph TD
    Client[React client] -->|REST| API[Express API]
    API -->|reads and version-checked writes| DB[(PostgreSQL)]
    API -->|per-seat SET NX lock| Redis[(Redis)]
    API -->|waiting-room join| Kafka[Kafka]
    Kafka -->|consumer issues access token| Redis
```

Docker Compose runs PostgreSQL, Redis, Zookeeper and Kafka. The API and the client run locally with npm.

## How double booking is prevented

### Optimistic locking: `POST /book/optimistic` and `POST /book/batch`

Each seat row has a `version` column. A booking reads the seat, then updates it only where the version still matches the one it read, so a stale write fails and the API answers `409 Conflict`. `/book/batch` books multiple seats in one transaction and rolls back if any of them fails, which is what the client's cart uses.

### Redis lock: `POST /book/redis-lock`

Takes a lock on the seat with `SET NX` and a 5-second expiry, books the seat, then releases the lock. This route costs an extra round trip to Redis on every booking. It does not check the seat's `version` column, so it is not safe to mix with the optimistic routes against the same seats.

### Waiting room: `POST /queue/join` and `GET /queue/status`

Joining publishes a message to Kafka. The consumer currently grants a 5-minute access token as soon as it reads the message, and the booking routes do not check that token yet, so the waiting room shows the flow but does not limit who can book.

## Load test

```bash
npm run test:load
```

`src/scripts/loadTest.ts` sends 10,000 booking requests to `/book/optimistic` for 100 seats, each request picking a random seat, all started together with `Promise.all` from one Node process. It then queries the bookings table for any seat booked more than once and checks that no more than 100 seats were booked. Rejected requests come back as `409 Conflict`, which is the expected result under this much contention. This is a single-process demo; the script itself points to k6 or artillery for real distributed load.

## Known limitations

- No authentication. The booking routes take `userId` from the request body, and `POST /admin/seed` is open.
- The `bookings` table has no `UNIQUE (seat_id)` constraint. The version check, and the load test's SQL check, are what keep one booking per seat.
- The Redis lock is released by reading the key, comparing it to the `userId` and deleting it. That sequence is not atomic, so a request that runs past the 5-second expiry can delete a lock another request now holds. A per-request token with a Lua compare-and-delete would fix it.
- Error messages are returned to the client as they are.
- There are no automated tests yet. Jest is configured but unused.

## API reference

### Events
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/events` | List events. |
| `GET` | `/events/:id` | Get one event. |
| `GET` | `/events/:id/seats` | Get the seat map for an event. |

### Booking
| Method | Endpoint | Body | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/book/batch` | `{ userId, seatIds[] }` | Book multiple seats in one transaction. |
| `POST` | `/book/optimistic` | `{ userId, seatId }` | Book one seat with the version check. |
| `POST` | `/book/redis-lock` | `{ userId, seatId }` | Book one seat with a Redis lock. |

### Queue
| Method | Endpoint | Body | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/queue/join` | `{ userId, eventId }` | Join the waiting room. |
| `GET` | `/queue/status` | `?userId=...&eventId=...` | Check for an access token. |

### Other
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Health check. |
| `POST` | `/admin/seed` | Seed sample events and seats (no authentication). |

## Database schema

See `src/db/schema.sql`.

- `users`: `id`, `email` (unique), `created_at`
- `events`: `id`, `name`, `date`, `location`, `price`, `total_tickets`, `available_tickets`, `created_at`
- `seats`: `id`, `event_id`, `row`, `number`, `status` (`available`, `booked` or `held`), `version`, unique on `(event_id, row, number)`
- `bookings`: `id`, `user_id`, `seat_id`, `status`, `created_at`

## Setup

Prerequisites: Node.js 18 or newer, Docker and Docker Compose.

```bash
# 1. Start PostgreSQL, Redis, Zookeeper and Kafka
docker-compose up -d

# 2. Backend: install, create the tables and seed 10,000 test users, then start on port 3000
npm install
npm run db:init
npm run dev

# 3. Client: start the Vite dev server on port 5173 (it proxies API calls to port 3000)
cd client
npm install
npm run dev
```

## Troubleshooting

- **Kafka connection error in the console:** ignore it if you are not using the waiting room, or check that the `kafka` container is running with `docker ps`.
- **"Relation does not exist":** the tables are missing. Run `npm run db:init`.
- **The client cannot load events:** make sure the backend is running on port 3000 and that the proxy in `client/vite.config.ts` points to `http://localhost:3000`.

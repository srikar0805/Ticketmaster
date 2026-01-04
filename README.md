# 🎫 Ticketmaster Clone

> **A high-concurrency, flash-sale ready ticket booking system.**

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Status](https://img.shields.io/badge/status-active-success.svg)
![Stack](https://img.shields.io/badge/stack-PERN-orange.svg)

This project is a full-stack proof-of-concept designed to handle the extreme load of "flash sale" events (like a Taylor Swift concert), where thousands of users compete for the same seats simultaneously. It solves the classic "Double Booking" problem using advanced concurrency control mechanisms.

## 🏗️ System Architecture

The system mimics a real-world microservices-ready architecture:

```mermaid
graph TD
    User[User Client] -->|HTTP/REST| API[Express API Gateway]
    API -->|Read/Write| DB[(PostgreSQL Primary)]
    API -->|Distributed Lock| Redis[(Redis Cache)]
    API -->|Traffic Throttling| Kafka[Apache Kafka]
    
    subgraph "Concurrency Control"
        DB -- Optimistic Locking --> Version[Version Column]
        Redis -- Pessimistic Locking --> Lock[Key-Value Lock]
    end
```

---

## 🚀 Key Features

### 1. Concurrency Control Strategies
We implement two distinct strategies to prevent race conditions:

*   **Optimistic Locking (Default)**:
    *   Uses a `version` column in the PostgreSQL `seats` table.
    *   **How it works**: When updating a seat, the query checks if the `version` matches the one read at the start of the transaction.
    *   **Pros**: High performance, no database locks held during "thinking time".
    *   **Cons**: Higher failure rate for users under extreme contention (retries needed).

*   **Pessimistic / Distributed Locking**:
    *   Uses **Redis** `SETNX` (Set if Not Exists) to acquire a lock on a specific `seatId`.
    *   **How it works**: Before touching the DB, the server asks Redis "Can I hold this seat?". If yes, it proceeds; otherwise, it errors immediately.
    *   **Pros**: Guarantees simple first-come-first-served order.
    *   **Cons**: Can be slower due to extra network hop; "holding" seats can reduce throughput if users abandon carts.

### 2. Virtual Waiting Room (Queue)
*   Powered by **Apache Kafka**.
*   Users join a queue (`POST /queue/join`) and poll for status.
*   Protects the main database from being overwhelmed during traffic spikes.

### 3. Interactive Seat Map
*   **Visual Editor**: Canvas/SVG-like grid showing real-time availability.
*   **Batch Selection**: Select multiple seats and checkout in a single atomic transaction.

---

## 🛠️ Tech Stack

| Component | Technology | Description |
| :--- | :--- | :--- |
| **Frontend** | React + Vite | Fast, client-side SPA with standard implementations. |
| **Styling** | TailwindCSS | Utility-first CSS for rapid UI development. |
| **State** | Zustand + Query | Managing cart state and server-state caching. |
| **Backend** | Node.js + Express | Lightweight REST API. |
| **Database** | PostgreSQL | Relational data with ACID compliance. |
| **Caching** | Redis | Fast in-memory store for distributed locks. |
| **Messaging** | Apache Kafka | Event streaming for queue management. |

---

## 🔌 API Reference

### Events
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/events` | List all available events. |
| `GET` | `/events/:id` | Get details for a specific event. |
| `GET` | `/events/:id/seats` | Get real-time seat map for an event. |

### Booking
| Method | Endpoint | Body | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/book/batch` | `{ userId, seatIds[] }` | **Recommended**. Atomically book multiple seats. |
| `POST` | `/book/optimistic` | `{ userId, seatId }` | Book a single seat using DB versioning. |
| `POST` | `/book/redis-lock` | `{ userId, seatId }` | Book a single seat using Redis locks. |

### Queue
| Method | Endpoint | Body | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/queue/join` | `{ userId, eventId }` | Enter the waiting room. |
| `GET` | `/queue/status` | `?userId=...` | Check if it's your turn. |

---

## 💾 Database Schema

**`events`**
*   `id`: Primary Key
*   `name`, `date`, `total_tickets`

**`seats`**
*   `id`: Primary Key
*   `event_id`: FK to Events
*   `row`, `number`: Position
*   `status`: 'available' | 'booked' | 'hold'
*   `version`: **Integer** (Crucial for Optimistic Locking)

**`bookings`**
*   `id`, `user_id`, `seat_id`, `created_at`

---

## 📦 Installation & Setup

### Prerequisites
*   Node.js v18+
*   Docker & Docker Compose

### 1. Start Infrastructure
Spin up Postgres, Redis, and Kafka in containers.
```bash
docker-compose up -d
```

### 2. Backend Setup
```bash
# Install dependencies
npm install

# Initialize Database (Create tables & Seed data)
npm run db:init

# Start Server (Port 3000)
npm run dev
```

### 3. Frontend Setup
```bash
cd client

# Install dependencies
npm install

# Start Dev Server (Port 5173)
npm run dev
```

---

## 🧪 Performance & Load Testing

We include a script to simulate **10,000 concurrent users** trying to buy the same 100 tickets.

1.  **Configure Test**: Edit `src/scripts/loadTest.ts` to adjust user count.
2.  **Run Test**:
    ```bash
    npm run test:load
    ```
3.  **Analyze Results**: Look for `409 Conflict` errors—these are *good*! They mean the system successfully prevented double bookings.

---

## 🐛 Troubleshooting

**"Kafka Connection Error" in console?**
*   If you aren't using the Queue features, you can ignore this.
*   Ensure Docker container `kafka` is running: `docker ps`.

**"Relation does not exist" error?**
*   You likely haven't initialized the DB. Run `npm run db:init`.

**Frontend "Unable to load movies"?**
*   Ensure Backend is running on port 3000.
*   Check if the Proxy in `vite.config.ts` is correctly pointing to `http://localhost:3000`.

---

## 📜 License
MIT

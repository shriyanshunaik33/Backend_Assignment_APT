# Realtime Order Engine

This project was built as part of the backend engineering assignment for APT (Atypical Technologies Pvt Ltd).

The goal was to create a realtime order update system where database changes are pushed instantly to connected clients without using polling.

To achieve this, I used PostgreSQL LISTEN/NOTIFY along with Socket.IO so that whenever an order is created, updated, or deleted, all connected clients receive the update in realtime.

![Node.js](https://img.shields.io/badge/Node.js-18+-green)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-13+-blue)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4.x-black)

---

# How It Works

```text
PostgreSQL (INSERT / UPDATE / DELETE)
        │
        ▼
Trigger Function
        │
        ▼
pg_notify('orders_channel')
        │
        ▼
Node.js Backend (LISTEN)
        │
        ▼
Socket.IO WebSocket Server
        │
        ▼
Connected Clients Update Instantly
```

## Why I Used LISTEN/NOTIFY Instead of Polling

A common way to build realtime updates is polling, where the frontend or backend keeps checking the database every few seconds for changes.

While this works, it creates unnecessary database queries even when no data changes.

Instead, I used PostgreSQL LISTEN/NOTIFY which is event-driven. Whenever the `orders` table changes, PostgreSQL automatically sends a notification to the backend using `pg_notify()`.

The backend listens for these notifications and immediately broadcasts the update to all connected WebSocket clients.

This reduces unnecessary database load and makes updates almost instant.

---

# Tech Stack

Backend: Node.js + Express.js
Database: PostgreSQL
Realtime Communication: Socket.IO
Database Events: PostgreSQL Triggers + LISTEN/NOTIFY
Frontend: HTML, CSS, Vanilla JavaScript

---

## Project Structure

```
Backend_Assignment_APT/
│
├── src/
│   ├── config/
│   │    └── db.js              # DB pool + LISTEN/NOTIFY setup
│   ├── routes/
│   │    └── orderRoutes.js     # REST API endpoints
│   ├── websocket/
│   │    └── index.js           # Socket.IO initialization & broadcast
│   ├── app.js                  # Express app configuration
│   └── server.js               # Entry point - wires everything together
│
├── client/
│   ├── index.html              # Dashboard UI
│   ├── style.css               # Dark theme styles
│   └── script.js               # WebSocket client + API calls
│
├── schema.sql                  # Database schema + trigger function
├── .env                        # Environment variables
├── package.json
└── README.md
```

---

## Setup & Installation

### Prerequisites
- Node.js (v18)
- PostgreSQL (v13)

### 1. Clone the repository

```bash
git clone <repo-url>
cd Backend_Assignment_APT
```

### 2. Install dependencies

```bash
npm install
```

### 3. Create the database

```sql
CREATE DATABASE apt_orders;
```

### 4. Run the schema

```bash
psql -U postgres -d apt_orders -f schema.sql
```

This creates the `orders` table, the trigger function, and inserts some seed data.

### 5. Configure environment

Edit the `.env` file with your PostgreSQL credentials:

```env
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_password
DB_NAME=apt_orders
PG_CHANNEL=orders_channel
```

### 6. Start the server

```bash
# development (with auto-reload)
npm run dev

# production
npm start
```

Open `http://localhost:3000` in your browser to see the dashboard.

---

## API Endpoints

| Method   | Endpoint          | Description         |
|----------|-------------------|---------------------|
| `GET`    | `/api/orders`     | Get all orders      |
| `POST`   | `/api/orders`     | Create a new order  |
| `PUT`    | `/api/orders/:id` | Update an order     |
| `DELETE` | `/api/orders/:id` | Delete an order     |
| `GET`    | `/api/health`     | Server health check |

### Example — Create Order

```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -d '{"customer_name": "Rajesh Sharma", "product_name": "NIFTY 50 FUT", "status": "PENDING"}'
```

### Example — Update Status

```bash
curl -X PUT http://localhost:3000/api/orders/1 \
  -H "Content-Type: application/json" \
  -d '{"status": "CONFIRMED"}'
```

---

## WebSocket Events

| Event          | Direction       | Description                |
|----------------|-----------------|----------------------------|
| `welcome`      | Server → Client | Confirmation of connection |
| `order_update` | Server → Client | Realtime order change      |

### Event Payload Structure

```json
{
  "operation": "INSERT",
  "table": "orders",
  "data": {
    "id": 1,
    "customer_name": "Rajesh Sharma",
    "product_name": "NIFTY 50 FUT",
    "status": "PENDING",
    "updated_at": "2025-01-15T10:30:00.000Z"
  },
  "timestamp": "2025-01-15T10:30:00.000Z",
  "broadcastAt": "2025-01-15T10:30:00.001Z"
}
```

---

## Realtime Flow

1. User creates, updates, or deletes an order using the API
2. PostgreSQL trigger function runs automatically
3. `pg_notify()` sends a notification on `orders_channel`
4. Node.js backend receives the notification using `LISTEN`
5. Socket.IO broadcasts the update to all connected clients
6. Frontend updates instantly without refreshing

The frontend updates automatically in realtime without needing manual refresh or polling.

---

## Scalability Notes

This project is built as a single-server implementation, but the architecture can still scale further.

Some improvements that could be added in a larger production system:

- Redis adapter for Socket.IO when running multiple backend instances
- Rate limiting for APIs
- Authentication and authorization
- Better monitoring and logging
- Message queues for guaranteed event delivery

For this assignment, I mainly focused on building a clean realtime event-driven flow without polling.

---

## Built With
Express.js

PostgreSQL

Socket.IO

dotenv

nodemon

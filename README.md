# Production Order Dashboard


![Screenshot](screenshot.png)

A small full-stack app for manufacturing managers to view, create and update production orders.

- **Frontend:** Vue 3 + Pinia (Vite)
- **Backend:** Node.js + Express REST API
- **Database:** SQLite (better-sqlite3)
- **Tests:** Jest + Supertest

---

## Setup

Requires **Node.js 20+**.

```bash
# 1. API → http://localhost:3000
cd backend
npm install
npm run dev

# 2. UI → http://localhost:5173  (in a second terminal)
cd frontend
npm install
npm run dev
```

The SQLite file (`backend/orders.db`) and the `orders` table are created automatically on first start. Set `DB_PATH` to use a different file and `PORT` to change the API port.

Run the backend tests:

```bash
cd backend
npm test
```

---

## API

| Method | Endpoint | Description | Success | Errors |
|---|---|---|---|---|
| GET | `/api/orders?page=1&limit=10` | One page of orders, sorted by due date | 200 | 400 (bad page/limit) |
| POST | `/api/orders` | Create an order `{ productName, quantity, dueDate }` | 201 | 400 (validation) |
| PATCH | `/api/orders/:id` | Update status `{ status }` | 200 | 400 (bad id/status), 404 (not found) |
| GET | `/api/health` | Health check | 200 | – |

`GET /api/orders` response:

```json
{
  "data": [{ "id": 1, "productName": "Steel bolts", "quantity": 500, "status": "Pending", "dueDate": "2026-12-15", "createdAt": "..." }],
  "pagination": { "page": 1, "limit": 10, "total": 14, "totalPages": 2 },
  "statusCounts": { "Pending": 5, "In Progress": 5, "Completed": 4 }
}
```

**Validation rules:** product name required (max 100 characters); quantity must be a positive whole number; due date must be a real date in `YYYY-MM-DD` format; status must be `Pending`, `In Progress` or `Completed`; `page` ≥ 1; `limit` from 1 to 100. Errors come back as `{ "errors": [...] }` listing every problem at once. Unknown routes return 404, and unexpected errors return a generic 500 (details are logged, not leaked).

---

## Technical choices

- **Vue 3 (Composition API) + Pinia.** Vue 3 is the current version. Pinia is Vue's official store: simpler than Vuex, with less boilerplate.
- **Vite.** Fast dev server; its proxy forwards `/api` to Express, so there are no CORS issues in development.
- **Express.** Minimal and widely known, which is enough for three endpoints.
- **SQLite via better-sqlite3.** No database server to install, so anyone can clone the repo and run it. Its synchronous API keeps the code simple. `CHECK` constraints in the table add a second safety net behind the API validation.
- **Plain CSS with design tokens** (CSS variables) instead of a UI library, which keeps the bundle small and the styling easy to follow.

---

## Architecture

```mermaid
flowchart TD
    subgraph Browser["Browser · Vue 3"]
        C["Components<br/>OrderForm · OrderList"]
        S["Pinia store<br/>orders · pagination · statusCounts"]
        A["services/api.js<br/>fetch wrapper"]
        C -->|actions| S
        S -->|state| C
        S --> A
    end

    A -->|"HTTP / JSON<br/>GET · POST · PATCH /api/orders"| R

    subgraph API["Express API · Node.js"]
        R["routes"]
        CT["controllers<br/>status codes · errors"]
        V["validators<br/>input & pagination checks"]
        M["models<br/>SQL queries"]
        E["error handler<br/>404 · 400 · 500"]
        R --> CT
        CT --> V
        CT --> M
        CT -.->|"next(err)"| E
    end

    M --> DB[("SQLite<br/>orders.db")]
```
```

Each layer has one job:

| Layer | Responsibility |
|---|---|
| `routes/` | Map URLs to controller functions |
| `controllers/` | HTTP concerns: read the request, choose the status code, send the response |
| `validators/` | Pure input checks that return a list of errors (no Express or DB code) |
| `models/` | All SQL. The only layer that knows SQLite exists |
| `db/` | Connection, table and indexes |
| `services/api.js` (UI) | The only place the frontend calls `fetch` |
| `stores/orders.js` (UI) | Order data, pagination, loading and error state |
| `components/` (UI) | Display only; read from and act through the store |

`app.js` builds the Express app without starting it, so tests can use it directly. `server.js` only starts listening.

---

## Testing strategy

**Backend: 25 tests** (Jest + Supertest), in `backend/tests/`.

- Tests call the real Express app over HTTP (no running server needed) against an **in-memory SQLite database** (`DB_PATH=':memory:'`, set in `tests/setup.js`), so they are fast and never touch real data.
- The table is cleared before every test, so tests are independent.
- **Coverage:**
  - Listing: sorting, pagination (page 2, a page past the end), status counts across all pages, and 6 invalid `page`/`limit` values.
  - Creating: the success path, plus 8 invalid inputs (empty or missing name; negative, zero, decimal or text quantity; impossible or badly formatted date). Each one also checks that nothing was saved.
  - Updating: a successful status change, 404 for an unknown id, 400 for an unknown status (and the order stays unchanged), and 400 for a non-numeric id.
  - The health check.
- Bad-input cases use `it.each`, so each rule is tested on its own by breaking exactly one field.

---

## AI Usage Log

I have added a docx file where I wrote about AI usage
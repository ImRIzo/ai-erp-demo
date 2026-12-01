# Production Order Dashboard

**Live demo:** https://ai-erp-demo-mkpk.onrender.com
> Free Render instance: it sleeps when idle, so the first load can take about a minute, and the data resets on restart.
> And I didn't publish the deepseek api key so you can't explore the ai features.



https://github.com/user-attachments/assets/c162c1de-df9e-41f2-8146-352564acb473



A small full-stack app for manufacturing managers to view, create and update production orders, with an **AI assistant** that answers questions about orders and creates orders from plain English.

- **Frontend:** Vue 3 + Pinia (Vite)
- **Backend:** Node.js + Express REST API
- **Database:** SQLite (better-sqlite3)
- **AI:** LangChain.js + DeepSeek (`deepseek-chat`)
- **Tests:** Jest + Supertest

---

## Setup

Requires **Node.js 20+** and a [DeepSeek API key](https://platform.deepseek.com) (optional: without it, the app works normally and only the AI assistant is disabled).

```bash
# 1. API → http://localhost:3000
cd backend
npm install
echo "DEEPSEEK_API_KEY=sk-your-key" > .env   # optional, enables the AI assistant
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

## AI assistant

A chat box above the order table: 
Conversation with AI assistant to create order, order information and stuff. For example: 
"create 500 steel bolts due next saturday" or "How many orders are pending?"

**Safety by design**

- The AI **never writes to the database**. Confirm saves through the normal `POST /api/orders`, with the same validation as the manual form.
- AI output is treated as untrusted input: parsed orders go through the existing `validateNewOrder` validator.
- The AI gets **fixed, read-only tools**, not raw SQL (no text-to-SQL).
- The tool-calling loop is capped at 5 rounds, and inputs are limited to 500 characters.
- The API key stays on the server. Without it, `/api/ai/*` returns `503` and the rest of the app keeps working.

The manual **New order** form is unchanged and works without AI.

---

## API

| Method | Endpoint | Description | Success | Errors |
|---|---|---|---|---|
| GET | `/api/orders?page=1&limit=10` | One page of orders, sorted by due date | 200 | 400 (bad page/limit) |
| POST | `/api/orders` | Create an order `{ productName, quantity, dueDate }` | 201 | 400 (validation) |
| PATCH | `/api/orders/:id` | Update status `{ status }` | 200 | 400 (bad id/status), 404 (not found) |
| POST | `/api/ai/parse-order` | Turn text into an order draft `{ text }` → `{ parsedOrder, validationErrors }` (does not save) | 200 | 400 (bad text), 503 (no API key) |
| POST | `/api/ai/ask` | Answer a question about orders `{ question }` → `{ answer }` | 200 | 400 (bad question), 503 (no API key) |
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
- **Express.** Minimal and widely known, which is enough for a handful of endpoints.
- **SQLite via better-sqlite3.** No database server to install, so anyone can clone the repo and run it. Its synchronous API keeps the code simple. `CHECK` constraints in the table add a second safety net behind the API validation.
- **LangChain.js + DeepSeek.** LangChain gives structured output (Zod schema → typed order) and tool calling with little code. DeepSeek's `deepseek-chat` supports both and is low-cost.
- **Plain CSS with design tokens** (CSS variables) instead of a UI library, which keeps the bundle small and the styling easy to follow.

---

## Architecture

<img width="1900" height="1760" alt="architecture" src="https://github.com/user-attachments/assets/64737cae-7c72-417b-bd0d-44c5643c06bc" />


| Layer | Responsibility |
|---|---|
| `routes/` | Map URLs to controller functions |
| `controllers/` | HTTP concerns: read the request, choose the status code, send the response |
| `validators/` | Pure input checks that return a list of errors (no Express or DB code) |
| `models/` | All SQL. The only layer that knows SQLite exists |
| `db/` | Connection, table and indexes |
| `ai/` | DeepSeek client, order parser, read-only tools, tool-calling loop, AI routes |
| `services/api.js` (UI) | The only place the frontend calls `fetch` |
| `stores/orders.js` (UI) | Order data, pagination, loading and error state |
| `components/` (UI) | Display only; read from and act through the store. `AskPanel.vue` is the AI chat |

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

> **Note:** no automated tests have been written for the AI assistant.

---

## Scalability and Future Improvements

The application incorporates several scalability considerations, including API pagination (up to 100 records per request) to reduce response payloads, a modular backend architecture separating routes, controllers, validators, and database operations, and centralized database access that simplifies future migration from SQLite to PostgreSQL. The frontend and backend are independently deployable through REST APIs, allowing them to scale separately. Additionally, AI functionality uses dedicated endpoints and follows the existing validation and order creation workflows, keeping AI operations isolated from core business logic.

## AI Usage Log

AI usage during development is described in `_ai_usage.docx`.

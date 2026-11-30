// Opens the SQLite connection and creates the orders table if it does not exist.


module.exports = {};

const path = require('path');
const Database = require('better-sqlite3');

// Tests can set DB_PATH=':memory:' 
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', '..', 'orders.db');

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL'); // better for concurrency, read+write simultaneously 

db.exec(`
  CREATE TABLE IF NOT EXISTS orders (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    product_name TEXT    NOT NULL,
    quantity     INTEGER NOT NULL CHECK (quantity > 0),
    status       TEXT    NOT NULL DEFAULT 'Pending'
                 CHECK (status IN ('Pending', 'In Progress', 'Completed')),
    due_date     TEXT    NOT NULL,
    created_at   TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_orders_status   ON orders (status);
  CREATE INDEX IF NOT EXISTS idx_orders_due_date ON orders (due_date);
`);

module.exports = db;
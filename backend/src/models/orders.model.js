const db = require('../db/database');
const { STATUSES } = require('../validators/orders.validator');

// The columns we send back, renamed to camelCase for the API
const SELECT_COLUMNS = `
  id,
  product_name AS productName,
  quantity,
  status,
  due_date     AS dueDate,
  created_at   AS createdAt
`;

// One page of orders. "id" breaks ties between orders with the same due date, so every page has a fixed, predictable order.
function findPage({ limit, offset }) {
  return db
    .prepare(
      `SELECT ${SELECT_COLUMNS} FROM orders
       ORDER BY due_date ASC, id ASC
       LIMIT ? OFFSET ?`
    )
    .all(limit, offset);
}

function countAll() {
  return db.prepare('SELECT COUNT(*) AS total FROM orders').get().total;
}

// Returns e.g. { Pending: 2, 'In Progress': 1, Completed: 0 }
function countByStatus() {
  const rows = db
    .prepare('SELECT status, COUNT(*) AS count FROM orders GROUP BY status')
    .all();

  const counts = {};
  for (const status of STATUSES) {
    counts[status] = 0; // statuses with no orders still show up as 0
  }
  for (const row of rows) {
    counts[row.status] = row.count;
  }
  return counts;
}

function findById(id) {
  return db
    .prepare(`SELECT ${SELECT_COLUMNS} FROM orders WHERE id = ?`)
    .get(id);
}

function create({ productName, quantity, dueDate }) {
  const result = db
    .prepare(
      'INSERT INTO orders (product_name, quantity, due_date) VALUES (?, ?, ?)'
    )
    .run(productName, quantity, dueDate);

  // Read the new row back so the response includes id, status and createdAt
  return findById(result.lastInsertRowid);
}

function updateStatus(id, status) {
  const result = db
    .prepare('UPDATE orders SET status = ? WHERE id = ?')
    .run(status, id);

  // result.changes is how many rows were updated: 0 means no such order
  if (result.changes === 0) {
    return null;
  }
  return findById(id);
}


// Orders whose due date has passed and are not completed yet
function findOverdue() {
  return db
    .prepare(
      `SELECT ${SELECT_COLUMNS} FROM orders
       WHERE due_date < date('now') AND status != 'Completed'
       ORDER BY due_date ASC`
    )
    .all();
}

// Unfinished orders due between today and N days from now
function findDueWithinDays(numberOfDays) {
  return db
    .prepare(
      `SELECT ${SELECT_COLUMNS} FROM orders
       WHERE due_date BETWEEN date('now') AND date('now', '+' || ? || ' days')
         AND status != 'Completed'
       ORDER BY due_date ASC`
    )
    .all(numberOfDays);
}

module.exports = {
  findPage,
  countAll,
  countByStatus,
  findById,
  create,
  updateStatus,
  findOverdue,
  findDueWithinDays,
};

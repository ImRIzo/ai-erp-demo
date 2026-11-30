const db = require('../db/database');

const SELECT_COLUMNS = `
  id,
  product_name AS productName,
  quantity,
  status,
  due_date     AS dueDate,
  created_at   AS createdAt
`;

function findAll() {
  return db
    .prepare(`SELECT ${SELECT_COLUMNS} FROM orders ORDER BY due_date ASC`)
    .all();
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

  // Read the new row back so the response includes id, status and createdat
  return findById(result.lastInsertRowid);
}

function updateStatus(id, status) {
  const result = db
    .prepare('UPDATE orders SET status = ? WHERE id = ?')
    .run(status, id);
  if (result.changes === 0) return null; // no such order
  return findById(id);
}

module.exports = { findAll, findById, create, updateStatus };
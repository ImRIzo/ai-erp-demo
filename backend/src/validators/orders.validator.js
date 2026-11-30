// Must match the CHECK rule in database.js
const STATUSES = ['Pending', 'In Progress', 'Completed'];

// Returns a list of error messages. empty list = valid.
function validateNewOrder(body) {
  const errors = [];
  const { productName, quantity, dueDate } = body || {};

  if (typeof productName !== 'string' || productName.trim() === '') {
    errors.push('productName is required');
  } else if (productName.trim().length > 100) {
    errors.push('productname must be 100 characters or fewer');
  }

  if (!Number.isInteger(quantity) || quantity <= 0) {
    errors.push('quantity must be a positive whole number');
  }

  if (!isValidDate(dueDate)) {
    errors.push('duedate must be a real date in YYYY-MM-DD format');
  }

  return errors;
}

// True only for strings like "2026-12-15" that are real calendar dates.
function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  // "2026-02-30" becomes March 2 in JavaScript, so check it round-trips
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function validateStatusUpdate(body) {
  const errors = [];
  const { status } = body || {};
  if (!STATUSES.includes(status)) {
    errors.push(`status must be one of: ${STATUSES.join(', ')}`);
  }
  return errors;
}


// pagination ...
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

function parsePagination(query) {
  const errors = [];
  let page = 1;
  let limit = DEFAULT_LIMIT;

  // Query values always arrive as strings, e.g. "2"
  if (query.page !== undefined) {
    if (!/^\d+$/.test(query.page) || Number(query.page) < 1) {
      errors.push('page must be a whole number of 1 or more');
    } else {
      page = Number(query.page);
    }
  }

  if (query.limit !== undefined) {
    if (!/^\d+$/.test(query.limit) || Number(query.limit) < 1 || Number(query.limit) > MAX_LIMIT) {
      errors.push(`limit must be a whole number from 1 to ${MAX_LIMIT}`);
    } else {
      limit = Number(query.limit);
    }
  }

  return { errors, page, limit };
}

module.exports = { STATUSES, validateNewOrder, validateStatusUpdate, parsePagination };
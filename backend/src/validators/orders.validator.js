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

module.exports = { validateNewOrder };
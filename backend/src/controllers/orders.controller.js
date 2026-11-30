const Order = require('../models/orders.model');
const {
  validateNewOrder,
  validateStatusUpdate,
  parsePagination,
} = require('../validators/orders.validator');

function listOrders(req, res, next) {
  try {
    const { errors, page, limit } = parsePagination(req.query);
    if (errors.length > 0) {
      return res.status(400).json({ errors });
    }

    const total = Order.countAll();
    const orders = Order.findPage({ limit, offset: (page - 1) * limit });

    res.status(200).json({
      data: orders,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      statusCounts: Order.countByStatus(),
    });
  } catch (err) {
    next(err);
  }
}

function createOrder(req, res, next) {
  try {
    const errors = validateNewOrder(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ errors });
    }
    const order = Order.create({
      productName: req.body.productName.trim(),
      quantity: req.body.quantity,
      dueDate: req.body.dueDate,
    });
    res.status(201).json(order);
  } catch (err) {
    next(err);
  }
}

function updateOrderStatus(req, res, next) {
  try {
    const id = Number(req.params.id); // "7" becomes 7, "abc" becomes NaN
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ errors: ['id must be a positive whole number'] });
    }

    const errors = validateStatusUpdate(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ errors });
    }

    const order = Order.updateStatus(id, req.body.status);
    if (!order) {
      return res.status(404).json({ error: `Order ${id} not found` });
    }

    res.status(200).json(order);
  } catch (err) {
    next(err);
  }
}

module.exports = { listOrders, createOrder, updateOrderStatus };
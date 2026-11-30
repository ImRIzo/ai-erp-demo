const Order = require('../models/orders.model');
const { validateNewOrder } = require('../validators/orders.validator');

function listOrders(req, res, next) {
  try {
    res.status(200).json(Order.findAll());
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

module.exports = { listOrders, createOrder };
// TODO: GET    /api/orders      -> list orders
// TODO: POST   /api/orders      -> create an order
// TODO: PATCH  /api/orders/:id  -> update an order's status

const express = require('express');
const ordersController = require('../controllers/orders.controller');

const router = express.Router();
router.get('/', ordersController.listOrders);
router.post('/', ordersController.createOrder);
router.patch('/:id', ordersController.updateOrderStatus);

module.exports = router;
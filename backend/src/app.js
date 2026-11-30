// Builds and configures the Express app, but does NOT start listening.
// Keeping this separate from server.js lets tests import the app directly.
const express = require('express');
const cors = require('cors');
const ordersRouter = require('./routes/orders.routes');

const app = express();

app.use(cors());          // allow the Vue dev server to call this API
app.use(express.json());  // parse JSON request bodies into req.body

// Simple check that the API is up
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// All order endpoints live under /api/orders
app.use('/api/orders', ordersRouter);

// TODO: add a 404 handler and a central error handler here

module.exports = app;

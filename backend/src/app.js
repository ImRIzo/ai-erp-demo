const express = require('express');
const cors = require('cors');
const ordersRouter = require('./routes/orders.routes');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/orders', ordersRouter);

// 404: no route above matched
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler: four arguments tell Express it handles errors
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body must be valid JSON' });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

module.exports = app;
const express = require('express');
const aiController = require('./ai.controller');

const aiRouter = express.Router();

// Runs before every /api/ai/* route
aiRouter.use(aiController.requireAiConfigured);

aiRouter.post('/parse-order', aiController.requireTextField('text'), aiController.parseOrder);
aiRouter.post('/ask', aiController.requireTextField('question'), aiController.askAboutOrders);

module.exports = aiRouter;
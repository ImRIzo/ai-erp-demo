const { z } = require('zod');
const { deepSeekChatModel } = require('./llm');
const { validateNewOrder } = require('../validators/orders.validator');

// The exact shape we want DeepSeek to return
const parsedOrderSchema = z.object({
  productName: z.string().describe('Product to manufacture'),
  quantity: z.number().int().describe('Number of units, positive whole number'),
  dueDate: z.string().describe('Due date in YYYY-MM-DD format'),
});

async function parseOrderFromText(userText) {
  // Forces the model to answer as JSON matching the schema above
  const structuredOrderModel = deepSeekChatModel.withStructuredOutput(parsedOrderSchema, {
    name: 'ProductionOrder',
  });

  // The model doesn't know today's date, so we tell it ("next Friday" needs this)
  const todayDate = new Date().toISOString().slice(0, 10);

  const parsedOrder = await structuredOrderModel.invoke(
    `Today is ${todayDate}. Extract a production order from this request: "${userText}"`
  );

  // AI output is untrusted, so check it with the same validator the normal form uses
  const validationErrors = validateNewOrder(parsedOrder);

  return { parsedOrder, validationErrors };
}

module.exports = { parseOrderFromText };
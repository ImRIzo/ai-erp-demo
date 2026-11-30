const { tool } = require('@langchain/core/tools');
const { z } = require('zod');
const Order = require('../models/orders.model');

// Each tool = a normal function + a name/description the AI reads to decide when to use it

const getStatusCountsTool = tool(
  async () => JSON.stringify(Order.countByStatus()),
  {
    name: 'get_status_counts',
    description: 'Returns how many orders are Pending, In Progress and Completed.',
    schema: z.object({}),
  }
);

const getOverdueOrdersTool = tool(
  async () => JSON.stringify(Order.findOverdue()),
  {
    name: 'get_overdue_orders',
    description: 'Returns orders whose due date has passed and are not completed.',
    schema: z.object({}),
  }
);

const getOrdersDueWithinDaysTool = tool(
  async ({ numberOfDays }) => JSON.stringify(Order.findDueWithinDays(numberOfDays)),
  {
    name: 'get_orders_due_within_days',
    description: 'Returns unfinished orders due from today up to the given number of days ahead.',
    schema: z.object({
      numberOfDays: z.number().int().min(1).max(365).describe('How many days ahead to look'),
    }),
  }
);

module.exports = {
  readOnlyOrderTools: [getStatusCountsTool, getOverdueOrdersTool, getOrdersDueWithinDaysTool],
};
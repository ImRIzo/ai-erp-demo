const { isAiConfigured } = require('./llm');
const { parseOrderFromText } = require('./orderParser');
const { answerOrderQuestion } = require('./orderAssistant');

const MAX_INPUT_LENGTH = 500; // keeps prompts short and API costs low

// Middleware: if there is no API key, answer 503 instead of crashing
function requireAiConfigured(req, res, next) {
  if (!isAiConfigured) {
    return res.status(503).json({ error: 'AI is not configured on this server' });
  }
  next();
}

// Middleware factory: checks that req.body[fieldName] is non-empty text
function requireTextField(fieldName) {
  return (req, res, next) => {
    const fieldValue = req.body?.[fieldName];
    const isValidText =
      typeof fieldValue === 'string' &&
      fieldValue.trim() !== '' &&
      fieldValue.length <= MAX_INPUT_LENGTH;

    if (!isValidText) {
      return res
        .status(400)
        .json({ errors: [`${fieldName} must be text, 1-${MAX_INPUT_LENGTH} characters`] });
    }
    next();
  };
}

async function parseOrder(req, res, next) {
  try {
    const { parsedOrder, validationErrors } = await parseOrderFromText(req.body.text.trim());
    res.status(200).json({ parsedOrder, validationErrors });
  } catch (error) {
    next(error); // goes to the existing error handler in app.js -> generic 500
  }
}

async function askAboutOrders(req, res, next) {
  try {
    const answerText = await answerOrderQuestion(req.body.question.trim());
    res.status(200).json({ answer: answerText });
  } catch (error) {
    next(error);
  }
}

module.exports = { requireAiConfigured, requireTextField, parseOrder, askAboutOrders };
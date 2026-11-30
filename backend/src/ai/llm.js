const { ChatDeepSeek } = require('@langchain/deepseek');

const isAiConfigured = Boolean(process.env.DEEPSEEK_API_KEY);

const deepSeekChatModel = isAiConfigured
  ? new ChatDeepSeek({ model: 'deepseek-chat', temperature: 0, apiKey: process.env.DEEPSEEK_API_KEY })
  : null;

module.exports = { deepSeekChatModel, isAiConfigured };
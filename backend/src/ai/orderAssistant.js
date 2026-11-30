const { HumanMessage, SystemMessage, ToolMessage } = require('@langchain/core/messages');
const { deepSeekChatModel } = require('./llm');
const { readOnlyOrderTools } = require('./orderTools');

const MAX_TOOL_ROUNDS = 5; // safety limit so the loop can never run forever

async function answerOrderQuestion(userQuestion) {
  // Tell the model which tools exist (it sees their names, descriptions, schemas)
  const modelWithTools = deepSeekChatModel.bindTools(readOnlyOrderTools);

  // Lookup table: tool name -> tool, so we can run what the model asks for
  const toolsByName = Object.fromEntries(
    readOnlyOrderTools.map((orderTool) => [orderTool.name, orderTool])
  );

  const todayDate = new Date().toISOString().slice(0, 10);

  // The conversation history we keep sending back to the model
  const conversationMessages = [
    new SystemMessage(
      `You are an assistant for a production order dashboard. Today is ${todayDate}. ` +
      'Answer only using data returned by the tools. If the tools cannot answer, say so. ' +
      'Reply in short plain text. Do not use markdown, tables or bullet symbols. ' +
      'When listing orders, put each on its own line like: #7 ddf, qty 1, In Progress, due 2026-11-10.'
    ),
    new HumanMessage(userQuestion),
  ];

  for (let roundNumber = 0; roundNumber < MAX_TOOL_ROUNDS; roundNumber++) {
    const modelReply = await modelWithTools.invoke(conversationMessages);
    conversationMessages.push(modelReply);

    // No tool requested -> this is the final answer
    if (!modelReply.tool_calls || modelReply.tool_calls.length === 0) {
      return modelReply.content;
    }

    // Model asked for one or more tools -> run each and send results back
    for (const requestedToolCall of modelReply.tool_calls) {
      const selectedTool = toolsByName[requestedToolCall.name];

      let toolResultText;
      if (!selectedTool) {
        toolResultText = `Unknown tool: ${requestedToolCall.name}`;
      } else {
        try {
          toolResultText = await selectedTool.invoke(requestedToolCall.args);
        } catch (toolError) {
          // e.g. zod rejected bad arguments like numberOfDays: 9999
          toolResultText = `Tool error: ${toolError.message}`;
        }
      }

      conversationMessages.push(
        new ToolMessage({ content: toolResultText, tool_call_id: requestedToolCall.id })
      );
    }
  }

  return 'Sorry, I could not finish answering that question.';
}

module.exports = { answerOrderQuestion };
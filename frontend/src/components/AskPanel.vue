<!-- AI chat assistant: ask questions about orders, or describe a new order in plain English. -->
<!-- Uses the existing endpoints: /api/ai/ask (questions) and /api/ai/parse-order (new orders). -->
<!-- New orders are only saved when the user clicks Confirm (normal order API + validator). -->
<script setup>
import { ref, nextTick } from 'vue';
import { useOrdersStore } from '../stores/orders';
import { askOrders, parseOrderText } from '../services/api';

const store = useOrdersStore();

// Each chat item: { id, role: 'user' | 'assistant', content, proposal? }
// proposal: { order, state: 'pending' | 'saving' | 'done' | 'cancelled', resultText }
const chatItems = ref([
  {
    id: 0,
    role: 'assistant',
    content:
      'Hi! Ask me about your orders, or describe a new order (e.g. "Create 500 steel bolts due next Friday").',
  },
]);
const draftMessage = ref('');
const waitingForReply = ref(false);
const messageListElement = ref(null);
let nextChatItemId = 1;

const exampleMessages = [
  'Which orders are overdue?',
  'What is due in the next 7 days?',
  'How many orders are pending?',
  'Create 500 steel bolts due next Friday',
];

// Simple intent check: words like "create", "add", "new order" mean the user wants a new order.
const CREATE_ORDER_PATTERN = /\b(create|add|new order|place an order|make an order|schedule|need)\b/i;

function looksLikeNewOrder(messageText) {
  return CREATE_ORDER_PATTERN.test(messageText) && /\d/.test(messageText);
}

async function scrollToBottom() {
  await nextTick();
  if (messageListElement.value) {
    messageListElement.value.scrollTop = messageListElement.value.scrollHeight;
  }
}

function addChatItem(role, content, proposal = null) {
  chatItems.value.push({ id: nextChatItemId++, role, content, proposal });
  scrollToBottom();
}

async function sendMessage(messageText = draftMessage.value) {
  const trimmedMessage = messageText.trim();
  if (!trimmedMessage || waitingForReply.value) return;

  draftMessage.value = '';
  addChatItem('user', trimmedMessage);
  waitingForReply.value = true;

  try {
    if (looksLikeNewOrder(trimmedMessage)) {
      const { parsedOrder, validationErrors } = await parseOrderText(trimmedMessage);

      if (validationErrors.length > 0) {
        addChatItem(
          'assistant',
          `I couldn't build a valid order from that:\n${validationErrors.join('\n')}\nPlease add the missing details.`
        );
      } else {
        addChatItem('assistant', 'Here is the order I understood. Click Confirm to save it.', {
          order: parsedOrder,
          state: 'pending',
          resultText: '',
        });
      }
    } else {
      const response = await askOrders(trimmedMessage);
      addChatItem('assistant', response.answer || 'I have no answer for that.');
    }
  } catch (err) {
    addChatItem('assistant', `⚠️ ${err.message}`);
  } finally {
    waitingForReply.value = false;
  }
}

// Enter sends, Shift+Enter makes a new line
function handleKeydown(keyboardEvent) {
  if (keyboardEvent.key === 'Enter' && !keyboardEvent.shiftKey) {
    keyboardEvent.preventDefault();
    sendMessage();
  }
}

// Confirm = save through the NORMAL order API (same validation as the manual form)
async function confirmProposal(proposal) {
  proposal.state = 'saving';
  try {
    const createdOrder = await store.createOrder(proposal.order);
    proposal.state = 'done';
    proposal.resultText = `✅ Order #${createdOrder.id} created.`;
  } catch (err) {
    proposal.state = 'pending'; // let the user try again
    proposal.resultText = `❌ ${err.message}`;
  }
}

function cancelProposal(proposal) {
  proposal.state = 'cancelled';
  proposal.resultText = 'Cancelled.';
}
</script>

<template>
  <section class="card chat-panel" aria-labelledby="chat-heading">
    <header class="chat-header">
      <h2 id="chat-heading">✨ AI assistant</h2>
      <span class="chat-subtitle">Ask about orders or create one. New orders need your confirmation.</span>
    </header>

    <div ref="messageListElement" class="message-list" aria-live="polite">
      <div
        v-for="chatItem in chatItems"
        :key="chatItem.id"
        class="message-row"
        :class="chatItem.role"
      >
        <div class="bubble">
          <p class="bubble-text">{{ chatItem.content }}</p>

          <div v-if="chatItem.proposal" class="proposal-card" :class="chatItem.proposal.state">
            <p class="proposal-text">
              Create order: {{ chatItem.proposal.order.productName }},
              qty {{ chatItem.proposal.order.quantity }},
              due {{ chatItem.proposal.order.dueDate }}
            </p>

            <div
              v-if="chatItem.proposal.state === 'pending' || chatItem.proposal.state === 'saving'"
              class="proposal-actions"
            >
              <button
                type="button"
                class="btn-confirm"
                :disabled="chatItem.proposal.state === 'saving'"
                @click="confirmProposal(chatItem.proposal)"
              >
                {{ chatItem.proposal.state === 'saving' ? 'Saving…' : 'Confirm' }}
              </button>
              <button
                type="button"
                class="btn-cancel"
                :disabled="chatItem.proposal.state === 'saving'"
                @click="cancelProposal(chatItem.proposal)"
              >
                Cancel
              </button>
            </div>

            <p v-if="chatItem.proposal.resultText" class="proposal-result">
              {{ chatItem.proposal.resultText }}
            </p>
          </div>
        </div>
      </div>

      <div v-if="waitingForReply" class="message-row assistant">
        <div class="bubble typing">Thinking…</div>
      </div>
    </div>

    <div class="examples">
      <button
        v-for="exampleMessage in exampleMessages"
        :key="exampleMessage"
        type="button"
        class="chip"
        :disabled="waitingForReply"
        @click="sendMessage(exampleMessage)"
      >
        {{ exampleMessage }}
      </button>
    </div>

    <form class="composer" @submit.prevent="sendMessage()">
      <textarea
        v-model="draftMessage"
        rows="2"
        maxlength="500"
        placeholder="Type a message… (Enter to send, Shift+Enter for a new line)"
        aria-label="Message to AI assistant"
        @keydown="handleKeydown"
      ></textarea>
      <button type="submit" class="btn-send" :disabled="waitingForReply || !draftMessage.trim()">
        Send
      </button>
    </form>
  </section>
</template>

<style scoped>
.chat-panel {
  display: flex;
  flex-direction: column;
  padding: var(--space-4) var(--space-6) var(--space-6);
  margin-bottom: var(--space-6);
}
.chat-header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-1) var(--space-3);
  margin-bottom: var(--space-3);
}
h2 {
  font-size: 1.05rem;
}
.chat-subtitle {
  font-size: 0.85rem;
  color: var(--color-text-muted);
}

/* Conversation area */
.message-list {
  height: 340px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-bg);
}
.message-row {
  display: flex;
}
.message-row.user {
  justify-content: flex-end;
}
.bubble {
  max-width: 75%;
  padding: var(--space-2) var(--space-3);
  border-radius: 12px;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
}
.message-row.user .bubble {
  background: var(--color-primary);
  border-color: var(--color-primary);
  color: #fff;
}
.bubble-text {
  margin: 0;
  white-space: pre-line; /* show the AI's \n as real line breaks */
  line-height: 1.45;
}
.typing {
  color: var(--color-text-muted);
  font-style: italic;
}

/* Order proposal card inside an AI bubble */
.proposal-card {
  margin-top: var(--space-2);
  padding: var(--space-2) var(--space-3);
  border: 1px dashed var(--color-primary);
  border-radius: 8px;
  background: var(--progress-bg);
}
.proposal-card.done {
  border-style: solid;
  border-color: var(--completed-text);
  background: var(--completed-bg);
}
.proposal-card.cancelled {
  opacity: 0.6;
}
.proposal-text {
  margin: 0;
  font-weight: 600;
  font-size: 0.9rem;
}
.proposal-actions {
  display: flex;
  gap: var(--space-2);
  margin-top: var(--space-2);
}
.proposal-result {
  margin: var(--space-1) 0 0;
  font-size: 0.85rem;
}
.btn-confirm,
.btn-cancel,
.btn-send {
  font: inherit;
  font-weight: 600;
  border-radius: 8px;
  cursor: pointer;
}
.btn-confirm {
  padding: var(--space-1) var(--space-3);
  border: none;
  background: var(--color-primary);
  color: #fff;
}
.btn-cancel {
  padding: var(--space-1) var(--space-3);
  border: 1px solid var(--color-border);
  background: #fff;
  color: var(--color-text);
}

/* Example chips */
.examples {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: var(--space-3) 0;
}
.chip {
  font: inherit;
  font-size: 0.8rem;
  padding: var(--space-1) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  cursor: pointer;
}
.chip:hover:not(:disabled) {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

/* Message input */
.composer {
  display: flex;
  gap: var(--space-2);
  align-items: stretch;
}
.composer textarea {
  flex: 1;
  font: inherit;
  resize: vertical;
  min-height: 56px;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: #fff;
}
.composer textarea:focus-visible {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.2);
}
.btn-send {
  padding: 0 var(--space-6);
  border: none;
  background: var(--color-primary);
  color: #fff;
}
button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@media (max-width: 600px) {
  .bubble {
    max-width: 90%;
  }
  .message-list {
    height: 280px;
  }
}
</style>
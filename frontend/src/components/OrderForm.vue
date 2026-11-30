<!-- Form to create a new order (product name, quantity, due date). -->
<script setup>
import { ref } from 'vue';
import { useOrdersStore } from '../stores/orders';

const store = useOrdersStore();

// Form fields. ref() makes them reactive, so v-model can update them.
const productName = ref('');
const quantity = ref(1);
const dueDate = ref('');

const submitting = ref(false);
const errorMessage = ref('');
const successMessage = ref('');

async function handleSubmit() {
  errorMessage.value = '';
  successMessage.value = '';
  submitting.value = true;

  try {
    const order = await store.createOrder({
      productName: productName.value,
      quantity: quantity.value,
      dueDate: dueDate.value,
    });

    successMessage.value = `Order #${order.id} created.`;

    // Clear the form for the next order
    productName.value = '';
    quantity.value = 1;
    dueDate.value = '';
  } catch (err) {
    errorMessage.value = err.message;
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <section class="card panel" aria-labelledby="form-heading">
    <h2 id="form-heading">New order</h2>
    <p class="hint">Add a production order to the schedule.</p>

    <form @submit.prevent="handleSubmit" novalidate>
      <div class="field">
        <label for="productName">Product name</label>
        <input
          id="productName"
          v-model="productName"
          type="text"
          maxlength="100"
          placeholder="e.g. GTA VI"
          required
        />
      </div>

      <div class="field">
        <label for="quantity">Quantity</label>
        <input
          id="quantity"
          v-model.number="quantity"
          type="number"
          min="1"
          step="1"
          required
        />
      </div>

      <div class="field">
        <label for="dueDate">Due date</label>
        <input id="dueDate" v-model="dueDate" type="date" required />
      </div>

      <button type="submit" class="btn-primary" :disabled="submitting">
        {{ submitting ? 'Creating…' : 'Create order' }}
      </button>

      <p v-if="errorMessage" role="alert" class="message error">{{ errorMessage }}</p>
      <p v-if="successMessage" role="status" class="message success">{{ successMessage }}</p>
    </form>
  </section>
</template>

<style scoped>
.panel {
  padding: var(--space-6);
}
h2 {
  font-size: 1.05rem;
}
.hint {
  margin: var(--space-1) 0 var(--space-4);
  font-size: 0.85rem;
  color: var(--color-text-muted);
}
form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.field {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}
label {
  font-size: 0.85rem;
  font-weight: 600;
}
input {
  font: inherit;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: #fff;
  transition: border-color 0.15s, box-shadow 0.15s;
}
input:hover {
  border-color: #cbd5e1;
}
input:focus-visible {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.2);
}
.btn-primary {
  font: inherit;
  font-weight: 600;
  padding: var(--space-2) var(--space-4);
  border: none;
  border-radius: 8px;
  background: var(--color-primary);
  color: #fff;
  cursor: pointer;
  transition: background 0.15s;
}
.btn-primary:hover:not(:disabled) {
  background: var(--color-primary-hover);
}
.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.message {
  margin: 0;
  padding: var(--space-2) var(--space-3);
  border-radius: 8px;
  font-size: 0.9rem;
}
.error {
  color: var(--color-error);
  background: var(--color-error-bg);
}
.success {
  color: var(--color-success);
  background: var(--completed-bg);
}
</style>

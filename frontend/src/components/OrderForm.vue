<!-- Form to create a new order (product name, quantity, due date) -->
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
  <section aria-labelledby="form-heading">
    <h2 id="form-heading">New order</h2>

    <form @submit.prevent="handleSubmit" novalidate>
      <div class="field">
        <label for="productName">Product name</label>
        <input
          id="productName"
          v-model="productName"
          type="text"
          maxlength="100"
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

      <button type="submit" :disabled="submitting">
        {{ submitting ? 'Creating…' : 'Create order' }}
      </button>

      <p v-if="errorMessage" role="alert" class="error">{{ errorMessage }}</p>
      <p v-if="successMessage" role="status" class="success">{{ successMessage }}</p>
    </form>
  </section>
</template>

<style scoped>
form {
  display: flex;
  flex-wrap: wrap; /* fields stack on narrow screens */
  gap: 1rem;
  align-items: flex-end;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}
input,
button {
  font: inherit;
  padding: 0.4rem 0.6rem;
}
button:focus-visible,
input:focus-visible {
  outline: 2px solid #1a73e8;
  outline-offset: 2px;
}
.error {
  color: #b00020;
  width: 100%;
}
.success {
  color: #1b5e20;
  width: 100%;
}
</style>

<!-- Shows the table of orders. Reads data from the orders store. -->
<script setup>
import { onMounted, ref } from 'vue';
import { useOrdersStore } from '../stores/orders';

const store = useOrdersStore();

// Must match the STATUSES list in the backend validator
const STATUSES = ['Pending', 'In Progress', 'Completed'];

const savingId = ref(null);      // id of the order being saved right now
const statusMessage = ref('');   // success message, read out by screen readers
const statusError = ref('');     // error message for a failed update

// Load the orders once, when this component first appears on the page
onMounted(() => {
  store.fetchOrders();
});

async function changeStatus(order, event) {
  const newStatus = event.target.value;
  statusMessage.value = '';
  statusError.value = '';
  savingId.value = order.id;

  try {
    await store.updateStatus(order.id, newStatus);
    statusMessage.value = `Order #${order.id} is now ${newStatus}.`;
  } catch (err) {
    statusError.value = `Could not update order #${order.id}: ${err.message}`;
    event.target.value = order.status; // put the dropdown back to the saved value
  } finally {
    savingId.value = null;
  }
}
</script>

<template>
  <section aria-labelledby="orders-heading">
    <h2 id="orders-heading">Orders</h2>

    <p v-if="store.loading" role="status">Loading orders…</p>

    <p v-else-if="store.error" role="alert" class="error">
      Could not load orders: {{ store.error }}
    </p>

    <p v-else-if="store.orders.length === 0">No orders yet.</p>

    <template v-else>
      <p role="status" class="success">{{ statusMessage }}</p>
      <p v-if="statusError" role="alert" class="error">{{ statusError }}</p>

      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th scope="col">Order ID</th>
              <th scope="col">Product Name</th>
              <th scope="col">Quantity</th>
              <th scope="col">Status</th>
              <th scope="col">Due Date</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="order in store.orders" :key="order.id">
              <td>{{ order.id }}</td>
              <td>{{ order.productName }}</td>
              <td>{{ order.quantity }}</td>
              <td>
                <select
                  :value="order.status"
                  :aria-label="`Status for order #${order.id}, ${order.productName}`"
                  :disabled="savingId === order.id"
                  @change="changeStatus(order, $event)"
                >
                  <option v-for="s in STATUSES" :key="s" :value="s">{{ s }}</option>
                </select>
              </td>
              <td>{{ order.dueDate }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </section>
</template>

<style scoped>
.table-wrapper {
  overflow-x: auto; /* on small screens, scroll the table instead of the page */
}
table {
  width: 100%;
  border-collapse: collapse;
}
th,
td {
  text-align: left;
  padding: 0.5rem;
  border-bottom: 1px solid #ddd;
}
select {
  font: inherit;
  padding: 0.25rem;
}
select:focus-visible {
  outline: 2px solid #1a73e8;
  outline-offset: 2px;
}
.error {
  color: #b00020;
}
.success {
  color: #1b5e20;
  min-height: 1.5em; /* keeps the table from jumping when the message appears */
}
</style>

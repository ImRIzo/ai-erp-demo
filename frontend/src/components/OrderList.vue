<!-- Shows the table of orders. Reads data from the orders store. -->
<script setup>
import { onMounted } from 'vue';
import { useOrdersStore } from '../stores/orders';

const store = useOrdersStore();

// Load the orders once, when this component first appears on the page
onMounted(() => {
  store.fetchOrders();
});
</script>

<template>
  <section aria-labelledby="orders-heading">
    <h2 id="orders-heading">Orders</h2>

    <p v-if="store.loading" role="status">Loading orders…</p>

    <p v-else-if="store.error" role="alert" class="error">
      Could not load orders: {{ store.error }}
    </p>

    <p v-else-if="store.orders.length === 0">No orders yet.</p>

    <div v-else class="table-wrapper">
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
            <td>{{ order.status }}</td>
            <td>{{ order.dueDate }}</td>
          </tr>
        </tbody>
      </table>
    </div>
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
.error {
  color: #b00020;
}
</style>

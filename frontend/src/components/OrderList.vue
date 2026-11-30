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

// "In Progress" -> "status-in-progress", used to colour the status pill
function statusClass(status) {
  return 'status-' + status.toLowerCase().replace(' ', '-');
}

// "2026-12-15" -> "15 Dec 2026" (in the user's own locale)
function formatDate(isoDate) {
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
</script>

<template>
  <section class="card panel" aria-labelledby="orders-heading">
    <div class="panel-header">
      <h2 id="orders-heading">Orders</h2>
      <p role="status" class="toast">{{ statusMessage }}</p>
    </div>

    <p v-if="statusError" role="alert" class="message error">{{ statusError }}</p>

    <!-- Only show "Loading" the first time; when changing pages
         the old rows stay visible until the new ones arrive -->
    <p v-if="store.loading && store.orders.length === 0" role="status" class="empty">
      Loading orders…
    </p>

    <p v-else-if="store.error" role="alert" class="message error">
      Could not load orders: {{ store.error }}
    </p>

    <div v-else-if="store.total === 0" class="empty">
      <p class="empty-title">No orders yet</p>
      <p>Create your first production order with the form.</p>
    </div>

    <div v-else class="table-wrapper">
      <table>
        <thead>
          <tr>
            <th scope="col">Order ID</th>
            <th scope="col">Product Name</th>
            <th scope="col" class="num">Quantity</th>
            <th scope="col">Status</th>
            <th scope="col">Due Date</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="order in store.orders" :key="order.id">
            <td class="id">#{{ order.id }}</td>
            <td class="product">{{ order.productName }}</td>
            <td class="num">{{ order.quantity.toLocaleString() }}</td>
            <td>
              <select
                class="status-pill"
                :class="statusClass(order.status)"
                :value="order.status"
                :aria-label="`Status for order #${order.id}, ${order.productName}`"
                :disabled="savingId === order.id"
                @change="changeStatus(order, $event)"
              >
                <option v-for="s in STATUSES" :key="s" :value="s">{{ s }}</option>
              </select>
            </td>
            <td>
              <time :datetime="order.dueDate">{{ formatDate(order.dueDate) }}</time>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <nav
      v-if="store.totalPages > 1"
      class="pagination"
      aria-label="Orders pages"
    >
      <button
        type="button"
        class="btn-page"
        :disabled="!store.hasPrevPage || store.loading"
        @click="store.prevPage()"
      >
        ← Previous
      </button>

      <span class="page-info" aria-live="polite">
        Page {{ store.page }} of {{ store.totalPages }}
        <span class="muted">· {{ store.total }} orders</span>
      </span>

      <button
        type="button"
        class="btn-page"
        :disabled="!store.hasNextPage || store.loading"
        @click="store.nextPage()"
      >
        Next →
      </button>
    </nav>
  </section>
</template>

<style scoped>
.panel {
  padding: var(--space-6);
  min-width: 0; /* lets the table scroll inside the grid instead of overflowing */
}
.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  margin-bottom: var(--space-4);
}
h2 {
  font-size: 1.05rem;
}
.toast {
  margin: 0;
  font-size: 0.85rem;
  color: var(--color-success);
}

/* Table */
.table-wrapper {
  overflow-x: auto; /* on small screens, scroll the table instead of the page */
  margin: 0 calc(-1 * var(--space-6));
}
table {
  width: 100%;
  border-collapse: collapse;
  white-space: nowrap;
}
th {
  text-align: left;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--color-text-muted);
  background: #f8fafc;
  padding: var(--space-2) var(--space-6);
  border-top: 1px solid var(--color-border);
  border-bottom: 1px solid var(--color-border);
}
td {
  padding: var(--space-3) var(--space-6);
  border-bottom: 1px solid var(--color-border);
}
tbody tr:last-child td {
  border-bottom: none;
}
tbody tr:hover {
  background: #f8fafc;
}
.num {
  text-align: right;
  font-variant-numeric: tabular-nums; /* digits line up in columns */
}
.id {
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
}
.product {
  font-weight: 600;
}

/* Status dropdown styled as a coloured pill */
.status-pill {
  appearance: none;
  font: inherit;
  font-size: 0.8rem;
  font-weight: 600;
  padding: var(--space-1) 1.75rem var(--space-1) var(--space-3);
  border: 1px solid transparent;
  border-radius: var(--radius-pill);
  cursor: pointer;
  /* small arrow drawn with two gradients, so no image file is needed */
  background-image: linear-gradient(45deg, transparent 50%, currentColor 50%),
    linear-gradient(135deg, currentColor 50%, transparent 50%);
  background-position: right 0.85rem center, right 0.55rem center;
  background-size: 0.3rem 0.3rem;
  background-repeat: no-repeat;
}
.status-pill:disabled {
  opacity: 0.6;
  cursor: wait;
}
.status-pending {
  background-color: var(--pending-bg);
  color: var(--pending-text);
}
.status-in-progress {
  background-color: var(--progress-bg);
  color: var(--progress-text);
}
.status-completed {
  background-color: var(--completed-bg);
  color: var(--completed-text);
}
/* The open list uses normal colours so every option is readable */
.status-pill option {
  background: #fff;
  color: var(--color-text);
}

/* Phones: tighter cells and let long product names wrap,
   so more columns fit before the table needs to scroll */
@media (max-width: 600px) {
  .panel {
    padding: var(--space-4);
  }
  .table-wrapper {
    margin: 0 calc(-1 * var(--space-4));
  }
  th,
  td {
    padding: var(--space-2) var(--space-3);
  }
  .product {
    white-space: normal;
    min-width: 8rem;
  }
}

/* Pagination bar under the table */
.pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding-top: var(--space-4);
  margin-top: var(--space-2);
  border-top: 1px solid var(--color-border);
}
.page-info {
  font-size: 0.9rem;
  font-variant-numeric: tabular-nums;
}
.muted {
  color: var(--color-text-muted);
}
.btn-page {
  font: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: #fff;
  color: var(--color-text);
  cursor: pointer;
}
.btn-page:hover:not(:disabled) {
  background: #f8fafc;
  border-color: #cbd5e1;
}
.btn-page:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

/* Empty, loading and error states */
.empty {
  text-align: center;
  padding: var(--space-8) var(--space-4);
  color: var(--color-text-muted);
}
.empty p {
  margin: 0;
}
.empty-title {
  font-weight: 600;
  color: var(--color-text);
}
.message {
  margin: 0 0 var(--space-4);
  padding: var(--space-2) var(--space-3);
  border-radius: 8px;
  font-size: 0.9rem;
}
.error {
  color: var(--color-error);
  background: var(--color-error-bg);
}
</style>

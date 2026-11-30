<!-- Root component: page header, summary cards, and the two main panels. -->
<script setup>
import { computed } from 'vue';
import { useOrdersStore } from './stores/orders';
import OrderForm from './components/OrderForm.vue';
import OrderList from './components/OrderList.vue';

const store = useOrdersStore();

// Count orders per status for the summary cards.
// computed() re-calculates automatically whenever store.orders changes.
const stats = computed(() => {
  const count = (status) => store.orders.filter((o) => o.status === status).length;
  return [
    { label: 'Total orders', value: store.orders.length, tone: 'total' },
    { label: 'Pending', value: count('Pending'), tone: 'pending' },
    { label: 'In progress', value: count('In Progress'), tone: 'progress' },
    { label: 'Completed', value: count('Completed'), tone: 'completed' },
  ];
});
</script>

<template>
  <header class="app-header">
    <div class="container header-inner">
      <span class="logo" aria-hidden="true">PO</span>
      <div>
        <h1>Production Orders</h1>
        <p class="subtitle">Plan, track and update manufacturing work</p>
      </div>
    </div>
  </header>

  <main class="container">
    <section class="stats" aria-label="Order summary">
      <div v-for="stat in stats" :key="stat.label" class="card stat" :class="stat.tone">
        <span class="stat-value">{{ stat.value }}</span>
        <span class="stat-label">{{ stat.label }}</span>
      </div>
    </section>

    <div class="layout">
      <OrderForm />
      <OrderList />
    </div>
  </main>
</template>

<style scoped>
.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 var(--space-4);
}

/* Dark header bar */
.app-header {
  background: var(--color-header);
  color: #fff;
  padding: var(--space-4) 0;
  margin-bottom: var(--space-6);
}
.header-inner {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}
.logo {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 8px;
  background: var(--color-primary);
  font-weight: 700;
  letter-spacing: 0.5px;
}
h1 {
  font-size: 1.25rem;
}
.subtitle {
  margin: 0;
  font-size: 0.85rem;
  color: #94a3b8;
}

/* Summary cards: 4 across on desktop, 2 on phones */
.stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--space-4);
  margin-bottom: var(--space-6);
}
.stat {
  padding: var(--space-4);
  display: flex;
  flex-direction: column;
  border-left: 4px solid var(--color-border);
}
.stat-value {
  font-size: 1.75rem;
  font-weight: 700;
}
.stat-label {
  font-size: 0.85rem;
  color: var(--color-text-muted);
}
.stat.total { border-left-color: var(--color-primary); }
.stat.pending { border-left-color: var(--pending-text); }
.stat.progress { border-left-color: var(--progress-text); }
.stat.completed { border-left-color: var(--completed-text); }

/* Form on the left, table on the right; stacked on smaller screens */
.layout {
  display: grid;
  grid-template-columns: 320px 1fr;
  gap: var(--space-6);
  align-items: start;
  padding-bottom: var(--space-8);
}

@media (max-width: 900px) {
  .layout {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 600px) {
  .stats {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>

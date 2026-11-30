// the single place the UI keeps order data and talks to the API.
import { defineStore } from 'pinia';
import * as api from '../services/api';

export const useOrdersStore = defineStore('orders', {
  state: () => ({
    orders: [],
    loading: false,
    error: null,
  }),

  actions: {
    async fetchOrders() {
      this.loading = true;
      this.error = null;
      try {
        this.orders = await api.getOrders();
      } catch (err) {
        this.error = err.message;
      } finally {
        this.loading = false; // runs whether it worked or failed
      }
    },

    // TODO: async createOrder(order)
      async createOrder(order) {
      // No try/catch: the form catches the error and shows it
      const created = await api.createOrder(order);
      this.orders.push(created);
      this.orders.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
      return created;
    },
    
    
    // TODO: async updateStatus(id, status)
    async updateStatus(id, status) {
      const updated = await api.updateOrderStatus(id, status);
      // Swap in the order the server sent back
      const index = this.orders.findIndex((o) => o.id === id);
      if (index !== -1) {
        this.orders[index] = updated;
      }
      return updated;
    },

  },
});
// Pinia store: the single place the UI keeps order data and talks to the API.
import { defineStore } from 'pinia';
import * as api from '../services/api';

export const useOrdersStore = defineStore('orders', {
  state: () => ({
    orders: [],          // only the orders on the current page
    page: 1,
    limit: 5,
    total: 0,            // orders across ALL pages
    totalPages: 0,
    statusCounts: { Pending: 0, 'In Progress': 0, Completed: 0 },
    loading: false,
    error: null,
  }),

  getters: {
    hasPrevPage: (state) => state.page > 1,
    hasNextPage: (state) => state.page < state.totalPages,
  },

  actions: {
    async fetchOrders(page = this.page) {
      this.loading = true;
      this.error = null;
      try {
        const result = await api.getOrders(page, this.limit);

        this.orders = result.data;
        this.page = result.pagination.page;
        this.total = result.pagination.total;
        this.totalPages = result.pagination.totalPages;
        this.statusCounts = result.statusCounts;
      } catch (err) {
        this.error = err.message;
      } finally {
        this.loading = false; // runs whether it worked or failed
      }
    },

    nextPage() {
      if (this.hasNextPage) this.fetchOrders(this.page + 1);
    },

    prevPage() {
      if (this.hasPrevPage) this.fetchOrders(this.page - 1);
    },

    async createOrder(order) {
      // if it fails, the error goes back to the form, which shows it next to the inputs.
      const created = await api.createOrder(order);

      // With pagination we can't just push it into the list: the new order might belong on another page. So reload the current page (and counts).
      await this.fetchOrders();

      return created;
    },

    async updateStatus(id, status) {
      // Like createOrder, errors go back to the component that called this
      const updated = await api.updateOrderStatus(id, status);

      // Swap the old order for the updated one returned by the API
      const index = this.orders.findIndex((o) => o.id === id);
      if (index !== -1) {
        // Move one count from the old status to the new one
        this.statusCounts[this.orders[index].status]--;
        this.statusCounts[updated.status]++;
        this.orders[index] = updated;
      }

      return updated;
    },
  },
});

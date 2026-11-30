// Pinia store: the single place the UI keeps order data and talks to the API.
import { defineStore } from 'pinia';

export const useOrdersStore = defineStore('orders', {
  state: () => ({
    orders: [],
    loading: false,
    error: null,
  }),

  actions: {
    // TODO: async fetchOrders()
    // TODO: async createOrder(order)
    // TODO: async updateStatus(id, status)
  },
});

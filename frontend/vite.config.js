import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  server: {
    // Forward /api/* calls to the Express backend during development,
    // so the frontend can just call fetch('/api/orders').
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});

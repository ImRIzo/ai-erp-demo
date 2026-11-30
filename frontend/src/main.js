// Creates the Vue app, plugs in Pinia (state management), and mounts it on #app.
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import './styles/main.css';

const app = createApp(App);
app.use(createPinia());
app.mount('#app');

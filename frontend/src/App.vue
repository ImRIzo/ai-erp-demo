<!-- Root component: lays out the page and places the child components. -->
<script setup>
import OrderForm from './components/OrderForm.vue';
import OrderList from './components/OrderList.vue';
</script>

<template>
  <main>
    <h1>Production Orders</h1>
    <OrderForm />
    <OrderList />
  </main>
</template>

<style>
body {
  font-family: system-ui, sans-serif;
  margin: 0;
  padding: 1rem;
}
</style>

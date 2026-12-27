<script setup>
defineProps({ error: Object })
</script>
<template>
  <main class="wrap slab my-20" dir="rtl" lang="fa">
    <strong>{{ error.statusCode }}</strong>
    <h1>این صفحه در دسترس نیست</h1>
    <a class="action" href="/">دیجی کانکت</a> <a href="/en">English</a>
  </main>
</template>

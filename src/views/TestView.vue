<script setup lang="ts">
import { ref } from 'vue'
const msg = ref('Hello')
</script>

<template>
  <div class="max-w-2xl mx-auto px-4 py-8">
    <h1 class="text-2xl font-bold">{{ msg }}</h1>
  </div>
</template>

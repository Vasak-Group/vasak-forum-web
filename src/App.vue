<script setup lang="ts">
import { RouterView } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import AppFooter from '@/components/AppFooter.vue'
import { useAuthStore } from '@/stores/auth'
import { getPresence } from '@/composables/usePresence'

const authStore = useAuthStore()

// Initialize auth on app mount
authStore.initAuth()

// Seguimiento de presencia (usuarios en línea): heartbeat + refresco de la
// lista mientras haya sesión. Se auto-detiene al cerrar sesión.
getPresence().startAutoTracking()
</script>

<template>
  <div class="app min-h-screen flex flex-col">
    <AppHeader />
    <main class="flex-1 w-full max-w-7xl mx-auto px-4 py-6">
      <RouterView />
    </main>
    <AppFooter />
  </div>
</template>

<style scoped>
.app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
</style>
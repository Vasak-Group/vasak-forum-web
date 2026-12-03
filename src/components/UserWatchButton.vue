<script setup lang="ts">
import { ref } from 'vue'
import { watchApi } from '@/api/endpoints'
import { useAuthStore } from '@/stores/auth'

interface Props {
  userId: string
  initialStatus?: boolean
}

const props = defineProps<Props>()
const authStore = useAuthStore()

const isWatching = ref(props.initialStatus || false)
const loading = ref(false)

async function toggleWatch() {
  if (!authStore.isAuthenticated || loading.value) return
  if (authStore.user?.id === props.userId) return
  loading.value = true
  try {
    if (isWatching.value) {
      await watchApi.unwatchUser(props.userId)
      isWatching.value = false
    } else {
      await watchApi.watchUser(props.userId)
      isWatching.value = true
    }
  } catch (err) {
    console.error('Error toggling user watch:', err)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <button
    type="button"
    :class="[
      'user-watch-btn flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-150',
      isWatching
        ? 'bg-primary-soft text-primary hover:bg-primary/90'
        : 'text-tx-muted hover:text-tx hover:bg-veil',
      loading ? 'opacity-50 cursor-wait' : '',
    ]"
    @click="toggleWatch"
    :disabled="!authStore.isAuthenticated || loading || authStore.user?.id === props.userId"
    :aria-pressed="isWatching"
    :aria-label="isWatching ? 'Dejar de seguir usuario' : 'Seguir usuario'"
  >
    <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-width="2"
        :d="isWatching
          ? 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75'
          : 'M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75'"
      />
    </svg>
    <span>{{ isWatching ? 'Siguiendo' : 'Seguir' }}</span>
  </button>
</template>

<style scoped>
.user-watch-btn {
  border: 1px solid transparent;
}
.user-watch-btn:hover {
  border-color: var(--ui-border);
}
.user-watch-btn:focus-visible {
  outline: 2px solid var(--ui-focus);
  outline-offset: 2px;
}
</style>
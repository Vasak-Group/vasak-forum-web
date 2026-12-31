<script setup lang="ts">
import { ref } from 'vue'
import { watchApi } from '@/api/endpoints'
import { useAuthStore } from '@/stores/auth'
import Icon from '@/components/Icon.vue'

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
    <Icon :name="isWatching ? 'users' : 'user-plus'" class="h-4 w-4" aria-hidden="true" />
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
<script setup lang="ts">
import { ref, watch } from 'vue'
import { watchApi } from '@/api/endpoints'
import { useAuthStore } from '@/stores/auth'
import type { WatchStatusResponse } from '@/types'

interface Props {
  threadId: string
  initialStatus?: boolean
}

const props = defineProps<Props>()
const authStore = useAuthStore()

const isWatching = ref(props.initialStatus || false)
const loading = ref(false)

async function loadStatus() {
  if (!authStore.isAuthenticated) return
  try {
    const response = await watchApi.getThreadWatchStatus(props.threadId)
    isWatching.value = response.data.is_watching
  } catch (err) {
    console.error('Error loading watch status:', err)
  }
}

async function toggleWatch() {
  if (!authStore.isAuthenticated || loading.value) return
  loading.value = true
  try {
    if (isWatching.value) {
      await watchApi.unwatchThread(props.threadId)
      isWatching.value = false
    } else {
      await watchApi.watchThread(props.threadId)
      isWatching.value = true
    }
  } catch (err) {
    console.error('Error toggling watch:', err)
  } finally {
    loading.value = false
  }
}

watch(() => props.initialStatus, (val) => {
  if (val !== undefined) isWatching.value = val
})

watch(() => authStore.isAuthenticated, (val) => {
  if (val) loadStatus()
})
</script>

<template>
  <button
    type="button"
    :class="[
      'thread-watch-btn flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-150',
      isWatching
        ? 'bg-primary-soft text-primary hover:bg-primary/90'
        : 'text-tx-muted hover:text-tx hover:bg-veil',
      loading ? 'opacity-50 cursor-wait' : '',
    ]"
    @click="toggleWatch"
    :disabled="!authStore.isAuthenticated || loading"
    :aria-pressed="isWatching"
    :aria-label="isWatching ? 'Dejar de vigilar hilo' : 'Vigilar hilo'"
  >
    <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-width="2"
        :d="isWatching
          ? 'M15 12a3 3 0 11-6 0 3 3 0 016 0zM2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z'
          : 'M15 12a3 3 0 11-6 0 3 3 0 016 0zM2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z'"
      />
    </svg>
    <span>{{ isWatching ? 'Vigilando' : 'Vigilar' }}</span>
  </button>
</template>

<style scoped>
.thread-watch-btn {
  border: 1px solid transparent;
}
.thread-watch-btn:hover {
  border-color: var(--ui-border);
}
.thread-watch-btn:focus-visible {
  outline: 2px solid var(--ui-focus);
  outline-offset: 2px;
}
</style>
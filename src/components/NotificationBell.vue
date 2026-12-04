<script setup lang="ts">
import { ref, onMounted, watch, onUnmounted, computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { notificationApi } from '@/api/endpoints'
import { useAuthStore } from '@/stores/auth'
import type { NotificationType, NotificationsSummaryResponse, NotificationResponse } from '@/types'
import { formatDate } from '@/utils/date'
import { getWebSocket } from '@/composables/useWebSocket'

const router = useRouter()
const authStore = useAuthStore()

const summary = ref<NotificationsSummaryResponse | null>(null)
const isOpen = ref(false)
const loading = ref(false)
const showAll = ref(false)

// Computed for safe access in template
const unreadCount = computed(() => summary.value?.unread_count ?? 0)
const notifications = computed(() => summary.value?.notifications ?? [])
const hasNotifications = computed(() => summary.value !== null && (showAll.value ? notifications.value.length > 0 : unreadCount.value > 0 || notifications.value.length > 0))

// WebSocket unsubscribers
const wsUnsubscribers = ref<(() => void)[]>([])

const notificationIcons: Record<NotificationType, string> = {
  mention: 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z',
  reaction: 'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z',
  reply: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm0 2v12h16V6H4zm0 2h16v2H4V8z',
  solution: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
  achievement: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z',
  watch_thread: 'M15 12a3 3 0 11-6 0 3 3 0 016 0zM2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z',
  watch_user: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
}

function getNotificationIcon(type: NotificationType): string {
  return notificationIcons[type] || notificationIcons.mention
}

async function loadSummary() {
  if (!authStore.isAuthenticated) return
  loading.value = true
  try {
    const response = await notificationApi.getSummary()
    summary.value = response ?? null
  } catch (err) {
    console.error('Error loading notifications:', err)
    summary.value = null
  } finally {
    loading.value = false
  }
}

async function markAsRead(notification: NotificationResponse) {
  if (notification.read_at) return
  const s = summary.value
  if (!s) return
  try {
    await notificationApi.markAsRead(notification.id)
    s.unread_count = Math.max(0, s.unread_count - 1)
    const idx = s.notifications.findIndex(n => n.id === notification.id)
    if (idx !== -1) {
      s.notifications[idx] = { ...notification, read_at: new Date().toISOString() }
    }
  } catch (err) {
    console.error('Error marking as read:', err)
  }
}

async function markAllAsRead() {
  const s = summary.value
  if (!s || s.unread_count === 0) return
  const unreadIds = s.notifications.filter(n => !n.read_at).map(n => n.id)
  try {
    await notificationApi.markMultipleAsRead({ notification_ids: unreadIds })
    s.unread_count = 0
    s.notifications = s.notifications.map(n => ({ ...n, read_at: new Date().toISOString() }))
  } catch (err) {
    console.error('Error marking all as read:', err)
  }
}

function navigateToNotification(notification: NotificationResponse) {
  const data = notification.data || {}
  if (data.thread_id && data.category_slug && data.thread_slug) {
    router.push({
      name: 'thread',
      params: { categorySlug: data.category_slug, threadSlug: data.thread_slug },
      hash: data.post_id ? `post-${data.post_id}` : undefined,
    })
  } else if (data.thread_id) {
    router.push({ name: 'thread', params: { id: data.thread_id } })
  }
  isOpen.value = false
}

function getNotificationTitle(n: NotificationResponse): string {
  return n.title
}

function getNotificationMessage(n: NotificationResponse): string {
  return n.message
}

function getTimeAgo(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'Ahora'
  if (diffMins < 60) return `Hace ${diffMins}m`
  if (diffHours < 24) return `Hace ${diffHours}h`
  if (diffDays < 7) return `Hace ${diffDays}d`
  return formatDate(dateStr)
}

// WebSocket integration
const ws = getWebSocket()

// Setup WebSocket handlers
onMounted(() => {
  if (authStore.isAuthenticated) {
    loadSummary()

    // Start WebSocket auto-connect
    ws.startAutoConnect()

    // Handle real-time notification
    const unsubNotification = ws.on('Notification', (data: any) => {
      const notification = data.notification
      if (summary.value) {
        summary.value.unread_count += 1
        summary.value.notifications.unshift({
          ...notification,
          read_at: null,
        })
      } else {
        loadSummary()
      }
    })

    // Handle notification summary updates
    const unsubSummary = ws.on('NotificationSummary', (data: any) => {
      if (summary.value) {
        summary.value.unread_count = data.unread_count
      }
    })

    // Handle new post in watched thread
    const unsubNewPost = ws.on('NewPost', (data: any) => {
      // Optionally reload summary to get the new notification
      loadSummary()
    })

    // Store unsubscribe functions for cleanup
    wsUnsubscribers.value = [unsubNotification, unsubSummary, unsubNewPost]
  } else {
    summary.value = null
  }
})

onUnmounted(() => {
  // Cleanup WebSocket handlers
  wsUnsubscribers.value.forEach((unsub) => unsub())
  wsUnsubscribers.value = []
})

watch(() => authStore.isAuthenticated, (val) => {
  if (val) {
    loadSummary()
  } else {
    summary.value = null
  }
})

function closeDropdown(e: MouseEvent) {
  const target = e.target as HTMLElement
  if (!target.closest('.notification-dropdown')) {
    isOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', closeDropdown)
})

onUnmounted(() => {
  document.removeEventListener('click', closeDropdown)
})
</script>

<template>
  <div class="relative notification-dropdown">
    <button
      type="button"
      class="relative p-2 rounded-lg text-tx-muted hover:text-tx hover:bg-veil transition-colors"
      @click="isOpen = !isOpen"
      :aria-label="unreadCount > 0 ? `Notificaciones (${unreadCount} sin leer)` : 'Notificaciones'"
      :aria-expanded="isOpen"
    >
      <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
      </svg>
      <span v-if="unreadCount > 0" class="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-danger text-[10px] font-bold flex items-center justify-center text-on-danger" aria-hidden="true">
        {{ unreadCount > 99 ? '99+' : unreadCount }}
      </span>
    </button>

    <div
      v-if="isOpen"
      class="absolute right-0 top-full mt-2 w-96 bg-surface border border-line rounded-xl shadow-lg overflow-hidden z-50 animate-fade-in"
      role="menu"
    >
      <div class="flex items-center justify-between px-4 py-3 border-b border-line">
        <h3 class="text-sm font-semibold text-tx">Notificaciones</h3>
        <div class="flex items-center gap-2">
          <button
            v-if="unreadCount > 0"
            type="button"
            class="text-xs text-primary hover:underline"
            @click="markAllAsRead"
            :disabled="loading"
          >
            Marcar todo como leído
          </button>
          <button
            type="button"
            class="text-xs text-tx-muted hover:text-tx"
            @click="showAll = !showAll"
          >
            {{ showAll ? 'Ver solo no leídas' : 'Ver todas' }}
          </button>
        </div>
      </div>

      <div class="max-h-96 overflow-y-auto">
        <div v-if="loading" class="px-4 py-8 text-center text-tx-muted">
          <svg class="animate-spin h-6 w-6 mx-auto text-primary" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <p class="mt-2 text-sm">Cargando notificaciones...</p>
        </div>

        <div v-else-if="!hasNotifications">
          <div class="px-4 py-8 text-center text-tx-muted">
            <svg class="h-10 w-10 mx-auto text-tx-muted/50" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            <p class="mt-2 text-sm">No hay notificaciones</p>
          </div>
        </div>

        <ul v-else class="divide-y divide-line" role="list">
          <li
            v-for="notification in showAll ? notifications : notifications.filter(n => !n.read_at)"
            :key="notification.id"
            class="px-4 py-3 hover:bg-veil transition-colors cursor-pointer"
            :class="{ 'bg-veil-strong': !notification.read_at }"
            @click="() => { markAsRead(notification); navigateToNotification(notification) }"
            role="menuitem"
            tabindex="0"
            @keydown.enter="() => { markAsRead(notification); navigateToNotification(notification) }"
            @keydown.space.prevent="() => { markAsRead(notification); navigateToNotification(notification) }"
          >
            <div class="flex gap-3">
              <div class="shrink-0 flex items-center justify-center h-8 w-8 rounded-full" :class="[
                'bg-primary-soft text-primary',
                notification.read_at ? 'opacity-50' : '',
              ]">
                <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path :d="getNotificationIcon(notification.notification_type)" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" />
                </svg>
              </div>
              <div class="flex-1 min-w-0">
                <p class="text-sm font-medium text-tx" :class="{ 'font-bold': !notification.read_at }">
                  {{ getNotificationTitle(notification) }}
                </p>
                <p class="text-xs text-tx-muted truncate" :class="{ 'text-tx': !notification.read_at }">
                  {{ getNotificationMessage(notification) }}
                </p>
                <p class="mt-1 text-[10px] text-tx-muted">{{ getTimeAgo(notification.created_at) }}</p>
              </div>
              <div v-if="!notification.read_at" class="shrink-0 h-2 w-2 rounded-full bg-primary" aria-label="No leída" />
            </div>
          </li>
        </ul>
      </div>

      <div v-if="summary && summary.notifications.length > (showAll ? 10 : 5)" class="px-4 py-3 border-t border-line">
        <RouterLink
          to="/notifications"
          class="block text-center text-sm text-primary hover:underline"
        >
          Ver todas las notificaciones
        </RouterLink>
      </div>
    </div>
  </div>
</template>

<style scoped>
.animate-fade-in {
  animation: fadeIn 0.15s ease-out;
}
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(-4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
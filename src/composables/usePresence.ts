import { ref, computed } from 'vue'
import { presenceApi } from '@/api/endpoints'
import { useAuthStore } from '@/stores/auth'
import { getWebSocket } from '@/composables/useWebSocket'
import type { OnlineUser } from '@/types'

// Cada cuánto marcamos nuestra propia presencia y refrescamos la lista.
const HEARTBEAT_MS = 60_000
const REFRESH_MS = 60_000
// Ventana "en línea": un usuario cuenta como conectado si se lo vio en los
// últimos N minutos (misma idea que el bloque "Members online" de XenForo).
const WINDOW_MINUTES = 5

function createPresence() {
  const authStore = useAuthStore()

  const onlineUsers = ref<OnlineUser[]>([])
  const onlineCount = computed(() => onlineUsers.value.length)
  // loaded = ya trajimos al menos una vez la lista (para distinguir "vacío"
  // de "todavía cargando" en la UI).
  const loaded = ref(false)

  let heartbeatTimer: ReturnType<typeof setInterval> | null = null
  let refreshTimer: ReturnType<typeof setInterval> | null = null
  let authWatcher: (() => void) | null = null

  async function sendHeartbeat() {
    if (!authStore.isAuthenticated) return
    try {
      await presenceApi.heartbeat()
    } catch {
      // Silencioso: un heartbeat perdido no debe romper la UI.
    }
  }

  async function refresh() {
    if (!authStore.isAuthenticated) return
    try {
      const users = await presenceApi.listOnline(WINDOW_MINUTES)
      onlineUsers.value = users
      loaded.value = true
      // Mantenemos sincronizado el set del WebSocket para que isUserOnline()
      // (badges "En línea" en hilos/perfiles) refleje el snapshot real.
      getWebSocket().onlineUsers.value = new Set(users.map((u) => u.id))
    } catch {
      // Silencioso.
    }
  }

  async function start() {
    if (heartbeatTimer || refreshTimer) return
    await sendHeartbeat()
    await refresh()
    heartbeatTimer = setInterval(sendHeartbeat, HEARTBEAT_MS)
    refreshTimer = setInterval(refresh, REFRESH_MS)
  }

  function stop() {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer)
      heartbeatTimer = null
    }
    if (refreshTimer) {
      clearInterval(refreshTimer)
      refreshTimer = null
    }
  }

  // Arranca/detiene el seguimiento siguiendo el estado de autenticación,
  // igual que startAutoConnect() del WebSocket.
  function startAutoTracking() {
    if (authWatcher) return
    import('vue').then(({ watch }) => {
      authWatcher = watch(
        () => authStore.isAuthenticated,
        (isAuth) => {
          if (isAuth) {
            start()
          } else {
            stop()
            onlineUsers.value = []
            loaded.value = false
          }
        },
        { immediate: true },
      )
    })
  }

  return { onlineUsers, onlineCount, loaded, start, stop, refresh, startAutoTracking }
}

// Singleton compartido por toda la app.
let instance: ReturnType<typeof createPresence> | null = null

export function getPresence() {
  if (!instance) {
    instance = createPresence()
  }
  return instance
}

import { ref, onUnmounted, computed } from 'vue'
import type { Uuid } from '@/types'
import { useAuthStore } from '@/stores/auth'

// Configuration via environment variables
const WS_BASE_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:3000'
const WS_PATH = import.meta.env.VITE_WS_PATH || '/api/ws'
const RECONNECT_INTERVAL = Number(import.meta.env.VITE_WS_RECONNECT_INTERVAL) || 5000
const HEARTBEAT_INTERVAL = Number(import.meta.env.VITE_WS_HEARTBEAT_INTERVAL) || 30000

export type WsMessageType = 'PostReactionAdded' | 'ThreadReactionAdded' | 'NewPost' | 'Notification' | 'NotificationSummary' | 'ThreadWatchStatus' | 'UserWatchStatus' | 'Pong' | 'Error' | 'Subscribed' | 'Unsubscribed' | 'UserOnline'
  | 'PostReactionAdded'
  | 'ThreadReactionAdded'
  | 'NewPost'
  | 'Notification'
  | 'NotificationSummary'
  | 'ThreadWatchStatus'
  | 'UserWatchStatus'
  | 'Pong'
  | 'Error'
  | 'Subscribed'
  | 'Unsubscribed'

export interface WsMessage<T = any> {
  type: WsMessageType
  data: T
}

export interface WsNotificationData {
  notification: {
    id: string
    notification_type: string
    title: string
    message: string
    data: Record<string, any> | null
    read_at: string | null
    created_at: string
  }
}

export interface WsNotificationSummaryData {
  unread_count: number
}

export interface WsSubscribedData {
  channel: string
}

export interface WsErrorData {
  message: string
}

export interface WsPongData {}

export interface WsNewPostData {
  thread_id: string
  post: {
    id: string
    thread_id: string
    author_id: string
    content: string
    is_solution: boolean
    created_at: string
    updated_at: string
    author_username: string
    author_display_name: string | null
    author_avatar_url: string | null
    author_role: 'user' | 'moderator' | 'admin'
  }
}

export interface WsReactionData {
  post_id?: string
  thread_id?: string
  reaction_type: string
  counts: Record<string, number>
  user_reaction: string | null
}

export interface WsWatchStatusData {
  thread_id?: string
  user_id?: string
  is_watching: boolean
}

type WsMessageData =
  | WsNotificationData
  | WsNotificationSummaryData
  | WsNewPostData
  | WsReactionData
  | WsWatchStatusData
  | WsSubscribedData
  | WsErrorData
  | WsPongData
  | Record<string, any>

// Client message types
export type ClientMessageType =
  | 'SubscribeThread'
  | 'UnsubscribeThread'
  | 'SubscribeNotifications'
  | 'Ping'

interface ClientMessage {
  type: ClientMessageType
  data: {
    thread_id?: string
  }
}

interface ConnectionState {
  status: 'connecting' | 'connected' | 'disconnected' | 'reconnecting'
  lastConnected: Date | null
  reconnectAttempts: number
}

export function useWebSocket() {
  const authStore = useAuthStore()

  // Reactive state
  const ws = ref<WebSocket | null>(null)
  const connectionState = ref<ConnectionState>({
    status: 'disconnected',
    lastConnected: null,
    reconnectAttempts: 0,
  })

  // Message handlers
  const messageHandlers = ref<Map<WsMessageType, Set<(data: any) => void>>>(new Map())

  // Heartbeat
  let heartbeatInterval: ReturnType<typeof setInterval> | null = null
  let reconnectTimeout: ReturnType<typeof setTimeout> | null = null

  // Computed
  const isConnected = computed(() => connectionState.value.status === 'connected')
  const isConnecting = computed(() => connectionState.value.status === 'connecting' || connectionState.value.status === 'reconnecting')

  // Online users state
  const onlineUsers = ref<Set<Uuid>>(new Set())
  const onlineUsersCount = computed(() => onlineUsers.value.size)
  const isUserOnline = (userId: Uuid | undefined) => !!userId && onlineUsers.value.has(userId)

  // Handle incoming WebSocket messages for online status
  function handleOnlineStatus(msg: any) {
    if (msg.type === 'UserOnline') {
      if (msg.is_online) {
        onlineUsers.value.add(msg.user_id)
      } else {
        onlineUsers.value.delete(msg.user_id)
      }
    }
  }

  // Subscribe to user online/offline events from server
  function subscribeToOnlineStatus() {
    on('UserOnline', handleOnlineStatus)
  }


  // Build WebSocket URL
  function buildWsUrl(): string {
    const baseUrl = WS_BASE_URL.replace(/^http/, 'ws')
    return `${baseUrl}${WS_PATH}`
  }

  // Send message
  function send(message: ClientMessage) {
    if (ws.value?.readyState === WebSocket.OPEN) {
      ws.value.send(JSON.stringify(message))
    } else {
      console.warn('WebSocket not connected, cannot send:', message)
    }
  }

  // Subscribe to thread
  function subscribeThread(threadId: string) {
    send({ type: 'SubscribeThread', data: { thread_id: threadId } })
  }

  // Unsubscribe from thread
  function unsubscribeThread(threadId: string) {
    send({ type: 'UnsubscribeThread', data: { thread_id: threadId } })
  }

  // Subscribe to notifications
  function subscribeNotifications() {
    send({ type: 'SubscribeNotifications', data: {} })
  }

  // Ping
  function ping() {
    send({ type: 'Ping', data: {} })
  }

  // Register handler
  function on<T extends WsMessageType>(type: T, handler: (data: any) => void) {
    if (!messageHandlers.value.has(type)) {
      messageHandlers.value.set(type, new Set())
    }
    messageHandlers.value.get(type)!.add(handler)

    // Return unsubscribe function
    return () => {
      messageHandlers.value.get(type)?.delete(handler)
    }
  }

  // Handle incoming message
  function handleMessage(event: MessageEvent) {
    try {
      const msg: WsMessage = JSON.parse(event.data)
      const handlers = messageHandlers.value.get(msg.type)
      if (handlers) {
        handlers.forEach(handler => handler(msg.data))
      }

      // Handle built-in types
      switch (msg.type) {
        case 'Pong':
          // Heartbeat response
          break
        case 'Error':
          console.error('WebSocket error:', msg.data)
          break
        case 'Subscribed':
          console.log('Subscribed to:', msg.data.channel)
          break
        case 'Unsubscribed':
          console.log('Unsubscribed from:', msg.data.channel)
          break
      }
    } catch (err) {
      console.error('Failed to parse WebSocket message:', err)
    }
  }

  // Connect
  function connect() {
    if (ws.value?.readyState === WebSocket.OPEN || ws.value?.readyState === WebSocket.CONNECTING) {
      return
    }

    if (!authStore.isAuthenticated) {
      console.warn('Cannot connect WebSocket: not authenticated')
      return
    }

    connectionState.value.status = 'connecting'
    const url = buildWsUrl()
    const token = authStore.accessToken

    // Add token as query param
    const wsUrl = `${url}?token=${encodeURIComponent(token || '')}`

    try {
      ws.value = new WebSocket(wsUrl)

      ws.value.onopen = () => {
        console.log('WebSocket connected')
        connectionState.value.status = 'connected'
        connectionState.value.lastConnected = new Date()
        connectionState.value.reconnectAttempts = 0

        // Start heartbeat
        startHeartbeat()

        // Auto-subscribe to notifications
        subscribeNotifications()
      }

      ws.value.onmessage = handleMessage

      ws.value.onclose = (event) => {
        console.log('WebSocket closed:', event.code, event.reason)
        stopHeartbeat()

        if (connectionState.value.status !== 'disconnected') {
          connectionState.value.status = 'reconnecting'
          scheduleReconnect()
        }
      }

      ws.value.onerror = (error) => {
        console.error('WebSocket error:', error)
      }
    } catch (err) {
      console.error('Failed to create WebSocket:', err)
      connectionState.value.status = 'disconnected'
      scheduleReconnect()
    }
  }

  // Disconnect
  function disconnect() {
    stopHeartbeat()
    if (reconnectTimeout) {
      clearTimeout(reconnectTimeout)
      reconnectTimeout = null
    }
    if (ws.value) {
      ws.value.close(1000, 'Client disconnect')
      ws.value = null
    }
    connectionState.value.status = 'disconnected'
  }

  // Schedule reconnect
  function scheduleReconnect() {
    if (reconnectTimeout) return

    const attempts = connectionState.value.reconnectAttempts
    if (attempts >= 10) {
      console.warn('Max reconnect attempts reached')
      connectionState.value.status = 'disconnected'
      return
    }

    connectionState.value.reconnectAttempts = attempts + 1
    const delay = Math.min(RECONNECT_INTERVAL * Math.pow(1.5, attempts), 60000)

    console.log(`Reconnecting in ${delay}ms (attempt ${attempts + 1})`)

    reconnectTimeout = setTimeout(() => {
      reconnectTimeout = null
      if (authStore.isAuthenticated) {
        connect()
      }
    }, delay)
  }

  // Heartbeat
  function startHeartbeat() {
    stopHeartbeat()
    heartbeatInterval = setInterval(() => {
      if (ws.value?.readyState === WebSocket.OPEN) {
        ping()
      }
    }, HEARTBEAT_INTERVAL)
  }

  function stopHeartbeat() {
    if (heartbeatInterval) {
      clearInterval(heartbeatInterval)
      heartbeatInterval = null
    }
  }

  // Auto-connect when authenticated
  let authWatcher: (() => void) | null = null

  function startAutoConnect() {
    if (authWatcher) return
    import('vue').then(({ watch }) => {
      authWatcher = watch(
        () => authStore.isAuthenticated,
        (isAuth) => {
          if (isAuth) {
            connect()
          } else {
            disconnect()
          }
        },
        { immediate: true }
      )
    })
  }

  function stopAutoConnect() {
    if (authWatcher) {
      authWatcher()
      authWatcher = null
    }
  }

  // Cleanup on unmount
  onUnmounted(() => {
    disconnect()
  })

  return {
    // State
    ws,
    connectionState,
    isConnected,
    isConnecting,
    onlineUsers,
    onlineUsersCount,
    isUserOnline,

    // Methods
    connect,
    disconnect,
    send,
    subscribeThread,
    unsubscribeThread,
    subscribeNotifications,
    ping,
    on,
    startAutoConnect,
    stopAutoConnect,
  }
}

// Helper to create a singleton instance
let wsInstance: ReturnType<typeof useWebSocket> | null = null

export function getWebSocket() {
  if (!wsInstance) {
    wsInstance = useWebSocket()
  }
  return wsInstance
}

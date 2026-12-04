import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiBaseUrl = env.VITE_API_BASE_URL || '/api'
  const wsUrl = env.VITE_WS_URL || 'ws://localhost:3000'
  const wsPath = env.VITE_WS_PATH || '/api/ws'

  const proxyTarget = apiBaseUrl.startsWith('http')
    ? new URL(apiBaseUrl).origin
    : 'http://localhost:3000'

  const wsTarget = wsUrl.startsWith('ws')
    ? wsUrl
    : `ws://localhost:3000`

  return {
    plugins: [vue(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
        },
        // WebSocket proxy
        [wsPath]: {
          target: wsTarget,
          changeOrigin: true,
          ws: true,
        },
      },
    },
  }
})

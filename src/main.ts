import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import './style.css'
import App from './App.vue'

// El tema respeta la preferencia guardada y cae en el esquema del sistema.
let savedTheme: string | null = null
try {
  savedTheme = localStorage.getItem('vasak-theme')
} catch {
  savedTheme = null
}
const preferDark = savedTheme ? savedTheme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches
document.documentElement.classList.toggle('dark', preferDark)

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.mount('#app')

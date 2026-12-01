import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import './style.css'
import App from './App.vue'

// El tema sigue al sistema. Tailwind resuelve `dark:` con prefers-color-scheme,
// pero las reglas escritas a mano en style.css cuelgan de la clase `.dark`.
document.documentElement.classList.toggle('dark', window.matchMedia('(prefers-color-scheme: dark)').matches)

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.mount('#app')
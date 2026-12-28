import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import { library } from '@fortawesome/fontawesome-svg-core'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import {
  faUser,
  faCalendarAlt,
  faComment,
  faCheckCircle,
  faStar,
  faFlag,
  faLock,
  faThumbTack,
  faTrash,
  faEdit,
  faReply,
  faExclamationTriangle,
  faUserShield,
  faUserTie,
  faCrown,
  faMedal,
  faEye,
} from '@fortawesome/free-solid-svg-icons'
import './style.css'
import App from './App.vue'

library.add(
  faUser,
  faCalendarAlt,
  faComment,
  faCheckCircle,
  faStar,
  faFlag,
  faLock,
  faThumbTack,
  faTrash,
  faEdit,
  faReply,
  faExclamationTriangle,
  faUserShield,
  faUserTie,
  faCrown,
  faMedal,
  faEye
)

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
app.component('font-awesome-icon', FontAwesomeIcon)
app.mount('#app')

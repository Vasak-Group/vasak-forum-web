<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const router = useRouter()
const route = useRoute()

const email = ref('')
const password = ref('')
const rememberMe = ref(false)
const loading = ref(false)

const redirect = (route.query.redirect as string) || '/forum'

const handleSubmit = async (e: Event) => {
  e.preventDefault()
  loading.value = true

  try {
    await authStore.login({ email: email.value, password: password.value, remember_me: rememberMe.value })
    await router.push(redirect)
  } catch {
    // El error lo guarda el store y se muestra abajo
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-md py-6">
    <div class="card p-6 sm:p-8">
      <div class="text-center">
        <h1 class="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">Iniciar sesión</h1>
        <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">
          ¿No tenés cuenta?
          <RouterLink to="/register" class="font-medium text-indigo-600 hover:underline dark:text-indigo-400">Registrate</RouterLink>
        </p>
      </div>

      <form class="mt-6 space-y-4" @submit="handleSubmit">
        <div v-if="authStore.error" class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/30 dark:text-red-300">
          {{ authStore.error }}
        </div>

        <div>
          <label for="email" class="label">Correo electrónico</label>
          <input id="email" v-model="email" name="email" type="email" required autocomplete="email" class="input" placeholder="vos@ejemplo.com" />
        </div>

        <div>
          <label for="password" class="label">Contraseña</label>
          <input id="password" v-model="password" name="password" type="password" required autocomplete="current-password" class="input" placeholder="Tu contraseña" />
        </div>

        <label class="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
          <input id="remember_me" v-model="rememberMe" name="remember_me" type="checkbox" class="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
          Recordarme
        </label>

        <button type="submit" :disabled="loading" class="btn-primary w-full justify-center">
          {{ loading ? 'Iniciando sesión...' : 'Iniciar sesión' }}
        </button>
      </form>
    </div>
  </div>
</template>

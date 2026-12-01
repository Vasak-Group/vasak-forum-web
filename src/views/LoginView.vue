<script setup lang="ts">
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const router = useRouter()
const route = useRoute()

const email = ref('')
const password = ref('')
const rememberMe = ref(false)
const loading = ref(false)
const error = ref<string | null>(null)

const redirect = route.query.redirect as string || '/forum'

const handleSubmit = async (e: Event) => {
  e.preventDefault()
  loading.value = true
  error.value = null

  try {
    await authStore.login({ email: email.value, password: password.value, remember_me: rememberMe.value })
    await router.push(redirect)
  } catch (err: any) {
    // Error is handled in the store
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 px-4">
    <div class="max-w-md w-full space-y-8">
      <div>
        <RouterLink to="/" class="flex justify-center">
          <svg class="h-12 w-12 text-indigo-600 dark:text-indigo-400" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z"/></svg>
        </RouterLink>
        <h2 class="mt-6 text-center text-3xl font-bold text-gray-900 dark:text-white">Iniciar sesion en tu cuenta</h2>
        <p class="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">No tienes cuenta? <RouterLink to="/register" class="text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 font-medium">Registrate</RouterLink></p>
      </div>

      <form class="mt-8 space-y-6" @submit="handleSubmit">
        <div v-if="authStore.error" class="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-3 rounded-md text-sm">{{ authStore.error }}</div>

        <div class="space-y-4">
          <div><label for="email" class="sr-only">Correo electronico</label><input id="email" name="email" type="email" v-model="email" required autocomplete="email" class="appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 placeholder-gray-500 dark:placeholder-gray-400 text-gray-900 dark:text-white bg-white dark:bg-gray-800 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm" placeholder="Correo electronico" /></div>

          <div><label for="password" class="sr-only">Contrasena</label><input id="password" name="password" type="password" v-model="password" required autocomplete="current-password" class="appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 placeholder-gray-500 dark:placeholder-gray-400 text-gray-900 dark:text-white bg-white dark:bg-gray-800 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm" placeholder="Contrasena" /></div>

          <div class="flex items-center justify-between">
            <div class="flex items-center"><input id="remember_me" name="remember_me" type="checkbox" v-model="rememberMe" class="h-4 w-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500" /><label for="remember_me" class="ml-2 block text-sm text-gray-700 dark:text-gray-300">Recordarme</label></div>
            <RouterLink to="/forgot-password" class="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-500">Olvidaste tu contrasena?</RouterLink>
          </div>
        </div>

        <div><button type="submit" :disabled="loading" class="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"><span v-if="loading" class="absolute left-0 inset-y-0 flex items-center pl-4"><svg class="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" /><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg></span>{{ loading ? 'Iniciando sesion...' : 'Iniciar sesion' }}</button></div>
      </form>

      <p class="text-center text-sm text-gray-600 dark:text-gray-400">Al continuar, aceptas nuestros <RouterLink to="/terms" class="text-indigo-600 hover:text-indigo-500">Terminos de servicio</RouterLink> y <RouterLink to="/privacy" class="text-indigo-600 hover:text-indigo-500">Politica de privacidad</RouterLink></p>
    </div>
  </div>
</template>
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
  <div class="mx-auto max-w-md py-6 px-4">
    <div class="card p-6 sm:p-8">
      <div class="text-center">
        <h1 class="text-2xl font-bold tracking-tight text-tx">Iniciar sesión</h1>
        <p class="mt-1 text-sm text-tx-muted">
          ¿No tenés cuenta?
          <RouterLink to="/register" class="font-medium text-primary hover:underline">Registrate</RouterLink>
        </p>
      </div>

      <form class="mt-6 space-y-4" @submit="handleSubmit">
        <div v-if="authStore.error" class="rounded-lg border border-danger/50 bg-danger/10 px-4 py-3 text-sm text-danger">
          {{ authStore.error }}
        </div>

        <div>
          <label for="email" class="label">Correo electrónico</label>
          <input id="email" v-model="email" name="email" type="email" required autocomplete="email" class="input touch-target" placeholder="vos@ejemplo.com" />
        </div>

        <div>
          <label for="password" class="label">Contraseña</label>
          <input id="password" v-model="password" name="password" type="password" required autocomplete="current-password" class="input touch-target" placeholder="Tu contraseña" />
        </div>

        <label class="flex items-center gap-2 text-sm text-tx-muted touch-target">
          <input id="remember_me" v-model="rememberMe" name="remember_me" type="checkbox" class="h-4 w-4 rounded border-line-strong text-primary focus:ring-primary" />
          Recordarme
        </label>

        <button type="submit" :disabled="loading" class="btn-primary w-full justify-center touch-target">
          {{ loading ? 'Iniciando sesión...' : 'Iniciar sesión' }}
        </button>
      </form>
    </div>
  </div>
</template>

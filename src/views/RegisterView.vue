<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const router = useRouter()

const email = ref('')
const username = ref('')
const password = ref('')
const confirmPassword = ref('')
const displayName = ref('')
const loading = ref(false)
const error = ref<string | null>(null)

const handleSubmit = async (e: Event) => {
  e.preventDefault()

  if (password.value !== confirmPassword.value) {
    error.value = 'Las contraseñas no coinciden'
    return
  }

  loading.value = true
  error.value = null

  try {
    await authStore.register({
      email: email.value,
      username: username.value,
      password: password.value,
      display_name: displayName.value || undefined,
    })
    await router.push({ name: 'forum' })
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
        <h1 class="text-2xl font-bold tracking-tight text-tx">Crear tu cuenta</h1>
        <p class="mt-1 text-sm text-tx-muted">
          ¿Ya tenés cuenta?
          <RouterLink to="/login" class="font-medium text-primary hover:underline">Iniciá sesión</RouterLink>
        </p>
      </div>

      <form class="mt-6 space-y-4" @submit="handleSubmit">
        <div v-if="error || authStore.error" class="rounded-lg border border-danger/50 bg-danger/10 px-4 py-3 text-sm text-danger">
          {{ error || authStore.error }}
        </div>

        <div>
          <label for="email" class="label">Correo electrónico</label>
          <input id="email" v-model="email" name="email" type="email" required autocomplete="email" class="input touch-target" placeholder="vos@ejemplo.com" />
        </div>

        <div>
          <label for="username" class="label">Nombre de usuario</label>
          <input id="username" v-model="username" name="username" type="text" required autocomplete="username" class="input touch-target" placeholder="tu_usuario" />
        </div>

        <div>
          <label for="display_name" class="label">Nombre para mostrar <span class="text-tx-muted">(opcional)</span></label>
          <input id="display_name" v-model="displayName" name="display_name" type="text" autocomplete="name" class="input touch-target" placeholder="Cómo te van a ver" />
        </div>

        <div>
          <label for="password" class="label">Contraseña</label>
          <input id="password" v-model="password" name="password" type="password" required autocomplete="new-password" class="input touch-target" placeholder="Mínimo 8 caracteres" />
        </div>

        <div>
          <label for="confirm_password" class="label">Confirmar contraseña</label>
          <input id="confirm_password" v-model="confirmPassword" name="confirm_password" type="password" required autocomplete="new-password" class="input touch-target" placeholder="Repetí la contraseña" />
        </div>

        <button type="submit" :disabled="loading" class="btn-primary w-full justify-center touch-target">
          {{ loading ? 'Creando cuenta...' : 'Crear cuenta' }}
        </button>
      </form>
    </div>
  </div>
</template>

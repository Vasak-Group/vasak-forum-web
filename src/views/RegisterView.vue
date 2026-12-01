<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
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
    error.value = 'Las contrasenas no coinciden'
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
  } catch (err: any) {
    // Error handled in store
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="container">
    <div class="card">
      <div class="header">
        <RouterLink to="/" class="logo"><svg fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z"/></svg></RouterLink>
        <h2>Crear tu cuenta</h2>
        <p>Ya tienes cuenta? <RouterLink to="/login">Inicia sesion</RouterLink></p>
      </div>

      <form @submit="handleSubmit" class="form">
        <div v-if="authStore.error" class="alert alert-error">{{ authStore.error }}</div>

        <div class="form-fields">
          <div class="form-field"><label for="email" class="label">Correo electronico</label><input id="email" name="email" type="email" v-model="email" required autocomplete="email" class="input" placeholder="Correo electronico" /></div>
          <div class="form-field"><label for="username" class="label">Nombre de usuario</label><input id="username" name="username" type="text" v-model="username" required autocomplete="username" class="input" placeholder="Nombre de usuario" /></div>
          <div class="form-field"><label for="display_name" class="label">Nombre para mostrar (opcional)</label><input id="display_name" name="display_name" type="text" v-model="displayName" autocomplete="name" class="input" placeholder="Nombre para mostrar (opcional)" /></div>
          <div class="form-field"><label for="password" class="label">Contrasena</label><input id="password" name="password" type="password" v-model="password" required autocomplete="new-password" class="input" placeholder="Contrasena (min. 8 caracteres)" /></div>
          <div class="form-field"><label for="confirm_password" class="label">Confirmar contrasena</label><input id="confirm_password" name="confirm_password" type="password" v-model="confirmPassword" required autocomplete="new-password" class="input" placeholder="Confirmar contrasena" /></div>
        </div>

        <div class="form-actions"><button type="submit" :disabled="loading" class="btn-primary"><span v-if="loading" class="spinner"></span>{{ loading ? 'Creando cuenta...' : 'Crear cuenta' }}</button></div>
      </form>

      <p class="footer">Al continuar, aceptas nuestros <RouterLink to="/terms">Terminos de servicio</RouterLink> y <RouterLink to="/privacy">Politica de privacidad</RouterLink></p>
    </div>
  </div>
</template>

<style scoped>
.container { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: var(--color-bg); padding: 0 16px; }
.card { width: 100%; max-width: 448px; background: var(--color-surface); border: 1px solid var(--color-border); border-radius: 12px; padding: 32px; }
.header { text-align: center; margin-bottom: 24px; }
.logo { display: inline-flex; width: 48px; height: 48px; color: var(--color-primary); margin-bottom: 16px; }
.header h2 { font-size: 1.875rem; font-weight: 700; color: var(--color-text); margin: 0 0 8px; }
.header p { font-size: 14px; color: var(--color-text-muted); margin: 0; }
.header a { color: var(--color-primary); font-weight: 500; text-decoration: underline; }
.form { margin-top: 24px; display: flex; flex-direction: column; gap: 24px; }
.form-fields { display: flex; flex-direction: column; gap: 16px; }
.form-field { display: flex; flex-direction: column; gap: 6px; }
.label { font-size: 14px; font-weight: 500; color: var(--color-text-muted); }
.input { width: 100%; padding: 12px 16px; border: 1px solid var(--color-border); border-radius: 8px; font-size: 14px; color: var(--color-text); background: var(--color-surface); transition: all 0.2s; box-sizing: border-box; }
.input:focus { outline: none; border-color: var(--color-primary); box-shadow: 0 0 0 3px var(--color-primary-light); }
.form-actions { display: flex; justify-content: center; }
.btn-primary { background: var(--color-primary); color: white; border: none; padding: 14px 24px; border-radius: 8px; font-size: 14px; font-weight: 500; cursor: pointer; transition: all 0.2s; display: flex; align-items: center; justify-content: center; gap: 8px; min-width: 200px; }
.btn-primary:hover:not(:disabled) { background: var(--color-primary-dark); }
.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
.spinner { width: 20px; height: 20px; border: 2px solid transparent; border-top-color: white; border-radius: 50%; animation: spin 1s linear infinite; }
@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
.footer { text-align: center; font-size: 14px; color: var(--color-text-muted); margin-top: 24px; }
.footer a { color: var(--color-primary); text-decoration: underline; }
.alert { padding: 12px 16px; border-radius: 8px; font-size: 14px; }
.alert-error { background: var(--color-danger-light); border: 1px solid var(--color-danger-border); color: var(--color-danger-text); }
</style>
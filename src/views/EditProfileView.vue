<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const router = useRouter()

const displayName = ref('')
const bio = ref('')
const avatarUrl = ref('')
const loading = ref(false)
const error = ref<string | null>(null)
const success = ref(false)

onMounted(() => {
  if (authStore.user) {
    displayName.value = authStore.user.display_name || ''
    bio.value = authStore.user.bio || ''
    avatarUrl.value = authStore.user.avatar_url || ''
  }
})

const handleSubmit = async (e: Event) => {
  e.preventDefault()
  loading.value = true
  error.value = null
  success.value = false

  try {
    await authStore.updateProfile({
      display_name: displayName.value || undefined,
      bio: bio.value || undefined,
      avatar_url: avatarUrl.value || undefined,
    })
    success.value = true
    setTimeout(() => { success.value = false }, 3000)
  } catch (err: any) {
    error.value = err.response?.data?.error || 'Error al actualizar perfil'
  } finally {
    loading.value = false
  }
}

const goBack = () => { router.push({ name: 'profile' }) }
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between mb-6">
      <h1 class="text-2xl font-bold text-tx">Editar perfil</h1>
      <button @click="goBack" class="p-2 rounded-lg text-tx-muted hover:text-primary hover:bg-veil transition-colors touch-target">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h17.8" /></svg>
      </button>
    </div>

    <form @submit="handleSubmit" class="card p-6">
      <div v-if="error" class="mb-4 p-3 bg-danger/10 border border-danger/50 text-danger rounded-lg text-sm">{{ error }}</div>
      <div v-if="success" class="mb-4 p-3 bg-success/10 border border-success/50 text-success rounded-lg text-sm">Perfil actualizado correctamente</div>

      <div class="space-y-6">
        <div>
          <label for="display_name" class="label">Nombre para mostrar</label>
          <input id="display_name" type="text" v-model="displayName" maxlength="50" class="input touch-target" placeholder="Tu nombre para mostrar" />
          <p class="mt-1 text-xs text-tx-muted">Este nombre se mostrara publicamente en tu perfil y en tus publicaciones.</p>
        </div>

        <div>
          <label for="bio" class="label">Biografia</label>
          <textarea id="bio" v-model="bio" rows="4" maxlength="500" class="input touch-target" placeholder="Cuéntanos algo sobre ti..."></textarea>
          <p class="mt-1 text-xs text-tx-muted">Una breve descripcion sobre ti. Maximo 500 caracteres.</p>
        </div>

        <div>
          <label for="avatar_url" class="label">URL del avatar (opcional)</label>
          <input id="avatar_url" type="url" v-model="avatarUrl" class="input touch-target" placeholder="https://ejemplo.com/avatar.png" />
          <p class="mt-1 text-xs text-tx-muted">URL de una imagen para usar como avatar. Deja vacio para usar las iniciales de tu nombre.</p>
        </div>

        <div class="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-4 border-t border-line">
          <button type="button" @click="goBack" class="btn-secondary touch-target">Cancelar</button>
          <button type="submit" :disabled="loading" class="btn-primary touch-target">{{ loading ? 'Guardando...' : 'Guardar cambios' }}</button>
        </div>
      </div>
    </form>
  </div>
</template>
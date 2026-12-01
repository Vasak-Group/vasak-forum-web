<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { threadApi, categoryApi } from '@/api/endpoints'
import { useAuthStore } from '@/stores/auth'
import type { Category } from '@/types'

const authStore = useAuthStore()
const router = useRouter()

const title = ref('')
const content = ref('')
const categoryId = ref<string | null>(null)
const categories = ref<Category[]>([])
const submitting = ref(false)
const error = ref<string | null>(null)

onMounted(async () => {
  try {
    const response = await categoryApi.list({ include_inactive: false })
    categories.value = response as any
    if (categories.value.length > 0) categoryId.value = categories.value[0].id
  } catch (err: any) { console.error('Error loading categories:', err) }
})

const handleSubmit = async (e: Event) => {
  e.preventDefault()
  if (!title.value.trim() || !content.value.trim() || !categoryId.value) { error.value = 'Por favor completa todos los campos'; return }
  submitting.value = true; error.value = null
  try {
    const response = await threadApi.create({ title: title.value, content: content.value, category_id: categoryId.value! })
    const thread = response.data
    router.push({ name: 'thread', params: { categorySlug: thread.category_slug, threadSlug: thread.slug } })
  } catch (err: any) { error.value = err.response?.data?.error || 'Error al crear el hilo' }
  finally { submitting.value = false }
}
</script>

<template>
  <div class="container">
    <header class="page-header">
      <h1 class="page-title">Crear nuevo hilo</h1>
      <p class="page-subtitle">Comparte tu conocimiento o haz una pregunta a la comunidad</p>
    </header>

    <form @submit="handleSubmit" class="card">
      <div v-if="error" class="alert alert-error">{{ error }}</div>

      <div class="form-field"><label for="category" class="label">Categoria <span class="required">*</span></label><select v-model="categoryId" required class="input"><option value="" disabled>Selecciona una categoria</option><option v-for="cat in categories" :key="cat.id" :value="cat.id">{{ cat.name }}</option></select></div>

      <div class="form-field"><label for="title" class="label">Titulo <span class="required">*</span></label><input id="title" type="text" v-model="title" required maxlength="200" class="input" placeholder="Titulo descriptivo para tu hilo" /><p class="helper-text">Maximo 200 caracteres. Se especifico para obtener mejores respuestas.</p></div>

      <div class="form-field"><label for="content" class="label">Contenido <span class="required">*</span></label><textarea id="content" v-model="content" required rows="10" class="input" placeholder="Explica tu pregunta o tema con detalle. Puedes usar Markdown para formatear."></textarea><p class="helper-text">Puedes usar <a href="https://www.markdownguide.org/basic-syntax/" target="_blank" rel="noopener noreferrer">Markdown</a> para formatear tu texto.</p></div>

      <div class="form-actions"><RouterLink to="/forum" class="btn-secondary">Cancelar</RouterLink><button type="submit" :disabled="submitting" class="btn-primary">{{ submitting ? 'Publicando...' : 'Publicar hilo' }}</button></div>
    </form>
  </div>
</template>

<style scoped>
.container { max-width: 800px; margin: 0 auto; padding: 0 16px; }
.page-header { margin-bottom: 24px; }
.page-title { font-size: 1.875rem; font-weight: 700; color: var(--color-text); margin: 0 0 4px; }
.page-subtitle { color: var(--color-text-muted); margin: 0; }
.card { background: var(--color-surface); border: 1px solid var(--color-border); border-radius: 12px; padding: 24px; }
.form-field { margin-bottom: 20px; }
.label { display: block; font-size: 14px; font-weight: 500; color: var(--color-text-muted); margin-bottom: 6px; }
.required { color: #ef4444; margin-left: 4px; }
.input { width: 100%; padding: 12px 16px; border: 1px solid var(--color-border); border-radius: 8px; font-size: 14px; color: var(--color-text); background: var(--color-surface); transition: all 0.2s; box-sizing: border-box; }
.input:focus { outline: none; border-color: var(--color-primary); box-shadow: 0 0 0 3px var(--color-primary-light); }
.helper-text { font-size: 12px; color: var(--color-text-muted); margin-top: 6px; }
.helper-text a { color: var(--color-primary); text-decoration: underline; }
.form-actions { display: flex; justify-content: flex-end; gap: 12px; margin-top: 24px; padding-top: 16px; border-top: 1px solid var(--color-border); }
.btn-primary { background: var(--color-primary); color: white; border: none; padding: 12px 24px; border-radius: 8px; font-size: 14px; font-weight: 500; cursor: pointer; transition: all 0.2s; }
.btn-primary:hover:not(:disabled) { background: var(--color-primary-dark); }
.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-secondary { background: var(--color-bg-muted); color: var(--color-text); border: 1px solid var(--color-border); padding: 12px 24px; border-radius: 8px; font-size: 14px; font-weight: 500; cursor: pointer; transition: all 0.2s; text-decoration: none; display: inline-flex; align-items: center; }
.btn-secondary:hover { background: var(--color-border); }
.alert { padding: 12px 16px; border-radius: 8px; font-size: 14px; margin-bottom: 16px; }
.alert-error { background: var(--color-danger-light); border: 1px solid var(--color-danger-border); color: var(--color-danger-text); }
</style>
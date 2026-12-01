<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { categoryApi, threadApi } from '@/api/endpoints'
import type { Category } from '@/types'

const route = useRoute()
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
    categories.value = response.data
    const requested = categories.value.find((category) => category.slug === route.query.category)
    categoryId.value = requested?.id ?? categories.value[0]?.id ?? null
  } catch (err) {
    console.error('Error loading categories:', err)
  }
})

const handleSubmit = async (e: Event) => {
  e.preventDefault()
  if (!title.value.trim() || !content.value.trim() || !categoryId.value) {
    error.value = 'Completá todos los campos'
    return
  }
  submitting.value = true
  error.value = null
  try {
    const response = await threadApi.create({
      title: title.value,
      content: content.value,
      category_id: categoryId.value,
    })
    const thread = response.data
    router.push({ name: 'thread', params: { categorySlug: thread.category_slug, threadSlug: thread.slug } })
  } catch (err: any) {
    error.value = err.response?.data?.error || 'Error al crear el hilo'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-6">
    <header>
      <h1 class="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">Crear nuevo hilo</h1>
      <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">Compartí tu conocimiento o hacé una pregunta a la comunidad.</p>
    </header>

    <form class="card space-y-5 p-6" @submit="handleSubmit">
      <div v-if="error" class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/30 dark:text-red-300">
        {{ error }}
      </div>

      <div>
        <label for="category" class="label">Categoría</label>
        <select id="category" v-model="categoryId" required class="input">
          <option value="" disabled>Elegí una categoría</option>
          <option v-for="category in categories" :key="category.id" :value="category.id">{{ category.name }}</option>
        </select>
      </div>

      <div>
        <label for="title" class="label">Título</label>
        <input id="title" v-model="title" type="text" required maxlength="200" class="input" placeholder="Un título descriptivo" />
        <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">Máximo 200 caracteres. Cuanto más específico, mejores respuestas.</p>
      </div>

      <div>
        <label for="content" class="label">Contenido</label>
        <textarea id="content" v-model="content" required rows="10" class="input resize-y font-mono text-sm" placeholder="Contá tu pregunta o tema con detalle. Se acepta Markdown."></textarea>
        <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Podés usar
          <a href="https://www.markdownguide.org/basic-syntax/" target="_blank" rel="noopener noreferrer" class="font-medium text-indigo-600 hover:underline dark:text-indigo-400">Markdown</a>
          para formatear el texto.
        </p>
      </div>

      <div class="flex justify-end gap-3 border-t border-gray-200 pt-4 dark:border-gray-700">
        <RouterLink to="/forum" class="btn-secondary">Cancelar</RouterLink>
        <button type="submit" :disabled="submitting" class="btn-primary">{{ submitting ? 'Publicando...' : 'Publicar hilo' }}</button>
      </div>
    </form>
  </div>
</template>

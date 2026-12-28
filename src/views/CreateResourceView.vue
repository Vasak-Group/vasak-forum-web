<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { resourceApi } from '@/api/endpoints'
import MarkdownEditor from '@/components/MarkdownEditor.vue'
import type { ResourceCategory } from '@/types'

const route = useRoute()
const router = useRouter()

const categories = ref<ResourceCategory[]>([])
const loadingCategories = ref(true)
const submitting = ref(false)
const error = ref<string | null>(null)

const title = ref('')
const slug = ref('')
const slugTouched = ref(false)
const categoryId = ref('')
const externalUrl = ref('')
const version = ref('')
const description = ref('')
const tagInput = ref('')
const tags = ref<string[]>([])

const toSlug = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

watch(title, (val) => {
  if (!slugTouched.value) {
    slug.value = toSlug(val)
  }
})

const addTag = () => {
  const clean = tagInput.value.trim().replace(/^#/, '')
  if (!clean || tags.value.includes(clean) || tags.value.length >= 10) return
  tags.value.push(clean)
  tagInput.value = ''
}

const removeTag = (tag: string) => {
  tags.value = tags.value.filter((t) => t !== tag)
}

const handleSubmit = async () => {
  error.value = null
  if (!title.value.trim() || !categoryId.value || !externalUrl.value.trim() || !description.value.trim()) {
    error.value = 'Completá todos los campos obligatorios.'
    return
  }

  submitting.value = true
  try {
    const created = await resourceApi.create({
      title: title.value.trim(),
      slug: (slug.value.trim() || toSlug(title.value)).slice(0, 250),
      category_id: categoryId.value,
      external_url: externalUrl.value.trim(),
      description: description.value.trim(),
      version: version.value.trim() || undefined,
      tags: tags.value.length > 0 ? tags.value : undefined,
    })
    router.push({
      name: 'resource-detail',
      params: { categorySlug: created.category_slug, resourceSlug: created.slug },
    })
  } catch (err: any) {
    console.error('Error creating resource:', err)
    error.value = err?.response?.data?.error || 'No se pudo publicar el recurso. Verificá los datos e intentá de nuevo.'
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  loadingCategories.value = true
  try {
    categories.value = await resourceApi.listCategories()
    const queryCat = route.query.category as string | undefined
    const matched = categories.value.find((c) => c.slug === queryCat)
    categoryId.value = matched?.id || categories.value[0]?.id || ''
  } catch (err) {
    console.error('Error loading resource categories:', err)
    error.value = 'No se pudieron cargar las categorías de recursos.'
  } finally {
    loadingCategories.value = false
  }
})
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-6">
    <nav class="flex items-center gap-1.5 text-xs text-tx-muted" aria-label="Ruta de navegación">
      <RouterLink to="/resources" class="transition-colors hover:text-primary">Recursos</RouterLink>
      <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
      </svg>
      <span class="text-tx">Publicar recurso</span>
    </nav>

    <section class="card overflow-hidden">
      <div class="border-b border-line bg-gradient-to-br from-surface to-primary-soft/40 px-6 py-5">
        <h1 class="text-2xl font-bold tracking-tight text-tx">Publicar un recurso</h1>
        <p class="mt-1 text-sm text-tx-muted">
          Compartí una herramienta, librería, tema o guía mediante su enlace externo (por ejemplo GitHub, GitLab o sitio oficial).
        </p>
      </div>

      <form class="space-y-5 p-6" @submit.prevent="handleSubmit">
        <div v-if="error" class="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">
          {{ error }}
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div class="sm:col-span-2">
            <label class="label" for="res-title">Título del recurso *</label>
            <input
              id="res-title"
              v-model="title"
              type="text"
              class="input"
              placeholder="Ej: Tema Catppuccin para VasakOS"
              maxlength="200"
              required
            />
          </div>

          <div>
            <label class="label" for="res-category">Categoría *</label>
            <select id="res-category" v-model="categoryId" class="input" required :disabled="loadingCategories">
              <option value="" disabled>Seleccioná una categoría</option>
              <option v-for="cat in categories" :key="cat.id" :value="cat.id">
                {{ cat.name }}
              </option>
            </select>
          </div>

          <div>
            <label class="label" for="res-version">Versión inicial (opcional)</label>
            <input
              id="res-version"
              v-model="version"
              type="text"
              class="input"
              placeholder="1.0.0"
              maxlength="50"
            />
          </div>

          <div class="sm:col-span-2">
            <label class="label" for="res-slug">Slug de URL</label>
            <input
              id="res-slug"
              v-model="slug"
              type="text"
              class="input font-mono text-xs"
              placeholder="tema-catppuccin-vasakos"
              maxlength="250"
              @input="slugTouched = true"
            />
            <p class="mt-1 text-xs text-tx-muted">Se genera automáticamente a partir del título.</p>
          </div>

          <div class="sm:col-span-2">
            <label class="label" for="res-url">URL externa *</label>
            <input
              id="res-url"
              v-model="externalUrl"
              type="url"
              class="input"
              placeholder="https://github.com/Vasak-OS/..."
              maxlength="500"
              required
            />
          </div>
        </div>

        <div>
          <label class="label">Descripción * (Markdown)</label>
          <MarkdownEditor
            v-model="description"
            placeholder="Explicá qué hace el recurso, cómo instalarlo y requisitos..."
            :rows="10"
          />
        </div>

        <div>
          <label class="label" for="res-tags">Etiquetas (opcional, hasta 10)</label>
          <div class="flex gap-2">
            <input
              id="res-tags"
              v-model="tagInput"
              type="text"
              class="input"
              placeholder="Escribí una etiqueta y presioná Enter"
              maxlength="50"
              @keydown.enter.prevent="addTag"
            />
            <button type="button" class="btn-secondary shrink-0" @click="addTag">Agregar</button>
          </div>
          <div v-if="tags.length > 0" class="mt-2.5 flex flex-wrap gap-1.5">
            <span
              v-for="tag in tags"
              :key="tag"
              class="inline-flex items-center gap-1 rounded-full border border-line bg-veil px-2.5 py-0.5 text-xs text-tx"
            >
              #{{ tag }}
              <button type="button" class="text-tx-muted hover:text-danger" :aria-label="`Quitar ${tag}`" @click="removeTag(tag)">×</button>
            </span>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-end gap-3 border-t border-line pt-5">
          <RouterLink to="/resources" class="btn-secondary">Cancelar</RouterLink>
          <button type="submit" class="btn-primary px-6" :disabled="submitting">
            {{ submitting ? 'Publicando...' : 'Publicar recurso' }}
          </button>
        </div>
      </form>
    </section>
  </div>
</template>

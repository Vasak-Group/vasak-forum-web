<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import Icon from '@/components/Icon.vue'
import { resourceApi } from '@/api/endpoints'
import { useAuthStore } from '@/stores/auth'
import { formatDate, formatRelativeTime } from '@/utils/date'
import { renderMarkdown } from '@/utils/markdown'
import type { ResourceReview, ResourceWithDetails } from '@/types'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const resource = ref<ResourceWithDetails | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)
const activeTab = ref<'overview' | 'versions' | 'reviews'>('overview')
const notice = ref<{ text: string; isError: boolean } | null>(null)

// Edit resource modal/panel
const editing = ref(false)
const editForm = ref({
  title: '',
  description: '',
  external_url: '',
  version: '',
})
const savingEdit = ref(false)

// Version form
const showVersionForm = ref(false)
const versionForm = ref({
  version_string: '',
  changelog: '',
  file_url: '',
  is_default: true,
})
const savingVersion = ref(false)

// Tag form
const newTag = ref('')
const addingTag = ref(false)

// Review form
const reviewForm = ref({
  rating: 5,
  title: '',
  content: '',
})
const editingReviewId = ref<string | null>(null)
const savingReview = ref(false)

const categorySlug = computed(() => route.params.categorySlug as string)
const resourceSlug = computed(() => route.params.resourceSlug as string)

const canManage = computed(() => {
  if (!authStore.isAuthenticated || !resource.value) return false
  return authStore.isModerator || authStore.user?.id === resource.value.author_id
})

const userReview = computed<ResourceReview | null>(() => {
  if (!authStore.user || !resource.value) return null
  return resource.value.reviews.find((r) => r.author_id === authStore.user!.id) ?? null
})

const ratingBreakdown = computed(() => {
  const counts = [0, 0, 0, 0, 0]
  if (!resource.value) return counts
  for (const rev of resource.value.reviews) {
    if (rev.rating >= 1 && rev.rating <= 5) {
      counts[rev.rating - 1]++
    }
  }
  return counts
})

const totalReviews = computed(() => resource.value?.reviews.length ?? 0)
const tint = (color: string | null) => `${color || '#dd7878'}1f`

const flash = (text: string, isError = false) => {
  notice.value = { text, isError }
  setTimeout(() => {
    if (notice.value?.text === text) notice.value = null
  }, 4000)
}

const formatFileSize = (bytes: number | null) => {
  if (!bytes) return null
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const loadResource = async () => {
  loading.value = true
  error.value = null
  try {
    resource.value = await resourceApi.getBySlug(categorySlug.value, resourceSlug.value)
  } catch (err: any) {
    console.error('Error loading resource:', err)
    error.value = err?.response?.status === 404
      ? 'El recurso que buscás no existe o fue eliminado.'
      : 'No se pudo cargar el recurso.'
    resource.value = null
  } finally {
    loading.value = false
  }
}

const refreshResource = async () => {
  if (!resource.value) return
  try {
    resource.value = await resourceApi.get(resource.value.id)
  } catch (err) {
    console.error('Error refreshing resource:', err)
  }
}

const handleDownload = async () => {
  if (!resource.value) return
  const targetUrl = resource.value.external_url
  // Open immediately to avoid popup blockers
  window.open(targetUrl, '_blank', 'noopener,noreferrer')
  try {
    resource.value = await resourceApi.trackDownload(resource.value.id)
  } catch (err) {
    console.error('Error tracking download:', err)
  }
}

const openEdit = () => {
  if (!resource.value) return
  editForm.value = {
    title: resource.value.title,
    description: resource.value.description,
    external_url: resource.value.external_url,
    version: resource.value.version_string || resource.value.version || '',
  }
  editing.value = true
}

const saveEdit = async () => {
  if (!resource.value) return
  savingEdit.value = true
  try {
    resource.value = await resourceApi.update(resource.value.id, {
      title: editForm.value.title.trim(),
      description: editForm.value.description.trim(),
      external_url: editForm.value.external_url.trim(),
      version: editForm.value.version.trim() || undefined,
    })
    editing.value = false
    flash('Recurso actualizado correctamente.')
  } catch (err: any) {
    flash(err?.response?.data?.error || 'No se pudo actualizar el recurso.', true)
  } finally {
    savingEdit.value = false
  }
}

const toggleFeatured = async () => {
  if (!resource.value) return
  try {
    resource.value = await resourceApi.update(resource.value.id, {
      is_featured: !resource.value.is_featured,
    })
    flash(resource.value.is_featured ? 'Recurso destacado.' : 'Se quitó de destacados.')
  } catch (err: any) {
    flash(err?.response?.data?.error || 'No se pudo cambiar el estado destacado.', true)
  }
}

const deleteResource = async () => {
  if (!resource.value) return
  if (!confirm('¿Estás seguro de que querés eliminar este recurso?')) return
  try {
    await resourceApi.delete(resource.value.id)
    router.push({ name: 'resources' })
  } catch (err: any) {
    flash(err?.response?.data?.error || 'No se pudo eliminar el recurso.', true)
  }
}

const submitVersion = async () => {
  if (!resource.value || !versionForm.value.version_string.trim()) return
  savingVersion.value = true
  try {
    await resourceApi.createVersion(resource.value.id, {
      version_string: versionForm.value.version_string.trim(),
      changelog: versionForm.value.changelog.trim() || undefined,
      file_url: versionForm.value.file_url.trim() || undefined,
      is_default: versionForm.value.is_default,
    })
    versionForm.value = { version_string: '', changelog: '', file_url: '', is_default: true }
    showVersionForm.value = false
    await refreshResource()
    flash('Nueva versión publicada.')
  } catch (err: any) {
    flash(err?.response?.data?.error || 'No se pudo crear la versión.', true)
  } finally {
    savingVersion.value = false
  }
}

const deleteVersion = async (versionId: string) => {
  if (!resource.value || !confirm('¿Eliminar esta versión?')) return
  try {
    await resourceApi.deleteVersion(resource.value.id, versionId)
    await refreshResource()
    flash('Versión eliminada.')
  } catch (err: any) {
    flash(err?.response?.data?.error || 'No se pudo eliminar la versión.', true)
  }
}

const addTag = async () => {
  if (!resource.value || !newTag.value.trim()) return
  addingTag.value = true
  try {
    await resourceApi.addTag(resource.value.id, { name: newTag.value.trim() })
    newTag.value = ''
    await refreshResource()
  } catch (err: any) {
    flash(err?.response?.data?.error || 'No se pudo agregar la etiqueta.', true)
  } finally {
    addingTag.value = false
  }
}

const removeTag = async (tagId: string) => {
  if (!resource.value) return
  try {
    await resourceApi.removeTag(resource.value.id, tagId)
    await refreshResource()
  } catch (err: any) {
    flash(err?.response?.data?.error || 'No se pudo eliminar la etiqueta.', true)
  }
}

const startEditReview = (review: ResourceReview) => {
  editingReviewId.value = review.id
  reviewForm.value = {
    rating: review.rating,
    title: review.title,
    content: review.content,
  }
}

const cancelEditReview = () => {
  editingReviewId.value = null
  reviewForm.value = { rating: 5, title: '', content: '' }
}

const submitReview = async () => {
  if (!resource.value || !reviewForm.value.title.trim() || !reviewForm.value.content.trim()) return
  savingReview.value = true
  try {
    if (editingReviewId.value) {
      await resourceApi.updateReview(resource.value.id, editingReviewId.value, {
        rating: reviewForm.value.rating,
        title: reviewForm.value.title.trim(),
        content: reviewForm.value.content.trim(),
      })
      flash('Reseña actualizada.')
    } else {
      await resourceApi.addReview(resource.value.id, {
        rating: reviewForm.value.rating,
        title: reviewForm.value.title.trim(),
        content: reviewForm.value.content.trim(),
      })
      flash('¡Gracias por tu reseña!')
    }
    cancelEditReview()
    await refreshResource()
  } catch (err: any) {
    flash(err?.response?.data?.error || 'No se pudo guardar la reseña.', true)
  } finally {
    savingReview.value = false
  }
}

const deleteReview = async (reviewId: string) => {
  if (!resource.value || !confirm('¿Eliminar esta reseña?')) return
  try {
    await resourceApi.deleteReview(resource.value.id, reviewId)
    await refreshResource()
    flash('Reseña eliminada.')
  } catch (err: any) {
    flash(err?.response?.data?.error || 'No se pudo eliminar la reseña.', true)
  }
}

watch(
  () => [route.params.categorySlug, route.params.resourceSlug],
  () => {
    loadResource()
  }
)

onMounted(loadResource)
</script>

<template>
  <div class="space-y-6">
    <!-- Loading -->
    <div v-if="loading" class="space-y-5">
      <div class="h-4 w-56 animate-pulse rounded bg-veil-strong"></div>
      <div class="card p-6 space-y-4">
        <div class="flex items-center gap-4">
          <div class="h-16 w-16 animate-pulse rounded-2xl bg-veil-strong"></div>
          <div class="flex-1 space-y-2">
            <div class="h-6 w-1/2 animate-pulse rounded bg-veil-strong"></div>
            <div class="h-4 w-1/3 animate-pulse rounded bg-veil-strong"></div>
          </div>
        </div>
        <div class="h-4 w-full animate-pulse rounded bg-veil-strong"></div>
        <div class="h-4 w-4/5 animate-pulse rounded bg-veil-strong"></div>
      </div>
    </div>

    <!-- Error / Not Found -->
    <div v-else-if="error || !resource" class="card px-6 py-16 text-center">
      <h1 class="text-xl font-bold text-tx">Recurso no encontrado</h1>
      <p class="mt-2 text-sm text-tx-muted">{{ error || 'El recurso solicitado no está disponible.' }}</p>
      <RouterLink to="/resources" class="btn-primary mt-5">Volver a Recursos</RouterLink>
    </div>

    <!-- Loaded Resource -->
    <template v-else>
      <!-- Breadcrumb -->
      <nav class="flex flex-wrap items-center gap-1.5 text-xs text-tx-muted" aria-label="Ruta de navegación">
        <RouterLink to="/resources" class="transition-colors hover:text-primary">Recursos</RouterLink>
        <Icon name="chevron-right" class="h-3 w-3" aria-hidden="true" />
        <RouterLink
          :to="{ name: 'resources-category', params: { categorySlug: resource.category_slug } }"
          class="transition-colors hover:text-primary"
        >
          {{ resource.category_name }}
        </RouterLink>
        <Icon name="chevron-right" class="h-3 w-3" aria-hidden="true" />
        <span class="truncate text-tx">{{ resource.title }}</span>
      </nav>

      <!-- Flash notice -->
      <div
        v-if="notice"
        class="rounded-xl border px-4 py-3 text-sm"
        :class="notice.isError ? 'border-danger/40 bg-danger/10 text-danger' : 'border-success/40 bg-success/10 text-success'"
        role="status"
      >
        {{ notice.text }}
      </div>

      <!-- Resource Header Card -->
      <section class="card overflow-hidden">
        <div class="flex flex-wrap items-start gap-5 bg-gradient-to-br from-surface via-surface to-primary-soft/40 p-6">
          <span
            class="grid h-16 w-16 shrink-0 place-items-center rounded-2xl text-2xl font-bold shadow-sm"
            :style="{ backgroundColor: tint(resource.category_color), color: resource.category_color || '#dd7878' }"
          >
            {{ resource.title.charAt(0).toUpperCase() }}
          </span>

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span
                class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium"
                :style="{ backgroundColor: tint(resource.category_color), color: resource.category_color || 'var(--use-text-main)' }"
              >
                {{ resource.category_name }}
              </span>
              <span v-if="resource.version_string || resource.version" class="rounded-md bg-veil px-2 py-0.5 font-mono text-xs text-tx">
                v{{ resource.version_string || resource.version }}
              </span>
              <span v-if="resource.is_featured" class="badge badge-warning inline-flex items-center gap-1"><Icon name="star" class="h-3 w-3" aria-hidden="true" /> Destacado</span>
            </div>

            <h1 class="mt-2 text-2xl font-bold tracking-tight text-tx sm:text-3xl">{{ resource.title }}</h1>

            <div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-tx-muted">
              <span>Por <strong class="text-tx">{{ resource.author_display_name || resource.author_username }}</strong></span>
              <span>Publicado {{ formatDate(resource.created_at) }}</span>
              <span>Actualizado {{ formatRelativeTime(resource.updated_at) }}</span>
              <span class="flex items-center gap-1 text-warning font-medium">
                <Icon name="star" class="h-3.5 w-3.5 fill-current" aria-hidden="true" /> {{ Number(resource.rating || 0).toFixed(1) }} ({{ resource.review_count }})
              </span>
            </div>
          </div>

          <div class="flex shrink-0 flex-col gap-2 sm:items-end">
            <button type="button" class="btn-primary px-5 py-2.5 shadow-sm" @click="handleDownload">
              <Icon name="external-link" class="h-4 w-4" aria-hidden="true" />
              Ir al recurso
            </button>
            <div v-if="canManage" class="flex flex-wrap gap-1.5">
              <button type="button" class="btn-secondary py-1 px-2.5 text-xs" @click="openEdit">Editar</button>
              <button
                v-if="authStore.isModerator"
                type="button"
                class="btn-secondary py-1 px-2.5 text-xs"
                @click="toggleFeatured"
              >
                {{ resource.is_featured ? 'Quitar destacado' : 'Destacar' }}
              </button>
              <button type="button" class="btn-danger py-1 px-2.5 text-xs" @click="deleteResource">Eliminar</button>
            </div>
          </div>
        </div>

        <!-- Tabs bar -->
        <div class="flex overflow-x-auto border-t border-line px-4">
          <button
            type="button"
            class="nav-tab shrink-0"
            :aria-current="activeTab === 'overview' ? 'page' : undefined"
            @click="activeTab = 'overview'"
          >
            Descripción
          </button>
          <button
            type="button"
            class="nav-tab shrink-0"
            :aria-current="activeTab === 'versions' ? 'page' : undefined"
            @click="activeTab = 'versions'"
          >
            Versiones ({{ resource.versions.length }})
          </button>
          <button
            type="button"
            class="nav-tab shrink-0"
            :aria-current="activeTab === 'reviews' ? 'page' : undefined"
            @click="activeTab = 'reviews'"
          >
            Reseñas ({{ resource.reviews.length }})
          </button>
        </div>
      </section>

      <!-- Inline Edit Panel -->
      <section v-if="editing" class="card p-5 space-y-4 border-primary/40">
        <h2 class="text-base font-semibold text-tx">Editar recurso</h2>
        <form class="space-y-4" @submit.prevent="saveEdit">
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="label" for="edit-title">Título</label>
              <input id="edit-title" v-model="editForm.title" type="text" class="input" required maxlength="200" />
            </div>
            <div>
              <label class="label" for="edit-version">Versión</label>
              <input id="edit-version" v-model="editForm.version" type="text" class="input" maxlength="50" />
            </div>
          </div>
          <div>
            <label class="label" for="edit-url">URL externa</label>
            <input id="edit-url" v-model="editForm.external_url" type="url" class="input" required maxlength="500" />
          </div>
          <div>
            <label class="label" for="edit-desc">Descripción (Markdown)</label>
            <textarea id="edit-desc" v-model="editForm.description" rows="6" class="input resize-y" required maxlength="5000"></textarea>
          </div>
          <div class="flex gap-2">
            <button type="submit" class="btn-primary" :disabled="savingEdit">
              {{ savingEdit ? 'Guardando...' : 'Guardar cambios' }}
            </button>
            <button type="button" class="btn-secondary" @click="editing = false">Cancelar</button>
          </div>
        </form>
      </section>

      <div class="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <!-- Main Tab Content -->
        <div class="space-y-5">
          <!-- OVERVIEW -->
          <section v-if="activeTab === 'overview'" class="card p-6 space-y-6">
            <div class="markdown-content" v-html="renderMarkdown(resource.description)"></div>

            <!-- External URL Card -->
            <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-veil/50 p-4">
              <div class="min-w-0">
                <p class="text-xs font-semibold uppercase tracking-wide text-tx-muted">Enlace externo</p>
                <p class="mt-0.5 truncate font-mono text-xs text-tx">{{ resource.external_url }}</p>
              </div>
              <button type="button" class="btn-primary text-xs" @click="handleDownload">
                Abrir enlace
              </button>
            </div>

            <!-- Tags -->
            <div class="border-t border-line pt-4">
              <h3 class="text-xs font-semibold uppercase tracking-wide text-tx-muted">Etiquetas</h3>
              <div class="mt-2 flex flex-wrap items-center gap-2">
                <span
                  v-for="tag in resource.tags"
                  :key="tag.id"
                  class="inline-flex items-center gap-1 rounded-full border border-line bg-veil px-2.5 py-1 text-xs text-tx"
                >
                  #{{ tag.name }}
                  <button
                    v-if="canManage"
                    type="button"
                    class="ml-0.5 text-tx-muted hover:text-danger"
                    :aria-label="`Eliminar etiqueta ${tag.name}`"
                    @click="removeTag(tag.id)"
                  >×</button>
                </span>
                <span v-if="resource.tags.length === 0 && !canManage" class="text-xs text-tx-muted">Sin etiquetas</span>
              </div>
              <form v-if="canManage" class="mt-3 flex gap-2 max-w-xs" @submit.prevent="addTag">
                <input v-model="newTag" type="text" placeholder="Nueva etiqueta..." class="input py-1.5 text-xs" maxlength="50" />
                <button type="submit" class="btn-secondary py-1.5 text-xs shrink-0" :disabled="addingTag || !newTag.trim()">
                  Agregar
                </button>
              </form>
            </div>
          </section>

          <!-- VERSIONS -->
          <section v-if="activeTab === 'versions'" class="card overflow-hidden">
            <div class="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <h2 class="text-sm font-semibold text-tx">Historial de versiones</h2>
              <button
                v-if="canManage"
                type="button"
                class="btn-primary py-1.5 px-3 text-xs"
                @click="showVersionForm = !showVersionForm"
              >
                {{ showVersionForm ? 'Cerrar' : 'Publicar versión' }}
              </button>
            </div>

            <form
              v-if="showVersionForm && canManage"
              class="space-y-3 border-b border-line bg-veil/40 p-5"
              @submit.prevent="submitVersion"
            >
              <div class="grid gap-3 sm:grid-cols-2">
                <div>
                  <label class="label" for="ver-str">Versión *</label>
                  <input id="ver-str" v-model="versionForm.version_string" type="text" placeholder="1.2.0" class="input" required maxlength="50" />
                </div>
                <div>
                  <label class="label" for="ver-url">URL de descarga (opcional)</label>
                  <input id="ver-url" v-model="versionForm.file_url" type="url" placeholder="https://github.com/..." class="input" />
                </div>
              </div>
              <div>
                <label class="label" for="ver-changelog">Notas de cambio</label>
                <textarea id="ver-changelog" v-model="versionForm.changelog" rows="3" class="input resize-y" placeholder="¿Qué hay de nuevo en esta versión?" maxlength="2000"></textarea>
              </div>
              <label class="flex items-center gap-2 text-xs text-tx">
                <input v-model="versionForm.is_default" type="checkbox" class="rounded border-line" />
                Marcar como versión actual del recurso
              </label>
              <button type="submit" class="btn-primary text-xs" :disabled="savingVersion">
                {{ savingVersion ? 'Publicando...' : 'Publicar versión' }}
              </button>
            </form>

            <ul v-if="resource.versions.length > 0" class="divide-y divide-line">
              <li v-for="ver in resource.versions" :key="ver.id" class="p-5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <span class="font-mono text-sm font-bold text-tx">v{{ ver.version_string }}</span>
                    <span v-if="ver.is_default" class="badge badge-success text-[10px]">Actual</span>
                    <span v-if="formatFileSize(ver.file_size)" class="text-xs text-tx-muted">{{ formatFileSize(ver.file_size) }}</span>
                  </div>
                  <div class="flex items-center gap-2">
                    <span class="text-xs text-tx-muted">{{ formatDate(ver.created_at) }}</span>
                    <a
                      v-if="ver.file_url"
                      :href="ver.file_url"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="btn-secondary py-1 px-2.5 text-xs"
                    >
                      Descargar
                    </a>
                    <button
                      v-if="canManage"
                      type="button"
                      class="btn-danger py-1 px-2.5 text-xs"
                      @click="deleteVersion(ver.id)"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
                <div v-if="ver.changelog" class="markdown-content mt-2 text-sm text-tx-muted" v-html="renderMarkdown(ver.changelog)"></div>
              </li>
            </ul>

            <div v-else class="px-5 py-12 text-center text-sm text-tx-muted">
              No hay versiones registradas todavía.
            </div>
          </section>

          <!-- REVIEWS -->
          <section v-if="activeTab === 'reviews'" class="space-y-4">
            <!-- Rating summary -->
            <div class="card grid gap-6 p-5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-center">
              <div class="text-center">
                <p class="text-4xl font-bold text-tx">{{ Number(resource.rating || 0).toFixed(1) }}</p>
                <div class="mt-1 flex justify-center text-lg">
                  <span
                    v-for="star in 5"
                    :key="star"
                    :class="star <= Math.round(Number(resource.rating || 0)) ? 'text-warning' : 'text-line-strong/30'"
                  ><Icon name="star" class="h-5 w-5 fill-current" aria-hidden="true" /></span>
                </div>
                <p class="mt-1 text-xs text-tx-muted">{{ resource.review_count }} reseñas</p>
              </div>
              <div class="space-y-1.5">
                <div v-for="star in [5, 4, 3, 2, 1]" :key="star" class="flex items-center gap-2 text-xs">
                  <span class="w-8 inline-flex items-center justify-end gap-0.5 text-tx-muted">{{ star }} <Icon name="star" class="h-3 w-3 fill-current" aria-hidden="true" /></span>
                  <div class="h-2 flex-1 overflow-hidden rounded-full bg-veil">
                    <div
                      class="h-full rounded-full bg-warning transition-all"
                      :style="{ width: totalReviews > 0 ? `${((ratingBreakdown[star - 1] ?? 0) / totalReviews) * 100}%` : '0%' }"
                    ></div>
                  </div>
                  <span class="w-6 text-tx-muted">{{ ratingBreakdown[star - 1] ?? 0 }}</span>
                </div>
              </div>
            </div>

            <!-- Review Composer -->
            <div v-if="authStore.isAuthenticated && (!userReview || editingReviewId)" class="card p-5">
              <h3 class="text-sm font-semibold text-tx">
                {{ editingReviewId ? 'Editar tu reseña' : 'Dejá tu reseña' }}
              </h3>
              <form class="mt-3 space-y-3" @submit.prevent="submitReview">
                <div class="flex items-center gap-1">
                  <span class="mr-2 text-xs text-tx-muted">Puntuación:</span>
                  <button
                    v-for="star in 5"
                    :key="star"
                    type="button"
                    class="text-2xl leading-none transition-transform hover:scale-110"
                    :class="star <= reviewForm.rating ? 'text-warning' : 'text-line-strong/30'"
                    :aria-label="`${star} estrellas`"
                    @click="reviewForm.rating = star"
                  ><Icon name="star" class="h-6 w-6 fill-current" aria-hidden="true" /></button>
                </div>
                <input
                  v-model="reviewForm.title"
                  type="text"
                  placeholder="Resumen de tu reseña"
                  class="input"
                  required
                  maxlength="100"
                />
                <textarea
                  v-model="reviewForm.content"
                  rows="3"
                  placeholder="Contanos qué te pareció este recurso..."
                  class="input resize-y"
                  required
                  maxlength="2000"
                ></textarea>
                <div class="flex gap-2">
                  <button type="submit" class="btn-primary text-xs" :disabled="savingReview">
                    {{ savingReview ? 'Guardando...' : editingReviewId ? 'Actualizar reseña' : 'Publicar reseña' }}
                  </button>
                  <button v-if="editingReviewId" type="button" class="btn-secondary text-xs" @click="cancelEditReview">
                    Cancelar
                  </button>
                </div>
              </form>
            </div>

            <!-- Review List -->
            <div class="card overflow-hidden">
              <ul v-if="resource.reviews.length > 0" class="divide-y divide-line">
                <li v-for="rev in resource.reviews" :key="rev.id" class="p-5">
                  <div class="flex flex-wrap items-start justify-between gap-3">
                    <div class="flex items-center gap-2.5">
                      <img
                        v-if="rev.author_avatar_url"
                        :src="rev.author_avatar_url"
                        :alt="rev.author_username"
                        class="h-8 w-8 rounded-full object-cover"
                      />
                      <span v-else class="grid h-8 w-8 place-items-center rounded-full bg-primary-soft text-xs font-semibold text-primary">
                        {{ rev.author_username.charAt(0).toUpperCase() }}
                      </span>
                      <div>
                        <p class="text-sm font-semibold text-tx">{{ rev.author_display_name || rev.author_username }}</p>
                        <p class="text-xs text-tx-muted">{{ formatRelativeTime(rev.created_at) }}</p>
                      </div>
                    </div>
                    <div class="flex items-center gap-2">
                      <span class="text-sm text-warning">
                        <span v-for="s in 5" :key="s" :class="s <= rev.rating ? 'text-warning' : 'text-line-strong/30'"><Icon name="star" class="inline h-4 w-4 fill-current" aria-hidden="true" /></span>
                      </span>
                      <button
                        v-if="authStore.user?.id === rev.author_id"
                        type="button"
                        class="text-xs text-tx-muted hover:text-primary"
                        @click="startEditReview(rev)"
                      >
                        Editar
                      </button>
                      <button
                        v-if="authStore.user?.id === rev.author_id || authStore.isModerator"
                        type="button"
                        class="text-xs text-tx-muted hover:text-danger"
                        @click="deleteReview(rev.id)"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                  <h4 class="mt-3 text-sm font-semibold text-tx">{{ rev.title }}</h4>
                  <p class="mt-1 whitespace-pre-line text-sm text-tx-muted">{{ rev.content }}</p>
                </li>
              </ul>
              <div v-else class="px-5 py-12 text-center text-sm text-tx-muted">
                Todavía no hay reseñas para este recurso.
              </div>
            </div>
          </section>
        </div>

        <!-- Right Sidebar: Resource Stats & Author -->
        <aside class="space-y-4">
          <section class="card p-5 space-y-4">
            <h2 class="text-sm font-semibold text-tx">Información</h2>
            <dl class="space-y-2.5 text-sm">
              <div class="flex justify-between gap-2">
                <dt class="text-tx-muted">Autor</dt>
                <dd class="font-medium text-tx truncate">{{ resource.author_display_name || resource.author_username }}</dd>
              </div>
              <div class="flex justify-between gap-2">
                <dt class="text-tx-muted">Descargas / Clics</dt>
                <dd class="font-semibold text-tx">{{ resource.download_count }}</dd>
              </div>
              <div class="flex justify-between gap-2">
                <dt class="text-tx-muted">Vistas</dt>
                <dd class="font-semibold text-tx">{{ resource.view_count }}</dd>
              </div>
              <div class="flex justify-between gap-2">
                <dt class="text-tx-muted">Valoración</dt>
                <dd class="font-semibold text-warning inline-flex items-center gap-1"><Icon name="star" class="h-4 w-4 fill-current" aria-hidden="true" /> {{ Number(resource.rating || 0).toFixed(1) }}</dd>
              </div>
              <div class="flex justify-between gap-2">
                <dt class="text-tx-muted">Versiones</dt>
                <dd class="font-semibold text-tx">{{ resource.versions.length }}</dd>
              </div>
              <div class="flex justify-between gap-2">
                <dt class="text-tx-muted">Actualizado</dt>
                <dd class="text-tx">{{ formatRelativeTime(resource.updated_at) }}</dd>
              </div>
            </dl>
          </section>

          <section class="card p-5">
            <h2 class="text-sm font-semibold text-tx">Sobre el autor</h2>
            <div class="mt-3 flex items-center gap-3">
              <img
                v-if="resource.author_avatar_url"
                :src="resource.author_avatar_url"
                :alt="resource.author_username"
                class="h-12 w-12 rounded-full object-cover"
              />
              <span v-else class="grid h-12 w-12 place-items-center rounded-full bg-primary-soft text-lg font-semibold text-primary">
                {{ resource.author_username.charAt(0).toUpperCase() }}
              </span>
              <div class="min-w-0">
                <p class="truncate font-semibold text-tx">{{ resource.author_display_name || resource.author_username }}</p>
                <p class="truncate text-xs text-tx-muted">@{{ resource.author_username }}</p>
                <span v-if="resource.author_role === 'admin'" class="badge badge-danger mt-1 text-[10px]">Admin</span>
                <span v-else-if="resource.author_role === 'moderator'" class="badge badge-primary mt-1 text-[10px]">Moderador</span>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </template>
  </div>
</template>

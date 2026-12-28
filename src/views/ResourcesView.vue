<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { resourceApi } from '@/api/endpoints'
import { useAuthStore } from '@/stores/auth'
import { formatRelativeTime } from '@/utils/date'
import ForumIcon from '@/components/ForumIcon.vue'
import type { ResourceCategory, ResourceWithDetails } from '@/types'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const categories = ref<ResourceCategory[]>([])
const resources = ref<ResourceWithDetails[]>([])
const loading = ref(true)
const categoriesLoading = ref(true)
const error = ref<string | null>(null)

const searchInput = ref('')
const activeSearch = ref('')
const sort = ref('newest')
const pagination = ref({ page: 1, per_page: 12, total: 0, total_pages: 0 })

const activeCategorySlug = computed(() => (route.params.categorySlug as string | undefined) || null)
const activeCategory = computed(
  () => categories.value.find((c) => c.slug === activeCategorySlug.value) ?? null
)

const totalResourceCount = computed(() =>
  categories.value.reduce((sum, c) => sum + Number(c.resource_count || 0), 0)
)

const featuredResources = computed(() =>
  resources.value.filter((r) => r.is_featured).slice(0, 3)
)

const tint = (color: string | null) => `${color || '#dd7878'}1f`

const plainExcerpt = (markdown: string, limit = 140) => {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, '')
    .replace(/[#*`_\[\]()~>|-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return plain.length > limit ? plain.slice(0, limit) + '…' : plain
}

const loadCategories = async () => {
  categoriesLoading.value = true
  try {
    categories.value = await resourceApi.listCategories()
  } catch (err) {
    console.error('Error loading resource categories:', err)
  } finally {
    categoriesLoading.value = false
  }
}

const loadResources = async () => {
  loading.value = true
  error.value = null
  try {
    const response = await resourceApi.list({
      category_id: activeCategory.value?.id,
      page: pagination.value.page,
      per_page: pagination.value.per_page,
      sort: sort.value,
      search: activeSearch.value || undefined,
    })
    resources.value = response.data
    pagination.value.total = response.total
    pagination.value.total_pages = response.total_pages
  } catch (err) {
    console.error('Error loading resources:', err)
    error.value = 'No se pudieron cargar los recursos. Intentá nuevamente en unos instantes.'
    resources.value = []
  } finally {
    loading.value = false
  }
}

const selectCategory = (slug: string | null) => {
  pagination.value.page = 1
  if (slug) {
    router.push({ name: 'resources-category', params: { categorySlug: slug } })
  } else {
    router.push({ name: 'resources' })
  }
}

const applySearch = () => {
  activeSearch.value = searchInput.value.trim()
  pagination.value.page = 1
  loadResources()
}

const clearSearch = () => {
  searchInput.value = ''
  activeSearch.value = ''
  pagination.value.page = 1
  loadResources()
}

const handleSortChange = () => {
  pagination.value.page = 1
  loadResources()
}

const goToPage = (page: number) => {
  if (page < 1 || page > pagination.value.total_pages) return
  pagination.value.page = page
  loadResources()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const visiblePages = computed(() => {
  const pages: number[] = []
  const total = pagination.value.total_pages
  const current = pagination.value.page
  let start = Math.max(1, current - 2)
  let end = Math.min(total, current + 2)
  if (end - start < 4) {
    if (start === 1) end = Math.min(5, total)
    if (end === total) start = Math.max(1, total - 4)
  }
  for (let i = start; i <= end; i++) pages.push(i)
  return pages
})

const formatNumber = (n: number) => {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`
  return String(n)
}

const hostFromUrl = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

watch(activeCategorySlug, () => {
  pagination.value.page = 1
  if (!categoriesLoading.value) {
    loadResources()
  }
})

onMounted(async () => {
  await loadCategories()
  await loadResources()
})
</script>

<template>
  <div class="space-y-6">
    <!-- Hero banner -->
    <section class="relative overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-surface via-surface to-primary-soft/60 p-6 sm:p-8 shadow-sm">
      <div class="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-primary/15 blur-2xl" aria-hidden="true"></div>
      <div class="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-secondary/10 blur-2xl" aria-hidden="true"></div>

      <div class="relative flex flex-wrap items-end justify-between gap-4">
        <div class="max-w-2xl">
          <div class="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
            <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
            Centro de Recursos
          </div>
          <h1 class="mt-3 text-2xl font-bold tracking-tight text-tx sm:text-3xl">
            {{ activeCategory ? activeCategory.name : 'Recursos de VasakOS' }}
          </h1>
          <p class="mt-1.5 text-sm leading-relaxed text-tx-muted">
            {{ activeCategory?.description || 'Descubrí aplicaciones, temas, scripts, utilidades y herramientas compartidas por la comunidad.' }}
          </p>
        </div>

        <RouterLink
          v-if="authStore.isAuthenticated"
          :to="activeCategory ? { name: 'create-resource', query: { category: activeCategory.slug } } : { name: 'create-resource' }"
          class="btn-primary shadow-sm"
        >
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Publicar recurso
        </RouterLink>
        <RouterLink
          v-else
          to="/login?redirect=/resources/create"
          class="btn-secondary"
        >
          Iniciá sesión para publicar
        </RouterLink>
      </div>

      <!-- Quick stats -->
      <div class="relative mt-6 flex flex-wrap items-center gap-6 border-t border-line/70 pt-4 text-xs text-tx-muted">
        <div class="flex items-center gap-2">
          <span class="text-base font-bold text-tx">{{ totalResourceCount || pagination.total }}</span>
          <span>recursos publicados</span>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-base font-bold text-tx">{{ categories.length }}</span>
          <span>categorías</span>
        </div>
        <div v-if="activeSearch" class="flex items-center gap-1.5 rounded-full bg-veil px-2.5 py-1 text-tx">
          <span>Filtrando por: <strong>{{ activeSearch }}</strong></span>
          <button type="button" class="ml-1 text-tx-muted hover:text-danger" aria-label="Limpiar búsqueda" @click="clearSearch">×</button>
        </div>
      </div>
    </section>

    <div class="grid items-start gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <!-- Sidebar: Categories -->
      <aside class="space-y-4 lg:sticky lg:top-24">
        <section class="card overflow-hidden">
          <div class="border-b border-line px-4 py-3">
            <h2 class="text-sm font-semibold text-tx">Categorías</h2>
          </div>

          <div v-if="categoriesLoading" class="space-y-2 p-3">
            <div v-for="i in 5" :key="i" class="h-9 animate-pulse rounded-lg bg-veil-strong"></div>
          </div>

          <ul v-else class="divide-y divide-line/60">
            <li>
              <button
                type="button"
                class="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left text-sm transition-colors hover:bg-veil"
                :class="!activeCategorySlug ? 'bg-primary-soft/60 font-semibold text-primary' : 'text-tx'"
                @click="selectCategory(null)"
              >
                <span class="flex items-center gap-2.5">
                  <span class="grid h-7 w-7 place-items-center rounded-lg bg-primary/15 text-primary">
                    <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                    </svg>
                  </span>
                  Todos los recursos
                </span>
                <span class="rounded-full bg-veil px-2 py-0.5 text-xs text-tx-muted">
                  {{ totalResourceCount }}
                </span>
              </button>
            </li>
            <li v-for="cat in categories" :key="cat.id">
              <button
                type="button"
                class="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left text-sm transition-colors hover:bg-veil"
                :class="activeCategorySlug === cat.slug ? 'bg-primary-soft/60 font-semibold text-primary' : 'text-tx'"
                @click="selectCategory(cat.slug)"
              >
                <span class="flex min-w-0 items-center gap-2.5">
                  <span
                    class="grid h-7 w-7 shrink-0 place-items-center rounded-lg"
                    :style="{ backgroundColor: tint(cat.color), color: cat.color || '#dd7878' }"
                  >
                    <ForumIcon :name="cat.icon" />
                  </span>
                  <span class="truncate">{{ cat.name }}</span>
                </span>
                <span class="shrink-0 rounded-full bg-veil px-2 py-0.5 text-xs text-tx-muted">
                  {{ cat.resource_count }}
                </span>
              </button>
            </li>
          </ul>
        </section>

        <!-- Helpful callout -->
        <section class="card p-4">
          <h3 class="text-sm font-semibold text-tx">¿Tenés un proyecto?</h3>
          <p class="mt-1 text-xs leading-relaxed text-tx-muted">
            Compartí tu repo de GitHub, herramienta o guía con la comunidad. Los usuarios pueden valorarlo y seguir sus versiones.
          </p>
          <RouterLink
            :to="authStore.isAuthenticated ? { name: 'create-resource' } : '/login?redirect=/resources/create'"
            class="btn-secondary mt-3 w-full justify-center text-xs"
          >
            Subir enlace externo
          </RouterLink>
        </section>
      </aside>

      <!-- Main content -->
      <div class="space-y-5">
        <!-- Toolbar: Search + Sort -->
        <div class="card flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center">
          <form class="relative flex-1" role="search" @submit.prevent="applySearch">
            <svg class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-tx-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              v-model="searchInput"
              type="search"
              placeholder="Buscar recursos por título o descripción..."
              aria-label="Buscar recursos"
              class="input pl-9 pr-20"
            />
            <button
              type="submit"
              class="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md bg-primary px-3 py-1 text-xs font-medium text-on-primary transition-colors hover:bg-primary-hover"
            >
              Buscar
            </button>
          </form>

          <label class="flex shrink-0 items-center gap-2 text-xs text-tx-muted">
            <span>Ordenar</span>
            <select v-model="sort" class="input w-auto py-1.5 text-xs" @change="handleSortChange">
              <option value="newest">Más recientes</option>
              <option value="updated">Última actualización</option>
              <option value="top_rated">Mejor valorados</option>
              <option value="most_downloads">Más descargados</option>
              <option value="most_views">Más vistos</option>
              <option value="oldest">Más antiguos</option>
            </select>
          </label>
        </div>

        <!-- Featured spotlight -->
        <section
          v-if="!loading && !activeSearch && pagination.page === 1 && featuredResources.length > 0"
          class="space-y-3"
        >
          <h2 class="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary">
            <svg class="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
            Destacados
          </h2>
          <div class="grid gap-4 md:grid-cols-3">
            <RouterLink
              v-for="item in featuredResources"
              :key="`feat-${item.id}`"
              :to="{ name: 'resource-detail', params: { categorySlug: item.category_slug, resourceSlug: item.slug } }"
              class="group flex flex-col rounded-xl border border-primary/40 bg-gradient-to-br from-surface to-primary-soft/40 p-4 transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-md"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="badge badge-warning text-[10px]">Destacado</span>
                <span v-if="item.version_string || item.version" class="rounded bg-veil px-2 py-0.5 font-mono text-[11px] text-tx-muted">
                  v{{ item.version_string || item.version }}
                </span>
              </div>
              <h3 class="mt-2.5 line-clamp-1 text-base font-semibold text-tx transition-colors group-hover:text-primary">
                {{ item.title }}
              </h3>
              <p class="mt-1 line-clamp-2 flex-1 text-xs leading-relaxed text-tx-muted">
                {{ plainExcerpt(item.description, 100) }}
              </p>
              <div class="mt-3 flex items-center justify-between border-t border-line/60 pt-2.5 text-xs text-tx-muted">
                <span class="truncate">{{ item.author_username }}</span>
                <span class="flex items-center gap-1 font-medium text-warning">
                  ★ {{ Number(item.rating || 0).toFixed(1) }}
                </span>
              </div>
            </RouterLink>
          </div>
        </section>

        <!-- Error state -->
        <div v-if="error" class="card border-danger/40 p-6 text-center" role="alert">
          <p class="text-sm font-medium text-danger">{{ error }}</p>
          <button type="button" class="btn-secondary mt-3" @click="loadResources">Reintentar</button>
        </div>

        <!-- Loading skeletons -->
        <div v-else-if="loading" class="grid gap-4 md:grid-cols-2">
          <div v-for="i in 6" :key="i" class="card p-5 space-y-3">
            <div class="flex items-center gap-3">
              <div class="h-10 w-10 animate-pulse rounded-xl bg-veil-strong"></div>
              <div class="flex-1 space-y-2">
                <div class="h-4 w-2/3 animate-pulse rounded bg-veil-strong"></div>
                <div class="h-3 w-1/3 animate-pulse rounded bg-veil-strong"></div>
              </div>
            </div>
            <div class="h-3 w-full animate-pulse rounded bg-veil-strong"></div>
            <div class="h-3 w-4/5 animate-pulse rounded bg-veil-strong"></div>
            <div class="flex justify-between pt-2">
              <div class="h-3 w-20 animate-pulse rounded bg-veil-strong"></div>
              <div class="h-3 w-24 animate-pulse rounded bg-veil-strong"></div>
            </div>
          </div>
        </div>

        <!-- Resource grid -->
        <div v-else-if="resources.length > 0" class="grid gap-4 md:grid-cols-2">
          <article
            v-for="item in resources"
            :key="item.id"
            class="card group flex flex-col overflow-hidden transition-all hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-md"
          >
            <div class="flex flex-1 flex-col p-5">
              <div class="flex items-start gap-3">
                <span
                  class="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-base font-bold transition-transform group-hover:scale-105"
                  :style="{ backgroundColor: tint(item.category_color), color: item.category_color || '#dd7878' }"
                >
                  {{ item.title.charAt(0).toUpperCase() }}
                </span>

                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span
                      class="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium"
                      :style="{ backgroundColor: tint(item.category_color), color: item.category_color || 'var(--use-text-main)' }"
                    >
                      {{ item.category_name }}
                    </span>
                    <span v-if="item.version_string || item.version" class="rounded bg-veil px-1.5 py-0.5 font-mono text-[11px] text-tx-muted">
                      {{ item.version_string || item.version }}
                    </span>
                    <span v-if="item.is_featured" class="badge badge-warning text-[10px]">Destacado</span>
                  </div>

                  <RouterLink
                    :to="{ name: 'resource-detail', params: { categorySlug: item.category_slug, resourceSlug: item.slug } }"
                    class="mt-1.5 block truncate text-base font-semibold text-tx transition-colors group-hover:text-primary"
                  >
                    {{ item.title }}
                  </RouterLink>
                </div>
              </div>

              <p class="mt-3 line-clamp-2 flex-1 text-sm leading-relaxed text-tx-muted">
                {{ plainExcerpt(item.description) }}
              </p>

              <!-- Tags -->
              <div v-if="item.tags && item.tags.length > 0" class="mt-3 flex flex-wrap gap-1.5">
                <span
                  v-for="tag in item.tags.slice(0, 4)"
                  :key="tag.id"
                  class="rounded-md border border-line bg-veil px-2 py-0.5 text-[11px] text-tx-muted"
                >
                  #{{ tag.name }}
                </span>
              </div>

              <!-- Rating & domain row -->
              <div class="mt-4 flex items-center justify-between gap-2 text-xs">
                <div class="flex items-center gap-1.5">
                  <span class="flex items-center tracking-tight" :aria-label="`Valoración ${Number(item.rating || 0).toFixed(1)} de 5`">
                    <span
                      v-for="star in 5"
                      :key="star"
                      :class="star <= Math.round(Number(item.rating || 0)) ? 'text-warning' : 'text-line-strong/30'"
                    >★</span>
                  </span>
                  <span class="font-medium text-tx">{{ Number(item.rating || 0).toFixed(1) }}</span>
                  <span class="text-tx-muted">({{ item.review_count }})</span>
                </div>
                <span class="truncate text-tx-muted">{{ hostFromUrl(item.external_url) }}</span>
              </div>
            </div>

            <!-- Card footer -->
            <div class="flex items-center justify-between gap-2 border-t border-line bg-veil/40 px-5 py-2.5 text-xs text-tx-muted">
              <div class="flex min-w-0 items-center gap-2">
                <img
                  v-if="item.author_avatar_url"
                  :src="item.author_avatar_url"
                  :alt="item.author_username"
                  class="h-5 w-5 rounded-full object-cover"
                />
                <span v-else class="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary-soft text-[10px] font-semibold text-primary">
                  {{ item.author_username.charAt(0).toUpperCase() }}
                </span>
                <span class="truncate font-medium text-tx">{{ item.author_username }}</span>
                <span aria-hidden="true">·</span>
                <span class="shrink-0">{{ formatRelativeTime(item.updated_at || item.created_at) }}</span>
              </div>

              <div class="flex shrink-0 items-center gap-3">
                <span class="flex items-center gap-1" title="Descargas">
                  <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  {{ formatNumber(item.download_count) }}
                </span>
                <span class="flex items-center gap-1" title="Vistas">
                  <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  {{ formatNumber(item.view_count) }}
                </span>
              </div>
            </div>
          </article>
        </div>

        <!-- Empty state -->
        <div v-else class="card px-6 py-14 text-center">
          <div class="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary-soft text-primary">
            <svg class="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          </div>
          <h3 class="mt-4 text-base font-semibold text-tx">Todavía no hay recursos acá</h3>
          <p class="mx-auto mt-1 max-w-sm text-sm text-tx-muted">
            {{ activeSearch
              ? 'No encontramos recursos que coincidan con tu búsqueda. Probá con otros términos.'
              : 'Sé el primero en compartir un proyecto, herramienta o guía en esta categoría.' }}
          </p>
          <div class="mt-5 flex flex-wrap justify-center gap-2">
            <button v-if="activeSearch" type="button" class="btn-secondary" @click="clearSearch">
              Limpiar búsqueda
            </button>
            <RouterLink
              v-if="authStore.isAuthenticated"
              :to="{ name: 'create-resource' }"
              class="btn-primary"
            >
              Publicar el primer recurso
            </RouterLink>
          </div>
        </div>

        <!-- Pagination -->
        <div v-if="pagination.total_pages > 1" class="flex flex-wrap items-center justify-center gap-2 pt-2">
          <button type="button" class="btn-secondary" :disabled="pagination.page === 1" @click="goToPage(pagination.page - 1)">
            Anterior
          </button>
          <button
            v-for="p in visiblePages"
            :key="p"
            type="button"
            class="h-9 min-w-9 rounded-lg border px-3 text-sm font-medium transition-colors"
            :class="p === pagination.page ? 'border-primary bg-primary text-on-primary' : 'border-line bg-surface text-tx hover:bg-veil'"
            @click="goToPage(p)"
          >
            {{ p }}
          </button>
          <button type="button" class="btn-secondary" :disabled="pagination.page >= pagination.total_pages" @click="goToPage(pagination.page + 1)">
            Siguiente
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

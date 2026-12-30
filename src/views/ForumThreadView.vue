<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import ForumIcon from '@/components/ForumIcon.vue'
import { categoryApi, forumApi, threadApi } from '@/api/endpoints'
import { useAuthStore } from '@/stores/auth'
import { getWebSocket } from '@/composables/useWebSocket'
import { formatDate, formatRelativeTime } from '@/utils/date'
import type { Category, Forum, ThreadWithDetails } from '@/types'

const props = defineProps<{
  categorySlugProp?: string
  forumSlugProp?: string
}>()

const route = useRoute()
const authStore = useAuthStore()
const { isUserOnline } = getWebSocket()

const category = ref<Category | null>(null)
const forum = ref<Forum | null>(null)
const threads = ref<ThreadWithDetails[]>([])
const loading = ref(true)
const notFound = ref(false)
const pagination = ref({ page: 1, per_page: 20, total: 0, total_pages: 0 })
const sort = ref('newest')

const categorySlug = computed(() => props.categorySlugProp || (route.params.categorySlug as string))
const forumSlug = computed(() => props.forumSlugProp || (route.params.forumSlug as string) || (route.params.threadSlug as string))

const loadCategory = async () => {
  try {
    const response = await categoryApi.list({ with_stats: true })
    category.value = (response.data as Category[]).find((c) => c.slug === categorySlug.value) ?? null
  } catch (err) {
    console.error('Error loading category:', err)
  }
}

const loadForum = async () => {
  if (!category.value) {
    notFound.value = true
    loading.value = false
    return
  }
  try {
    const response = await forumApi.listByCategory(category.value.id, { include_inactive: false })
    forum.value = response.data.find((f) => f.slug === forumSlug.value) ?? null
    if (!forum.value) {
      notFound.value = true
      loading.value = false
    } else {
      notFound.value = false
    }
  } catch (err) {
    console.error('Error loading forum:', err)
    notFound.value = true
    loading.value = false
  }
}

const loadThreads = async () => {
  if (!forum.value) return
  loading.value = true
  try {
    const response = await threadApi.list({
      category_id: category.value?.id,
      forum_id: forum.value?.id,
      page: pagination.value.page,
      per_page: pagination.value.per_page,
      sort: sort.value,
    })
    threads.value = response.data
    pagination.value.total = response.total
    pagination.value.total_pages = response.total_pages
  } catch (err) {
    console.error('Error loading threads:', err)
  } finally {
    loading.value = false
  }
}

const loadAll = async () => {
  loading.value = true
  notFound.value = false
  await loadCategory()
  await loadForum()
  if (!notFound.value) {
    await loadThreads()
  }
}

function formatLastSeen(date: string | null): string {
  if (!date) return 'N/A'
  const d = new Date(date)
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffDays = Math.floor(diffMs / 86400000)
  if (diffDays === 0) return 'Hoy'
  if (diffDays === 1) return 'Ayer'
  return `hace ${diffDays} días`
}

onMounted(loadAll)

watch([categorySlug, forumSlug], () => {
  pagination.value.page = 1
  loadAll()
})

const handleSortChange = (newSort: string) => {
  sort.value = newSort
  pagination.value.page = 1
  loadThreads()
}
const handlePageChange = (page: number) => {
  pagination.value.page = page
  loadThreads()
}

const threadPreview = (content: string) => {
  const plain = content
    .replace(/[#*`_\[\]()~>|-]/g, '')
    .replace(/\n+/g, ' ')
  .trim()
  return plain.length > 150 ? plain.slice(0, 150) + '…' : plain
}

const getVisiblePages = computed(() => {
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

const tint = (color: string | null) => `${color ?? '#4F46E5'}1a`
</script>

<template>
  <div v-if="notFound" class="card px-6 py-16 text-center">
    <h1 class="text-xl font-bold text-tx">Foro no encontrado</h1>
    <p class="mt-2 text-sm text-tx-muted">El foro que buscás no existe o fue movido.</p>
    <RouterLink to="/forum" class="btn-primary mt-5">Volver al foro</RouterLink>
  </div>

  <div v-else class="space-y-6">
    <!-- Forum header with colored sidebar (XenForo style) -->
    <section class="forum-header rounded-t-xl bg-gradient-to-b from-primary/10 via-surface to-surface px-6 py-4 border-b border-line/60">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" :style="{ backgroundColor: tint(forum?.color ?? null), color: forum?.color ?? '#4F46E5' }">
          <ForumIcon :name="forum?.icon" class="h-5 w-5" />
        </div>
        <div class="min-w-0">
          <h1 class="text-lg font-bold tracking-tight text-tx">{{ forum?.name }}</h1>
          <p class="text-sm text-tx-muted/70">{{ forum?.description || 'Discusión sobre este tema' }}</p>
        </div>
      </div>
    </section>

    <!-- Forum stats -->
    <section class="forum-stats rounded bg-surface/50 p-4 border border-line/60">
      <div class="flex flex-wrap items-center gap-4 text-xs text-tx-muted">
        <span class="flex items-center gap-1.5">
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          {{ pagination.total }} hilos
        </span>
        <span class="flex items-center gap-1.5">
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          {{ forum?.thread_count || 0 }} threads
        </span>
      </div>
    </section>

    <!-- Threads list -->
    <section class="thread-list">
      <nav class="flex items-center gap-1.5 text-xs text-tx-muted" aria-label="Ruta de navegación">
        <RouterLink to="/forum" class="transition-colors hover:text-primary">Foro</RouterLink>
        <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
        </svg>
        <RouterLink v-if="category?.slug" :to="{ name: 'category', params: { categorySlug: category.slug } }" class="transition-colors hover:text-primary">
          {{ category.name }}
        </RouterLink>
        <span class="text-tx">{{ forum?.name }}</span>
      </nav>

      <div v-if="loading" class="divide-y divide-line">
        <div v-for="i in 5" :key="i" class="flex items-center gap-4 px-5 py-4">
          <div class="h-9 w-9 shrink-0 rounded-lg animate-pulse bg-surface/30"></div>
          <div class="flex-1 space-y-2">
            <div class="h-4 w-2/3 animate-pulse rounded bg-surface/30"></div>
            <div class="h-3 w-1/3 animate-pulse rounded bg-surface/30"></div>
          </div>
        </div>
      </div>

      <div v-else>
        <ul class="divide-y divide-line" role="list">
          <li v-for="thread in threads" :key="thread.id" class="forum-thread-row px-4 py-3 transition-colors hover:bg-surface/30">
            <RouterLink
              :to="{ name: 'thread', params: { categorySlug: thread.category_slug, threadSlug: thread.slug } }"
              class="flex items-center gap-3 w-full touch-target"
            >
              <div class="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" :style="{ backgroundColor: tint(forum?.color ?? null), color: forum?.color || '#4F46E5' }">
                <ForumIcon :name="thread.author_username ? thread.author_username.charAt(0) : 'U' " class="h-5 w-5 font-medium" />
              </div>

              <div class="flex-1 min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <h3 class="text-base font-medium text-tx truncate transition-colors group-hover:text-primary">
                    {{ thread.title }}
                  </h3>
                  <span v-if="thread.is_pinned" class="badge badge-warning text-[0.65em] ml-1">Fijado</span>
                  <span v-if="thread.is_locked" class="badge badge-danger text-[0.65em] ml-1">Cerrado</span>

                  <span v-if="thread.author_reputation" class="text-[0.65em] ms-2 text-tx-muted">
                    Rep: {{ thread.author_reputation }}
                  </span>
                </div>
                <p class="mt-1 text-sm text-tx-muted line-clamp-1">{{ threadPreview(thread.content) }}</p>
              </div>

              <div class="flex items-center gap-3 text-xs text-tx-muted">
                <span class="flex items-center gap-1">
                  <svg class="h-3.5 w-3.5 fill-current" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  {{ thread.reply_count }} respuestas
                </span>
                <span class="flex items-center gap-1">
                  <svg class="h-3.5 w-3.5 fill-current" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  {{ thread.view_count }} vistas
                </span>

                <span v-if="thread.last_activity_at" class="text-[0.65em] ms-1 text-tx-muted/60">
                  {{ formatLastSeen(thread.last_activity_at) }}
                </span>

                <span v-if="isUserOnline(thread.author_id)" class="flex items-center gap-1 text-success">
                  <span class="w-1.5 h-1.5 rounded-full animate-pulse" />
                  <span class="text-xs text-success">En línea</span>
                </span>
              </div>
            </RouterLink>
          </li>
        </ul>
      </div>

      <!-- Empty state -->
      <div v-if="!loading && threads.length === 0" class="px-6 py-12 text-center">
        <h3 class="text-base font-medium text-tx">No hay hilos</h3>
        <p class="mt-1 text-sm text-tx-muted">No hay hilos en este foro aún.</p>
        <RouterLink v-if="authStore.isAuthenticated" :to="{ name: 'create-thread', query: { category: category?.slug, forum: forum?.slug } }" class="btn-primary mt-4 gap-2">
          Crear el primer hilo
        </RouterLink>
      </div>

      <!-- Pagination -->
      <div v-if="pagination.total_pages > 1" class="mt-4 flex flex-wrap items-center justify-center gap-2 border-t border-line/60 pt-4">
        <button class="btn-secondary" :disabled="pagination.page === 1" @click="handlePageChange(pagination.page - 1)">Anterior</button>
        <div class="flex flex-wrap gap-1 justify-center">
          <button
            v-for="page in getVisiblePages"
            :key="page"
            class="h-9 min-w-9 rounded-lg border px-3 text-sm font-medium transition-colors touch-target"
            :class="page === pagination.page ? 'border-primary bg-primary text-on-primary' : 'border-line bg-surface text-tx hover:bg-veil'"
            @click="handlePageChange(page)"
          >
            {{ page }}
          </button>
        </div>
        <button class="btn-secondary" :disabled="pagination.page === pagination.total_pages" @click="handlePageChange(pagination.page + 1)">Siguiente</button>
      </div>
    </section>
  </div>
</template>
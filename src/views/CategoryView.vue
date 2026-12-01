<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useRoute, useRouter } from 'vue-router'
import ForumIcon from '@/components/ForumIcon.vue'
import { categoryApi, threadApi } from '@/api/endpoints'
import { useAuthStore } from '@/stores/auth'
import { formatDate, formatRelativeTime } from '@/utils/date'
import type { Category, ThreadWithDetails } from '@/types'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const category = ref<Category | null>(null)
const threads = ref<ThreadWithDetails[]>([])
const loading = ref(true)
const pagination = ref({ page: 1, per_page: 20, total: 0, total_pages: 0 })
const sort = ref('newest')

const categorySlug = computed(() => route.params.categorySlug as string)

const loadCategory = async () => {
  try {
    const response = await categoryApi.list({ with_stats: true })
    category.value = (response.data as Category[]).find((c) => c.slug === categorySlug.value) ?? null
  } catch (err) {
    console.error('Error loading category:', err)
  }
}

const loadThreads = async () => {
  loading.value = true
  try {
    const response = await threadApi.list({
      category_id: category.value?.id,
      page: pagination.value.page,
      per_page: pagination.value.per_page,
      sort: sort.value,
    })
    threads.value = response.data.data
    pagination.value.total = response.data.total
    pagination.value.total_pages = response.data.total_pages
  } catch (err) {
    console.error('Error loading threads:', err)
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await loadCategory()
  await loadThreads()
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
const createThread = () => {
  router.push({ name: 'create-thread', query: { category: category.value?.slug } })
}

const tint = (color: string | null) => `${color ?? '#4F46E5'}1a`

const getVisiblePages = computed(() => {
  const pages = []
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
</script>

<template>
  <div class="space-y-6">
    <nav class="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400" aria-label="Ruta de navegación">
      <RouterLink to="/forum" class="transition-colors hover:text-indigo-600 dark:hover:text-indigo-400">Foro</RouterLink>
      <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
      </svg>
      <span class="text-gray-900 dark:text-gray-200">{{ category?.name ?? 'Categoría' }}</span>
    </nav>

    <section class="card overflow-hidden">
      <div class="flex flex-wrap items-center gap-4 border-b border-gray-200 px-5 py-4 dark:border-gray-700">
        <span
          class="grid h-12 w-12 shrink-0 place-items-center rounded-xl"
          :style="{ backgroundColor: tint(category?.color ?? null), color: category?.color ?? '#4F46E5' }"
        >
          <ForumIcon :name="category?.icon" />
        </span>
        <div class="min-w-0 flex-1">
          <h1 class="text-xl font-bold tracking-tight text-gray-900 dark:text-white">{{ category?.name ?? 'Categoría' }}</h1>
          <p v-if="category?.description" class="mt-0.5 line-clamp-1 text-sm text-gray-500 dark:text-gray-400">
            {{ category.description }}
          </p>
        </div>
        <RouterLink v-if="authStore.isAuthenticated" :to="{ name: 'create-thread', query: { category: category?.slug } }" class="btn-primary gap-2">
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Nuevo hilo
        </RouterLink>
      </div>

      <div class="flex items-center justify-between gap-3 border-b border-gray-200 px-5 py-2.5 dark:border-gray-700">
        <p class="text-xs text-gray-500 dark:text-gray-400">{{ pagination.total }} hilos</p>
        <label class="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
          Ordenar
          <select
            id="sort"
            v-model="sort"
            class="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            @change="handleSortChange(sort)"
          >
            <option value="newest">Mas recientes</option>
            <option value="oldest">Mas antiguos</option>
            <option value="most_replies">Mas respuestas</option>
            <option value="most_views">Mas vistas</option>
          </select>
        </label>
      </div>

      <div v-if="loading" class="divide-y divide-gray-200 dark:divide-gray-700/70">
        <div v-for="i in 5" :key="i" class="flex items-center gap-4 px-5 py-4">
          <div class="h-9 w-9 shrink-0 animate-pulse rounded-full bg-gray-200 dark:bg-gray-700"></div>
          <div class="flex-1 space-y-2">
            <div class="h-4 w-2/3 animate-pulse rounded bg-gray-200 dark:bg-gray-700"></div>
            <div class="h-3 w-1/3 animate-pulse rounded bg-gray-200 dark:bg-gray-700"></div>
          </div>
        </div>
      </div>

      <div v-else>
        <ul class="divide-y divide-gray-200 dark:divide-gray-700/70">
          <li v-for="thread in threads" :key="thread.id">
            <RouterLink
              :to="{ name: 'thread', params: { categorySlug: thread.category_slug, threadSlug: thread.slug } }"
              class="group grid gap-3 px-5 py-4 transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/40 md:grid-cols-[minmax(0,1fr)_6rem_13rem] md:items-center"
            >
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="truncate text-[15px] font-semibold text-gray-900 transition-colors group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-300">
                    {{ thread.title }}
                  </span>
                  <span v-if="thread.is_pinned" class="badge badge-warning">Fijado</span>
                  <span v-if="thread.is_locked" class="badge badge-danger">Cerrado</span>
                </div>
                <p class="mt-0.5 line-clamp-1 text-sm text-gray-500 dark:text-gray-400">{{ thread.content }}</p>
                <div class="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                  <span class="grid h-5 w-5 place-items-center rounded-full bg-indigo-100 text-[10px] font-medium text-indigo-600 dark:bg-indigo-900/60 dark:text-indigo-300">
                    {{ thread.author_username.charAt(0).toUpperCase() }}
                  </span>
                  <span class="font-medium text-gray-700 dark:text-gray-300">{{ thread.author_username }}</span>
                  <span aria-hidden="true">·</span>
                  <span>{{ formatDate(thread.created_at) }}</span>
                  <span class="md:hidden">{{ thread.reply_count }} respuestas · {{ thread.view_count }} vistas</span>
                </div>
              </div>

              <div class="hidden gap-4 text-xs text-gray-500 dark:text-gray-400 md:flex">
                <span>
                  <span class="block text-sm font-semibold leading-tight text-gray-900 dark:text-white">{{ thread.reply_count }}</span>
                  respuestas
                </span>
                <span>
                  <span class="block text-sm font-semibold leading-tight text-gray-900 dark:text-white">{{ thread.view_count }}</span>
                  vistas
                </span>
              </div>

              <div class="hidden min-w-0 text-xs text-gray-500 dark:text-gray-400 md:block">
                <span class="block font-medium text-gray-900 dark:text-white">{{ thread.author_username }}</span>
                <span class="mt-0.5 block">{{ formatRelativeTime(thread.last_activity_at) }}</span>
              </div>
            </RouterLink>
          </li>
        </ul>

        <div v-if="!loading && threads.length === 0" class="px-5 py-12 text-center">
          <h3 class="text-sm font-medium text-gray-900 dark:text-white">No hay hilos</h3>
          <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">No hay hilos en esta categoría aún.</p>
          <RouterLink v-if="authStore.isAuthenticated" :to="{ name: 'create-thread', query: { category: category?.slug } }" class="btn-primary mt-4 gap-2">
            Crear el primer hilo
          </RouterLink>
        </div>
      </div>

      <div v-if="pagination.total_pages > 1" class="flex items-center justify-center gap-2 border-t border-gray-200 px-5 py-3 dark:border-gray-700">
        <button class="btn-secondary" :disabled="pagination.page === 1" @click="handlePageChange(pagination.page - 1)">Anterior</button>
        <div class="flex gap-1">
          <button
            v-for="page in getVisiblePages"
            :key="page"
            class="h-9 min-w-9 rounded-lg border px-3 text-sm font-medium transition-colors"
            :class="page === pagination.page
              ? 'border-indigo-600 bg-indigo-600 text-white'
              : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700'"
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

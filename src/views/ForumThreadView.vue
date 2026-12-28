<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import ForumIcon from '@/components/ForumIcon.vue'
import { categoryApi, forumApi, threadApi } from '@/api/endpoints'
import { useAuthStore } from '@/stores/auth'
import { formatDate, formatRelativeTime } from '@/utils/date'
import type { Category, Forum, ThreadWithDetails } from '@/types'

const props = defineProps<{
  categorySlugProp?: string
  forumSlugProp?: string
}>()

const route = useRoute()
const authStore = useAuthStore()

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

const tint = (color: string | null) => `${color ?? '#4F46E5'}1a`
</script>

<template>
  <div v-if="notFound" class="card px-6 py-16 text-center">
    <h1 class="text-xl font-bold text-tx">Foro no encontrado</h1>
    <p class="mt-2 text-sm text-tx-muted">El foro que buscás no existe o fue movido.</p>
    <RouterLink to="/forum" class="btn-primary mt-5">Volver al foro</RouterLink>
  </div>

  <div v-else class="space-y-6">
    <nav class="flex items-center gap-1.5 text-xs text-tx-muted" aria-label="Ruta de navegación">
      <RouterLink to="/forum" class="transition-colors hover:text-primary">Foro</RouterLink>
      <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
      </svg>
      <RouterLink v-if="category?.slug" :to="{ name: 'category', params: { categorySlug: category.slug } }" class="transition-colors hover:text-primary">
        {{ category.name }}
      </RouterLink>
      <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
      </svg>
      <span class="text-tx">{{ forum?.name }}</span>
    </nav>

    <section class="card overflow-hidden">
      <div class="flex flex-wrap items-center gap-4 border-b border-line px-5 py-4">
        <span
          class="grid h-12 w-12 shrink-0 place-items-center rounded-xl"
          :style="{ backgroundColor: tint(forum?.color ?? null), color: forum?.color ?? '#4F46E5' }"
        >
          <ForumIcon :name="forum?.icon" />
        </span>
        <div class="min-w-0 flex-1">
          <h1 class="text-xl font-bold tracking-tight text-tx">{{ forum?.name }}</h1>
          <p v-if="forum?.description" class="mt-0.5 line-clamp-1 text-sm text-tx-muted">
            {{ forum.description }}
          </p>
        </div>
        <RouterLink v-if="authStore.isAuthenticated" :to="{ name: 'create-thread', query: { category: category?.slug, forum: forum?.slug } }" class="btn-primary gap-2">
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Nuevo hilo
        </RouterLink>
      </div>

      <div class="flex items-center justify-between gap-3 border-b border-line px-5 py-2.5">
        <p class="text-xs text-tx-muted">{{ pagination.total }} hilos</p>
        <label class="flex items-center gap-2 text-xs text-tx-muted">
          Ordenar
          <select
            id="sort"
            v-model="sort"
            class="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-tx focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
            @change="handleSortChange(sort)"
          >
            <option value="newest">Mas recientes</option>
            <option value="oldest">Mas antiguos</option>
            <option value="most_replies">Mas respuestas</option>
            <option value="most_views">Mas vistas</option>
          </select>
        </label>
      </div>

      <div v-if="loading" class="divide-y divide-line">
        <div v-for="i in 5" :key="i" class="flex items-center gap-4 px-5 py-4">
          <div class="h-9 w-9 shrink-0 animate-pulse rounded-full bg-veil-strong"></div>
          <div class="flex-1 space-y-2">
            <div class="h-4 w-2/3 animate-pulse rounded bg-veil-strong"></div>
            <div class="h-3 w-1/3 animate-pulse rounded bg-veil-strong"></div>
          </div>
        </div>
      </div>

      <div v-else>
        <ul class="divide-y divide-line">
          <li v-for="thread in threads" :key="thread.id">
            <RouterLink
              :to="{ name: 'thread', params: { categorySlug: thread.category_slug, threadSlug: thread.slug } }"
              class="group grid gap-3 px-5 py-4 transition-colors hover:bg-veil touch-target md:grid-cols-[4rem_minmax(0,1fr)_6rem_13rem] md:items-center"
            >
              <div class="hidden md:block flex items-center justify-center">
                <span class="grid h-12 w-12 place-items-center rounded-full bg-primary-soft text-sm font-medium text-primary">
                  {{ thread.author_username.charAt(0).toUpperCase() }}
                </span>
              </div>

              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="truncate text-[15px] font-semibold text-tx transition-colors group-hover:text-primary">
                    {{ thread.title }}
                  </span>
                  <span v-if="thread.is_pinned" class="badge badge-warning">Fijado</span>
                  <span v-if="thread.is_locked" class="badge badge-danger">Cerrado</span>
                </div>
                <p class="mt-0.5 line-clamp-1 text-sm text-tx-muted">{{ threadPreview(thread.content) }}</p>
                <div class="mt-2 flex flex-wrap items-center gap-2 text-xs text-tx-muted">
                  <span class="grid h-5 w-5 place-items-center rounded-full bg-primary-soft text-[10px] font-medium text-primary md:hidden">
                    {{ thread.author_username.charAt(0).toUpperCase() }}
                  </span>
                  <span class="font-medium text-tx">{{ thread.author_username }}</span>
                  <span aria-hidden="true">·</span>
                  <span>{{ formatDate(thread.created_at) }}</span>
                  <span>{{ thread.reply_count }} respuestas · {{ thread.view_count }} vistas</span>
                </div>
              </div>

              <div class="hidden gap-4 text-xs text-tx-muted md:flex">
                <span class="flex flex-col items-center">
                  <span class="text-sm font-semibold leading-tight text-tx">{{ thread.reply_count }}</span>
                  <span class="text-[10px] text-tx-muted">respuestas</span>
                </span>
                <span class="flex flex-col items-center">
                  <span class="text-sm font-semibold leading-tight text-tx">{{ thread.view_count }}</span>
                  <span class="text-[10px] text-tx-muted">vistas</span>
                </span>
              </div>

              <div class="hidden min-w-0 text-xs text-tx-muted md:block md:pl-4">
                <span class="block font-medium text-tx">{{ thread.author_username }}</span>
                <span class="mt-0.5 block">{{ formatRelativeTime(thread.last_activity_at) }}</span>
              </div>
            </RouterLink>
          </li>
        </ul>

        <div v-if="!loading && threads.length === 0" class="px-5 py-12 text-center">
          <h3 class="text-sm font-medium text-tx">No hay hilos</h3>
          <p class="mt-1 text-sm text-tx-muted">No hay hilos en este foro aún.</p>
          <RouterLink v-if="authStore.isAuthenticated" :to="{ name: 'create-thread', query: { category: category?.slug, forum: forum?.slug } }" class="btn-primary mt-4 gap-2">
            Crear el primer hilo
          </RouterLink>
        </div>
      </div>

      <div v-if="pagination.total_pages > 1" class="flex flex-wrap items-center justify-center gap-2 border-t border-line px-5 py-3">
        <button class="btn-secondary" :disabled="pagination.page === 1" @click="handlePageChange(pagination.page - 1)">Anterior</button>
        <div class="flex flex-wrap gap-1 justify-center">
          <button
            v-for="page in getVisiblePages"
            :key="page"
            class="h-10 min-w-10 rounded-lg border px-3 text-sm font-medium transition-colors touch-target"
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
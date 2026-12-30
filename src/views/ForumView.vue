<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { getWebSocket } from '@/composables/useWebSocket'
import { RouterLink } from 'vue-router'
import ForumIcon from '@/components/ForumIcon.vue'
import { categoryApi, threadApi } from '@/api/endpoints'
import { useAuthStore } from '@/stores/auth'
import { formatRelativeTime } from '@/utils/date'
import type { CategoryWithStats, ThreadWithDetails } from '@/types'

const authStore = useAuthStore()
const { isUserOnline } = getWebSocket()

// Extract reactive values for template to avoid TypeScript issues
const isAuthenticated = computed(() => authStore.isAuthenticated)
const currentUser = computed(() => authStore.user)
const categories = ref<CategoryWithStats[]>([])
const activeGroup = ref<string | null>(null)
const groups = ref<ThreadWithDetails[]>([])
const latestThreads = ref<ThreadWithDetails[]>([])
const trendingThreads = ref<ThreadWithDetails[]>([])
const latestArticles = ref<ThreadWithDetails[]>([])
const loading = ref(true)

const totalThreads = computed(() => categories.value.reduce((sum, category) => sum + category.thread_count, 0))
const totalPosts = computed(() => categories.value.reduce((sum, category) => sum + category.post_count, 0))

const tint = (color: string | null) => `${color ?? '#4F46E5'}1a`

const loadCategories = async () => {
  loading.value = true
  try {
    const response = await categoryApi.list({ with_stats: true })
    categories.value = response.data as CategoryWithStats[]
  } catch (err) {
    console.error('Error loading categories:', err)
  } finally {
    loading.value = false
  }
}

const loadLatestThreads = async () => {
  try {
    const params: any = { page: 1, per_page: 5, sort: 'newest' }
    if (activeGroup.value) {
      params.group_id = activeGroup.value
    }
    const response = await threadApi.list(params)
    latestThreads.value = response.data
  } catch (err) {
    console.error('Error loading latest threads:', err)
  }
}

const loadTrendingThreads = async () => {
  try {
    const params: any = { page: 1, per_page: 5, sort: 'most_views' }
    if (activeGroup.value) {
      params.group_id = activeGroup.value
    }
    const response = await threadApi.list(params)
    trendingThreads.value = response.data
  } catch (err) {
    console.error('Error loading trending threads:', err)
  }
}

const loadLatestArticles = async () => {
  try {
    const response = await threadApi.list({ page: 1, per_page: 5, sort: 'newest', thread_type: 'article' })
    latestArticles.value = response.data
  } catch (err) {
    console.error('Error loading latest articles:', err)
  }
}

function loadGroups() {
  threadApi.list({ forum_id: 'all', per_page: 10 })
    .then((response: any) => {
      groups.value = response.data
    })
    .catch((err) => {
      console.error('Error loading groups:', err)
    })
}

onMounted(() => {
  loadCategories()
  loadGroups()
  loadLatestThreads()
  loadTrendingThreads()
  loadLatestArticles()
})
</script>

<template>
  <div class="space-y-6">
    <section class="relative overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-surface via-surface to-primary-soft/50 p-6 sm:p-8 shadow-sm">
      <div class="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-primary/15 blur-2xl" aria-hidden="true"></div>
      <div class="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-secondary/10 blur-2xl" aria-hidden="true"></div>
      <div class="relative flex flex-wrap items-end justify-between gap-4">
        <div>
          <p class="text-xs font-semibold uppercase tracking-widest text-primary">Comunidad</p>
          <h1 class="mt-1 text-2xl font-bold tracking-tight text-tx sm:text-3xl">Foro VasakOS</h1>
          <p class="mt-1 max-w-2xl text-sm text-tx-muted">
            Comparte conocimiento, resuelve dudas y colabora con la comunidad.
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <RouterLink to="/resources" class="btn-secondary gap-2">
            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
            Explorar recursos
          </RouterLink>
          <RouterLink v-if="isAuthenticated" to="/create-thread" class="btn-primary gap-2 shadow-sm">
            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
            </svg>
            Nuevo hilo
          </RouterLink>
        </div>
      </div>
    </section>

    <div class="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div v-if="loading" class="space-y-6">
        <div v-for="i in 5" :key="i" class="card overflow-hidden animate-pulse">
          <div class="border-b border-line px-4 py-3">
            <div class="h-4 w-1/4 bg-veil-strong rounded"></div>
          </div>
          <div class="divide-y divide-line p-4">
            <div v-for="j in 3" :key="j" class="flex items-center gap-4 px-4 py-4">
              <div class="h-11 w-11 shrink-0 rounded-lg bg-veil-strong"></div>
              <div class="flex-1 space-y-2">
                <div class="h-4 w-1/3 bg-veil-strong rounded"></div>
                <div class="h-3 w-1/4 bg-veil-strong rounded"></div>
              </div>
            </div>
          </div>
        </div>
      </div>


        <div v-else class="space-y-6">
          <template v-for="category in categories" :key="category.id">
            <section class="card overflow-hidden">
              <!-- Category Header -->
              <div class="flex items-center gap-3 border-b border-line bg-veil/60 px-4 py-2.5">
                <span
                  class="grid h-7 w-7 shrink-0 place-items-center rounded-lg"
                  :style="{ backgroundColor: category.color ? category.color + '1a' : tint(category.color), color: category.color ?? '#4F46E5' }"
                >
                  <ForumIcon :name="category.icon" />
                </span>
                <div class="min-w-0 flex-1 flex items-center gap-2">
                  <h2 class="text-sm font-semibold text-tx">{{ category.name }}</h2>
                  <span v-if="category.description" class="hidden truncate text-xs text-tx-muted sm:inline">{{ category.description }}</span>
                </div>
                <span class="whitespace-nowrap rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-medium text-tx-muted">{{ category.thread_count }} hilos · {{ category.post_count }} mensajes</span>
              </div>

              <!-- Forums in this category -->
              <ul v-if="category.forums && category.forums.length > 0" class="divide-y divide-line">
              <li v-for="forum in category.forums" :key="forum.id">
                <RouterLink
                  :to="{ name: 'forum-threads', params: { categorySlug: category.slug, forumSlug: forum.slug } }"
                  class="group grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 px-4 py-4 transition-colors hover:bg-veil touch-target md:grid-cols-[auto_minmax(0,1fr)_6rem_13rem]"
                >
                  <span
                    class="grid h-11 w-11 shrink-0 place-items-center rounded-lg"
                    :style="{ backgroundColor: forum.color ? forum.color + '1a' : tint(category.color), color: forum.color ?? category.color ?? '#4F46E5' }"
                  >
                    <ForumIcon :name="forum.icon ?? category.icon" />
                  </span>

                  <span class="min-w-0">
                    <span class="block truncate text-[15px] font-semibold text-tx transition-colors group-hover:text-primary">
                      {{ forum.name }}
                    </span>
                    <span v-if="forum.description" class="mt-0.5 line-clamp-1 block text-sm text-tx-muted">
                      {{ forum.description }}
                    </span>
                  </span>

                  <span class="hidden gap-4 text-xs text-tx-muted md:flex">
                    <span class="flex flex-col items-center">
                      <span class="text-sm font-semibold leading-tight text-tx">{{ forum.thread_count }}</span>
                      <span class="text-[10px] text-tx-muted">hilos</span>
                    </span>
                    <span class="flex flex-col items-center">
                      <span class="text-sm font-semibold leading-tight text-tx">{{ forum.post_count }}</span>
                      <span class="text-[10px] text-tx-muted">mensajes</span>
                    </span>
                  </span>

                  <span class="hidden min-w-0 text-xs text-tx-muted md:block">
                    <span v-if="forum.last_post_at" class="block truncate font-medium text-tx">
                      {{ formatRelativeTime(forum.last_post_at) }}
                    </span>
                    <span v-else>Sin mensajes</span>
                  </span>

                  <span class="col-span-2 flex items-center gap-2 text-xs text-tx-muted md:hidden">
                    <span>{{ forum.thread_count }} hilos</span>
                    <span aria-hidden="true">·</span>
                    <span>{{ forum.post_count }} mensajes</span>
                  </span>
                </RouterLink>
              </li>
            </ul>

            <div v-else-if="!loading" class="px-4 py-8 text-center text-sm text-tx-muted">
              No hay foros en esta categoría aún.
            </div>
          </section>
        </template>
      </div>

      <div v-if="!loading && categories.length === 0" class="px-4 py-12 text-center">
        <h3 class="text-sm font-medium text-tx">No hay categorías</h3>
        <p class="mt-1 text-sm text-tx-muted">No hay categorías disponibles en este momento.</p>
      </div>

      <aside class="space-y-6">
        <section class="card overflow-hidden">
          <div class="border-b border-line px-4 py-3">
            <h2 class="text-sm font-semibold text-tx">Últimos mensajes</h2>
          </div>
          <ul class="divide-y divide-line">
            <li v-for="thread in latestThreads" :key="thread.id">
              <RouterLink
                :to="{ name: 'thread', params: { categorySlug: thread.category_slug, threadSlug: thread.slug } }"
                class="block px-4 py-3 transition-colors hover:bg-veil"
              >
                <span class="line-clamp-2 block text-sm font-medium text-tx">{{ thread.title }}</span>
                <span class="mt-1 block text-xs text-tx-muted">
                  {{ thread.author_username }} · {{ formatRelativeTime(thread.last_activity_at) }}
                  
                  <span v-if="isUserOnline(thread.author_id)" class="text-[0.65em] ms-1 text-success font-medium">
                    <span class="w-1 h-1 rounded-full animate-pulse bg-success" />
                    <span class="text-xs text-success">En línea</span>
                  </span>
                </span>
              </RouterLink>
            </li>
            <li v-if="!loading && latestThreads.length === 0" class="px-4 py-8 text-center text-sm text-tx-muted">
              Todavía no hay mensajes.
            </li>
          </ul>
        </section>

        <section class="card overflow-hidden">
          <div class="border-b border-line px-4 py-3">
            <h2 class="text-sm font-semibold text-tx">Trending</h2>
          </div>
          <ul class="divide-y divide-line">
            <li v-for="thread in trendingThreads" :key="thread.id">
              <RouterLink
                :to="{ name: 'thread', params: { categorySlug: thread.category_slug, threadSlug: thread.slug } }"
                class="block px-4 py-3 transition-colors hover:bg-veil"
              >
                <span class="line-clamp-2 block text-sm font-medium text-tx">{{ thread.title }}</span>
                <div class="mt-1 flex items-center gap-2 text-xs text-tx-muted">
                  <span class="flex items-center gap-1">
                    <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                    {{ thread.view_count }}
                  </span>
                  <span class="flex items-center gap-1">
                    <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                    {{ thread.reply_count }}
                  </span>
                  <span>{{ thread.category_name }}</span>
                </div>
              </RouterLink>
            </li>
            <li v-if="trendingThreads.length === 0" class="px-4 py-8 text-center text-sm text-tx-muted">
              No hay contenido trending aún.
            </li>
          </ul>
        </section>

        <section class="card overflow-hidden">
          <div class="border-b border-line px-4 py-3">
            <h2 class="text-sm font-semibold text-tx">Últimos artículos</h2>
          </div>
          <ul class="divide-y divide-line">
            <li v-for="thread in latestArticles" :key="thread.id">
              <RouterLink
                :to="{ name: 'thread', params: { categorySlug: thread.category_slug, threadSlug: thread.slug } }"
                class="block px-4 py-3 transition-colors hover:bg-veil"
              >
                <span class="line-clamp-2 block text-sm font-medium text-tx">{{ thread.title }}</span>
                <div class="mt-1 flex items-center gap-2 text-xs text-tx-muted">
                  <span class="flex items-center gap-1">
                    <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                    {{ thread.view_count }}
                  </span>
                  <span class="flex items-center gap-1">
                    <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                    {{ thread.reply_count }}
                  </span>
                  <span>{{ thread.category_name }}</span>
                </div>
              </RouterLink>
            </li>
            <li v-if="latestArticles.length === 0" class="px-4 py-8 text-center text-sm text-tx-muted">
              No hay artículos aún.
            </li>
          </ul>
        </section>

        <section class="card p-4">
          <h2 class="text-sm font-semibold text-tx">Estadísticas</h2>
          <dl class="mt-3 grid grid-cols-2 gap-3 text-center">
            <div class="rounded-lg bg-veil px-3 py-2">
              <dt class="text-xs text-tx-muted">Hilos</dt>
              <dd class="text-lg font-semibold text-tx">{{ totalThreads }}</dd>
            </div>
            <div class="rounded-lg bg-veil px-3 py-2">
              <dt class="text-xs text-tx-muted">Mensajes</dt>
              <dd class="text-lg font-semibold text-tx">{{ totalPosts }}</dd>
            </div>
            <div class="rounded-lg bg-veil px-3 py-2">
              <dt class="text-xs text-tx-muted">Foros</dt>
              <dd class="text-lg font-semibold text-tx">{{ categories.length }}</dd>
            </div>
            <div class="rounded-lg bg-veil px-3 py-2">
              <dt class="text-xs text-tx-muted">Mi cuenta</dt>
              <dd class="truncate text-sm font-semibold text-tx">
                {{ currentUser?.username ?? 'Invitado' }}
              </dd>
            </div>
          </dl>
        </section>
      </aside>
    </div>
  </div>
</template>

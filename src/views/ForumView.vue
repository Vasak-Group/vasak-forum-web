<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import ForumIcon from '@/components/ForumIcon.vue'
import { categoryApi, threadApi } from '@/api/endpoints'
import { useAuthStore } from '@/stores/auth'
import { formatRelativeTime } from '@/utils/date'
import type { CategoryWithStats, ThreadWithDetails } from '@/types'

const authStore = useAuthStore()
const categories = ref<CategoryWithStats[]>([])
const latestThreads = ref<ThreadWithDetails[]>([])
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
    const response = await threadApi.list({ page: 1, per_page: 5, sort: 'newest' })
    latestThreads.value = response.data.data
  } catch (err) {
    console.error('Error loading latest threads:', err)
  }
}

onMounted(() => {
  loadCategories()
  loadLatestThreads()
})
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">Comunidad</p>
        <h1 class="mt-1 text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">Foro VasakOS</h1>
        <p class="mt-1 max-w-2xl text-sm text-gray-500 dark:text-gray-400">
          Comparte conocimiento, resuelve dudas y colabora con la comunidad.
        </p>
      </div>
      <RouterLink v-if="authStore.isAuthenticated" to="/create-thread" class="btn-primary gap-2">
        <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
        Nuevo hilo
      </RouterLink>
    </div>

    <div class="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <section class="card overflow-hidden">
        <div class="flex items-center justify-between gap-3 border-b border-gray-200 px-4 py-3 dark:border-gray-700">
          <h2 class="text-sm font-semibold text-gray-900 dark:text-white">Foros</h2>
          <span class="text-xs text-gray-500 dark:text-gray-400">{{ totalThreads }} hilos · {{ totalPosts }} mensajes</span>
        </div>

        <div v-if="loading" class="divide-y divide-gray-200 dark:divide-gray-700/70">
          <div v-for="i in 5" :key="i" class="flex items-center gap-4 px-4 py-4">
            <div class="h-11 w-11 shrink-0 animate-pulse rounded-lg bg-gray-200 dark:bg-gray-700"></div>
            <div class="flex-1 space-y-2">
              <div class="h-4 w-1/3 animate-pulse rounded bg-gray-200 dark:bg-gray-700"></div>
              <div class="h-3 w-2/3 animate-pulse rounded bg-gray-200 dark:bg-gray-700"></div>
            </div>
          </div>
        </div>

        <ul v-else class="divide-y divide-gray-200 dark:divide-gray-700/70">
          <li v-for="category in categories" :key="category.id">
            <RouterLink
              :to="{ name: 'category', params: { categorySlug: category.slug } }"
              class="group grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 px-4 py-4 transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/40 md:grid-cols-[auto_minmax(0,1fr)_6rem_13rem]"
            >
              <span
                class="grid h-11 w-11 shrink-0 place-items-center rounded-lg"
                :style="{ backgroundColor: tint(category.color), color: category.color ?? '#4F46E5' }"
              >
                <ForumIcon :name="category.icon" />
              </span>

              <span class="min-w-0">
                <span class="block truncate text-[15px] font-semibold text-gray-900 transition-colors group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-300">
                  {{ category.name }}
                </span>
                <span v-if="category.description" class="mt-0.5 line-clamp-1 block text-sm text-gray-500 dark:text-gray-400">
                  {{ category.description }}
                </span>
              </span>

              <span class="hidden gap-4 text-xs text-gray-500 dark:text-gray-400 md:flex">
                <span>
                  <span class="block text-sm font-semibold leading-tight text-gray-900 dark:text-white">{{ category.thread_count }}</span>
                  hilos
                </span>
                <span>
                  <span class="block text-sm font-semibold leading-tight text-gray-900 dark:text-white">{{ category.post_count }}</span>
                  mensajes
                </span>
              </span>

              <span class="hidden min-w-0 text-xs text-gray-500 dark:text-gray-400 md:block">
                <span v-if="category.last_thread" class="block truncate font-medium text-gray-900 dark:text-white">
                  {{ category.last_thread.title }}
                </span>
                <span v-if="category.last_thread" class="mt-0.5 block">
                  {{ category.last_thread.author_username }} · {{ formatRelativeTime(category.last_thread.last_activity_at) }}
                </span>
                <span v-else>Sin mensajes</span>
              </span>

              <span class="col-span-2 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 md:hidden">
                <span>{{ category.thread_count }} hilos</span>
                <span aria-hidden="true">·</span>
                <span>{{ category.post_count }} mensajes</span>
                <span v-if="category.last_thread" class="ml-auto truncate">
                  {{ formatRelativeTime(category.last_thread.last_activity_at) }}
                </span>
              </span>
            </RouterLink>
          </li>
        </ul>

        <div v-if="!loading && categories.length === 0" class="px-4 py-12 text-center">
          <h3 class="text-sm font-medium text-gray-900 dark:text-white">No hay categorías</h3>
          <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">No hay categorías disponibles en este momento.</p>
        </div>
      </section>

      <aside class="space-y-6">
        <section class="card overflow-hidden">
          <div class="border-b border-gray-200 px-4 py-3 dark:border-gray-700">
            <h2 class="text-sm font-semibold text-gray-900 dark:text-white">Últimos mensajes</h2>
          </div>
          <ul class="divide-y divide-gray-200 dark:divide-gray-700/70">
            <li v-for="thread in latestThreads" :key="thread.id">
              <RouterLink
                :to="{ name: 'thread', params: { categorySlug: thread.category_slug, threadSlug: thread.slug } }"
                class="block px-4 py-3 transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/40"
              >
                <span class="line-clamp-2 block text-sm font-medium text-gray-900 dark:text-white">{{ thread.title }}</span>
                <span class="mt-1 block text-xs text-gray-500 dark:text-gray-400">
                  {{ thread.author_username }} · {{ formatRelativeTime(thread.last_activity_at) }}
                </span>
              </RouterLink>
            </li>
            <li v-if="!loading && latestThreads.length === 0" class="px-4 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
              Todavía no hay mensajes.
            </li>
          </ul>
        </section>

        <section class="card p-4">
          <h2 class="text-sm font-semibold text-gray-900 dark:text-white">Estadísticas</h2>
          <dl class="mt-3 grid grid-cols-2 gap-3 text-center">
            <div class="rounded-lg bg-gray-50 px-3 py-2 dark:bg-gray-800/60">
              <dt class="text-xs text-gray-500 dark:text-gray-400">Hilos</dt>
              <dd class="text-lg font-semibold text-gray-900 dark:text-white">{{ totalThreads }}</dd>
            </div>
            <div class="rounded-lg bg-gray-50 px-3 py-2 dark:bg-gray-800/60">
              <dt class="text-xs text-gray-500 dark:text-gray-400">Mensajes</dt>
              <dd class="text-lg font-semibold text-gray-900 dark:text-white">{{ totalPosts }}</dd>
            </div>
            <div class="rounded-lg bg-gray-50 px-3 py-2 dark:bg-gray-800/60">
              <dt class="text-xs text-gray-500 dark:text-gray-400">Foros</dt>
              <dd class="text-lg font-semibold text-gray-900 dark:text-white">{{ categories.length }}</dd>
            </div>
            <div class="rounded-lg bg-gray-50 px-3 py-2 dark:bg-gray-800/60">
              <dt class="text-xs text-gray-500 dark:text-gray-400">Mi cuenta</dt>
              <dd class="truncate text-sm font-semibold text-gray-900 dark:text-white">
                {{ authStore.user?.username ?? 'Invitado' }}
              </dd>
            </div>
          </dl>
        </section>
      </aside>
    </div>
  </div>
</template>

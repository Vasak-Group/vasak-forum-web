<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useRoute, useRouter } from 'vue-router'
import { threadApi, categoryApi } from '@/api/endpoints'
import { useAuthStore } from '@/stores/auth'
import { formatDate } from '@/utils/date'
import type { ThreadWithDetails, Category } from '@/types'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const category = ref<Category | null>(null)
const threads = ref<ThreadWithDetails[]>([])
const loading = ref(true)
const pagination = ref({ page: 1, per_page: 20, total: 0, total_pages: 0 })
const sort = ref('newest')

const categorySlug = computed(() => route.params.categorySlug as string)

const loadCategory = async () => { try { const response = await categoryApi.list({ with_stats: true }); category.value = (response.data as any[]).find((c) => c.slug === categorySlug.value) ?? null } catch (err: any) { console.error('Error loading category:', err) } }
const loadThreads = async () => { loading.value = true; try { const response = await threadApi.list({ category_id: category.value?.id, page: pagination.value.page, per_page: pagination.value.per_page, sort: sort.value }); threads.value = response.data.data; pagination.value.total = response.data.total; pagination.value.total_pages = response.data.total_pages } catch (err: any) { console.error('Error loading threads:', err) } finally { loading.value = false } }

onMounted(async () => {
  await loadCategory()
  await loadThreads()
})
const handleSortChange = (newSort: string) => { sort.value = newSort; pagination.value.page = 1; loadThreads() }
const handlePageChange = (page: number) => { pagination.value.page = page; loadThreads() }
const createThread = () => { router.push({ name: 'create-thread', query: { category: category.value?.slug } }) }

const getVisiblePages = computed(() => { const pages = []; const total = pagination.value.total_pages; const current = pagination.value.page; let start = Math.max(1, current - 2); let end = Math.min(total, current + 2); if (end - start < 4) { if (start === 1) end = Math.min(5, total); if (end === total) start = Math.max(1, total - 4) } for (let i = start; i <= end; i++) pages.push(i); return pages })
</script>

<template>
  <div class="space-y-6">
    <div v-if="category" class="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-6 mb-6">
      <div class="flex flex-col sm:flex-row sm:items-center gap-4">
        <div class="w-16 h-16 rounded-lg bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center text-4xl flex-shrink-0">{{ category.icon || '📁' }}</div>
        <div class="flex-1 text-center sm:text-left">
          <h1 class="text-2xl font-bold text-gray-900 dark:text-white">{{ category.name }}</h1>
          <p v-if="category.description" class="text-gray-500 dark:text-gray-400 mt-2">{{ category.description }}</p>
          <div class="flex flex-wrap justify-center sm:justify-start gap-4 mt-2 text-sm text-gray-500 dark:text-gray-400">
            <span>{{ category.thread_count }} hilos</span>
            <span>{{ category.post_count }} mensajes</span>
          </div>
        </div>
      </div>
      <RouterLink v-if="authStore.isAuthenticated" :to="{ name: 'create-thread', query: { category: category?.slug } }" class="mt-4 sm:mt-0 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
        Nuevo hilo
      </RouterLink>
    </div>

    <div class="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
      <div class="p-4 border-b border-gray-200 dark:border-gray-700">
        <div class="flex items-center gap-2">
          <label for="sort" class="text-sm text-gray-500 dark:text-gray-400">Ordenar:</label>
          <select v-model="sort" @change="handleSortChange(sort)" id="sort" class="border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500">
            <option value="newest">Mas recientes</option>
            <option value="oldest">Mas antiguos</option>
            <option value="most_replies">Mas respuestas</option>
            <option value="most_views">Mas vistas</option>
          </select>
        </div>
      </div>

      <div v-if="loading" class="p-4">
        <div v-for="i in 5" :key="i" class="py-4 border-b border-gray-200 dark:border-gray-700 last:border-0">
          <div class="flex gap-4">
            <div class="w-12 h-12 rounded-lg bg-gray-200 dark:bg-gray-700 animate-pulse flex-shrink-0"></div>
            <div class="flex-1 space-y-2">
              <div class="h-5 bg-gray-200 dark:bg-gray-700 rounded w-3/4 animate-pulse"></div>
              <div class="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2 animate-pulse"></div>
            </div>
          </div>
        </div>
      </div>

      <div v-else class="divide-y divide-gray-200 dark:divide-gray-700">
        <RouterLink v-for="thread in threads" :key="thread.id" :to="{ name: 'thread', params: { categorySlug: thread.category_slug, threadSlug: thread.slug } }" class="block p-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
          <div class="flex-1 min-w-0">
            <div class="flex flex-wrap items-center gap-2 mb-2">
              <h3 class="text-lg font-semibold text-gray-900 dark:text-white truncate">{{ thread.title }}</h3>
              <span v-if="thread.is_pinned" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200"><svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 11-8.486-8.486l6.414-6.586a4 4 0 015.656 5.656l6.415-6.585a6 6 0 018.486 8.486l-6.414 6.585a4 4 0 00-5.656 5.656l6.828 6.828z"/></svg>Fijado</span>
              <span v-if="thread.is_locked" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200"><svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2h2.5"/></svg>Cerrado</span>
            </div>
            <p class="text-gray-500 dark:text-gray-400 text-sm line-clamp-2">{{ thread.content }}</p>
          </div>
          <div class="flex flex-wrap items-center gap-4 mt-2 text-sm text-gray-500 dark:text-gray-400">
            <div class="flex items-center gap-1"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/></svg><span>{{ thread.reply_count }} respuestas</span></div>
            <div class="flex items-center gap-1"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.068 7-9.542 7-4.477 0-8.268-2.943-9.542 7z"/></svg><span>{{ thread.view_count }} vistas</span></div>
          </div>
          <div class="flex items-center justify-between mt-2 pt-2 border-t border-gray-200 dark:border-gray-700 text-xs text-gray-500 dark:text-gray-400">
            <div class="flex items-center gap-2">
              <img v-if="thread.author_avatar_url" :src="thread.author_avatar_url" :alt="thread.author_username" class="w-5 h-5 rounded-full" />
              <div v-else class="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center"><span class="text-indigo-600 dark:text-indigo-400 font-medium text-xs">{{ thread.author_username.charAt(0).toUpperCase() }}</span></div>
              <span class="font-medium text-gray-900 dark:text-white">{{ thread.author_username }}</span>
              <span v-if="thread.author_display_name" class="text-gray-500 dark:text-gray-400">({{ thread.author_display_name }})</span>
            </div>
            <div class="flex items-center gap-4">
              <span class="whitespace-nowrap">{{ formatDate(thread.last_activity_at) }}</span>
              <span v-if="thread.is_pinned" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200"><svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 015.656 5.656l6.415-6.585a6 6 0 018.486 8.486l-6.414 6.585a4 4 0 00-5.656 5.656l6.828 6.828z"/></svg>Fijado</span>
            </div>
          </div>
        </RouterLink>

        <div v-if="!loading && threads.length === 0" class="text-center py-12">
          <svg class="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
          <h3 class="mt-2 text-sm font-medium text-gray-900 dark:text-white">No hay hilos</h3>
          <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">No hay hilos en esta categoria aun.</p>
          <RouterLink v-if="authStore.isAuthenticated" :to="{ name: 'create-thread', query: { category: category?.slug } }" class="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>Crear primer hilo</RouterLink>
        </div>
      </div>

      <div v-if="pagination.total_pages > 1" class="p-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-center gap-2">
        <button @click="handlePageChange(pagination.page - 1)" :disabled="pagination.page === 1" class="px-3 py-2 text-sm font-medium rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">Anterior</button>
        <div class="flex gap-1">
          <button v-for="page in getVisiblePages" :key="page" @click="handlePageChange(page)" :class="['px-3 py-2 text-sm font-medium rounded-lg border transition-colors', page === pagination.page ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700']">{{ page }}</button>
        </div>
        <button @click="handlePageChange(pagination.page + 1)" :disabled="pagination.page === pagination.total_pages" class="px-3 py-2 text-sm font-medium rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">Siguiente</button>
      </div>
    </div>
  </div>
</template>
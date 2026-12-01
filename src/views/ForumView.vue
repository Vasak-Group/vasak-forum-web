<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { categoryApi } from '@/api/endpoints'
import { useAuthStore } from '@/stores/auth'
import type { CategoryWithStats } from '@/types'

const authStore = useAuthStore()
const categories = ref<CategoryWithStats[]>([])
const loading = ref(true)
const error = ref<string | null>(null)

const loadCategories = async () => {
  loading.value = true
  try {
    const response = await categoryApi.list({ with_stats: true })
    categories.value = response.data as any
  } catch (err: any) {
    console.error('Error loading categories:', err)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadCategories()
})
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
      <div>
        <h1 class="text-3xl font-bold text-gray-900 dark:text-white">Foro VasakOS</h1>
        <p class="text-gray-600 dark:text-gray-400 mt-1">
          Comparte conocimiento, resuelve dudas y colabora con la comunidad
        </p>
      </div>
      <RouterLink
        v-if="authStore.isAuthenticated"
        to="/create-thread"
        class="bg-indigo-600 text-white hover:bg-indigo-700 px-4 py-2 rounded-md text-sm font-medium transition-colors self-start"
      >
        <svg class="inline h-4 w-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
        Nuevo hilo
      </RouterLink>
    </div>

    <div v-if="loading" class="space-y-4">
      <div v-for="i in 5" :key="i" class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 animate-pulse">
        <div class="h-6 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2"></div>
        <div class="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
      </div>
    </div>

    <div v-else class="space-y-4">
      <div v-for="category in categories" :key="category.id" class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors">
        <RouterLink :to="{ name: 'category', params: { categorySlug: category.slug } }" class="block p-6 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div class="flex items-center space-x-4 min-w-0 flex-1">
              <div class="flex-shrink-0 h-12 w-12 rounded-lg bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center">
                <svg class="h-6 w-6 text-indigo-600 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <div class="min-w-0 flex-1">
                <h3 class="text-lg font-semibold text-gray-900 dark:text-white truncate">{{ category.name }}</h3>
                <p v-if="category.description" class="text-sm text-gray-500 dark:text-gray-400 mt-1 truncate">{{ category.description }}</p>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-4 text-sm text-gray-500 dark:text-gray-400 shrink-0">
              <div class="flex items-center space-x-1">
                <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                <span>{{ category.thread_count.toLocaleString() }} hilos</span>
              </div>
              <div class="flex items-center space-x-1">
                <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                <span>{{ category.post_count.toLocaleString() }} mensajes</span>
              </div>
            </div>
          </div>

          <div v-if="category.last_thread" class="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <div class="flex items-center justify-between text-sm">
              <div class="flex items-center space-x-2 text-gray-500 dark:text-gray-400">
                <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <span class="text-xs">{{ category.last_thread.last_activity_at }}</span>
              </div>
              <RouterLink :to="{ name: 'thread', params: { categorySlug: category.slug, threadSlug: category.last_thread.slug } }" class="text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 font-medium truncate max-w-xs">{{ category.last_thread.title }}</RouterLink>
            </div>
            <div class="flex items-center space-x-2 mt-1 text-xs text-gray-500 dark:text-gray-400">
              <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
              <span>{{ category.last_thread.reply_count }} respuestas</span>
              <span class="flex items-center space-x-1"><svg class="h-3 w-3" fill="currentColor" viewBox="0 0 24 24"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg><span>{{ category.last_thread.author_username }}</span></span>
            </div>
          </div>
        </RouterLink>
      </div>

      <div v-if="!loading && categories.length === 0" class="text-center py-12">
        <svg class="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
        <h3 class="mt-2 text-sm font-medium text-gray-900 dark:text-white">No hay categorias</h3>
        <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">No hay categorias disponibles en este momento.</p>
      </div>
    </div>
  </div>
</template>
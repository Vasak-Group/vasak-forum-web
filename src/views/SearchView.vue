<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { searchApi } from '@/api/endpoints'
import type { SearchResult } from '@/types'

const query = ref('')
const loading = ref(false)
const error = ref<string | null>(null)
const result = ref<SearchResult | null>(null)

const search = async () => {
  const q = query.value.trim()
  if (!q) return
  loading.value = true
  error.value = null
  try {
    result.value = (await searchApi.search({ q })) as unknown as SearchResult
  } catch {
    error.value = 'No se pudo realizar la búsqueda.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <h1 class="text-3xl font-bold text-gray-900 dark:text-white">Buscar</h1>

    <form class="flex gap-3" @submit.prevent="search">
      <input
        v-model="query"
        type="search"
        placeholder="Buscar hilos, personas y categorías..."
        class="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
      />
      <button
        type="submit"
        :disabled="loading"
        class="px-6 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50"
      >
        {{ loading ? 'Buscando...' : 'Buscar' }}
      </button>
    </form>

    <p v-if="error" class="text-red-600 dark:text-red-400">{{ error }}</p>

    <template v-if="result">
      <section v-if="result.threads.data.length" class="space-y-3">
        <h2 class="text-lg font-semibold text-gray-900 dark:text-white">Hilos</h2>
        <RouterLink
          v-for="thread in result.threads.data"
          :key="thread.id"
          :to="{ name: 'thread', params: { categorySlug: thread.category_slug, threadSlug: thread.slug } }"
          class="block bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:border-indigo-300 dark:hover:border-indigo-700"
        >
          <p class="font-medium text-gray-900 dark:text-white">{{ thread.title }}</p>
          <p class="text-sm text-gray-500 dark:text-gray-400">
            {{ thread.category_name }} · {{ thread.author_username }} · {{ thread.reply_count }} respuestas
          </p>
        </RouterLink>
      </section>

      <section v-if="result.categories.length" class="space-y-3">
        <h2 class="text-lg font-semibold text-gray-900 dark:text-white">Categorías</h2>
        <RouterLink
          v-for="category in result.categories"
          :key="category.id"
          :to="{ name: 'category', params: { categorySlug: category.slug } }"
          class="block bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:border-indigo-300 dark:hover:border-indigo-700"
        >
          <p class="font-medium text-gray-900 dark:text-white">{{ category.name }}</p>
          <p v-if="category.description" class="text-sm text-gray-500 dark:text-gray-400">
            {{ category.description }}
          </p>
        </RouterLink>
      </section>

      <section v-if="result.users.length" class="space-y-3">
        <h2 class="text-lg font-semibold text-gray-900 dark:text-white">Personas</h2>
        <div
          v-for="user in result.users"
          :key="user.id"
          class="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 text-gray-900 dark:text-white"
        >
          {{ user.display_name || user.username }}
        </div>
      </section>

      <p
        v-if="!result.threads.data.length && !result.categories.length && !result.users.length"
        class="text-gray-500 dark:text-gray-400"
      >
        Sin resultados para «{{ query }}».
      </p>
    </template>
  </div>
</template>

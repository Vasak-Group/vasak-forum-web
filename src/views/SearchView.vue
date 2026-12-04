<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { searchApi } from '@/api/endpoints'
import type { SearchResult } from '@/types'

const route = useRoute()
const router = useRouter()

const query = ref((route.query.q as string) || '')
const loading = ref(false)
const error = ref<string | null>(null)
const result = ref<SearchResult | null>(null)

const search = async (q = query.value) => {
  const term = q.trim()
  if (!term) {
    result.value = null
    return
  }
  loading.value = true
  error.value = null
  try {
    result.value = (await searchApi.search({ q: term })).data
  } catch {
    error.value = 'No se pudo realizar la búsqueda.'
  } finally {
    loading.value = false
  }
}

const submit = () => {
  router.replace({ name: 'search', query: query.value.trim() ? { q: query.value.trim() } : {} })
}

watch(
  () => route.query.q,
  (q) => {
    const term = (q as string) || ''
    query.value = term
    search(term)
  },
)

onMounted(() => search())
</script>

<template>
  <div class="space-y-6">
    <header>
      <h1 class="text-2xl font-bold tracking-tight text-tx">Buscar</h1>
      <p class="mt-1 text-sm text-tx-muted">Hilos, categorías y personas del foro.</p>
    </header>

    <form class="flex flex-col gap-3 sm:flex-row" role="search" @submit.prevent="submit">
      <input
        v-model="query"
        type="search"
        placeholder="Buscar hilos, personas y categorías..."
        aria-label="Buscar en el foro"
        class="input touch-target"
      />
      <button type="submit" :disabled="loading" class="btn-primary shrink-0 justify-center touch-target">
        {{ loading ? 'Buscando...' : 'Buscar' }}
      </button>
    </form>

    <p v-if="error" class="text-sm text-danger">{{ error }}</p>

    <template v-if="result">
      <section v-if="result.threads.data.length" class="card overflow-hidden">
        <h2 class="border-b border-line px-5 py-3 text-sm font-semibold text-tx">Hilos</h2>
        <ul class="divide-y divide-line">
          <li v-for="thread in result.threads.data" :key="thread.id">
            <RouterLink
              :to="{ name: 'thread', params: { categorySlug: thread.category_slug, threadSlug: thread.slug } }"
              class="block px-5 py-4 transition-colors hover:bg-veil touch-target"
            >
              <p class="text-sm font-medium text-tx">{{ thread.title }}</p>
              <p class="mt-0.5 text-xs text-tx-muted">
                {{ thread.category_name }} · {{ thread.author_username }} · {{ thread.reply_count }} respuestas
              </p>
            </RouterLink>
          </li>
        </ul>
      </section>

      <section v-if="result.categories.length" class="card overflow-hidden">
        <h2 class="border-b border-line px-5 py-3 text-sm font-semibold text-tx">Categorías</h2>
        <ul class="divide-y divide-line">
          <li v-for="category in result.categories" :key="category.id">
            <RouterLink
              :to="{ name: 'category', params: { categorySlug: category.slug } }"
              class="block px-5 py-4 transition-colors hover:bg-veil touch-target"
            >
              <p class="text-sm font-medium text-tx">{{ category.name }}</p>
              <p v-if="category.description" class="mt-0.5 text-xs text-tx-muted">{{ category.description }}</p>
            </RouterLink>
          </li>
        </ul>
      </section>

      <section v-if="result.users.length" class="card overflow-hidden">
        <h2 class="border-b border-line px-5 py-3 text-sm font-semibold text-tx">Personas</h2>
        <ul class="divide-y divide-line">
          <li v-for="user in result.users" :key="user.id" class="px-5 py-4 text-sm text-tx touch-target">
            {{ user.display_name || user.username }}
          </li>
        </ul>
      </section>

      <p
        v-if="!loading && !result.threads.data.length && !result.categories.length && !result.users.length"
        class="text-sm text-tx-muted"
      >
        Sin resultados para «{{ query }}».
      </p>
    </template>
  </div>
</template>

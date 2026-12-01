<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { postApi, threadApi } from '@/api/endpoints'
import { useAuthStore } from '@/stores/auth'
import { formatDate } from '@/utils/date'
import { renderMarkdown } from '@/utils/markdown'
import type { PostWithAuthor, ThreadWithDetails } from '@/types'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const thread = ref<ThreadWithDetails | null>(null)
const posts = ref<PostWithAuthor[]>([])
const loading = ref(true)
const pagination = ref({ page: 1, per_page: 20, total: 0, total_pages: 0 })
const newPostContent = ref('')
const posting = ref(false)

const categorySlug = computed(() => route.params.categorySlug as string)
const threadSlug = computed(() => route.params.threadSlug as string)

const loadThread = async () => {
  try {
    const response = await threadApi.getBySlug(categorySlug.value, threadSlug.value)
    thread.value = response.data
  } catch (err) {
    console.error('Error loading thread:', err)
    router.push({ name: 'forum' })
  }
}

const loadPosts = async () => {
  if (!thread.value) return
  loading.value = true
  try {
    const response = await postApi.list(thread.value.id, {
      page: pagination.value.page,
      per_page: pagination.value.per_page,
    })
    posts.value = response.data.data
    pagination.value.total = response.data.total
    pagination.value.total_pages = response.data.total_pages
  } catch (err) {
    console.error('Error loading posts:', err)
  } finally {
    loading.value = false
  }
}

const handleSubmitPost = async () => {
  if (!newPostContent.value.trim() || !thread.value) return
  posting.value = true
  try {
    await postApi.create(thread.value.id, { content: newPostContent.value })
    newPostContent.value = ''
    await loadPosts()
  } catch (err) {
    console.error('Error creating post:', err)
  } finally {
    posting.value = false
  }
}

const handleMarkSolution = async (postId: string) => {
  try {
    await postApi.markSolution(postId)
    await loadPosts()
  } catch (err) {
    console.error('Error marking solution:', err)
  }
}
const handleUnmarkSolution = async (postId: string) => {
  try {
    await postApi.unmarkSolution(postId)
    await loadPosts()
  } catch (err) {
    console.error('Error unmarking solution:', err)
  }
}
const handleDeletePost = async (postId: string) => {
  if (!confirm('Estas seguro de que quieres eliminar esta respuesta?')) return
  try {
    await postApi.delete(postId)
    await loadPosts()
  } catch (err) {
    console.error('Error deleting post:', err)
  }
}
const handleDeleteThread = async () => {
  if (!confirm('Estas seguro de que quieres eliminar este hilo?')) return
  if (!thread.value) return
  try {
    await threadApi.delete(thread.value.id)
    router.push({ name: 'category', params: { categorySlug: thread.value.category_slug } })
  } catch (err) {
    console.error('Error deleting thread:', err)
  }
}
const handleLockThread = async () => {
  if (!thread.value) return
  try {
    await threadApi.update(thread.value.id, { is_locked: !thread.value.is_locked })
    thread.value = { ...thread.value, is_locked: !thread.value.is_locked }
  } catch (err) {
    console.error('Error locking thread:', err)
  }
}
const handlePinThread = async () => {
  if (!thread.value) return
  try {
    await threadApi.update(thread.value.id, { is_pinned: !thread.value.is_pinned })
    thread.value = { ...thread.value, is_pinned: !thread.value.is_pinned }
  } catch (err) {
    console.error('Error pinning thread:', err)
  }
}

const canPost = computed(() => authStore.isAuthenticated && thread.value && !thread.value.is_locked)

const loadPage = (page: number) => {
  pagination.value.page = page
  loadPosts()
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

onMounted(async () => {
  await loadThread()
  await loadPosts()
})
</script>

<template>
  <div class="space-y-6">
    <nav v-if="thread" class="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400" aria-label="Ruta de navegación">
      <RouterLink to="/forum" class="transition-colors hover:text-indigo-600 dark:hover:text-indigo-400">Foro</RouterLink>
      <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
      </svg>
      <RouterLink
        :to="{ name: 'category', params: { categorySlug: thread.category_slug } }"
        class="transition-colors hover:text-indigo-600 dark:hover:text-indigo-400"
      >
        {{ thread.category_name }}
      </RouterLink>
      <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
      </svg>
      <span class="truncate text-gray-900 dark:text-gray-200">{{ thread.title }}</span>
    </nav>

    <div v-if="thread" class="space-y-6">
      <section class="card overflow-hidden">
        <div class="border-b border-gray-200 px-5 py-4 dark:border-gray-700">
          <div class="flex flex-wrap items-center gap-2">
            <span v-if="thread.is_pinned" class="badge badge-warning">Fijado</span>
            <span v-if="thread.is_locked" class="badge badge-danger">Cerrado</span>
          </div>
          <h1 class="mt-2 text-xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-2xl">{{ thread.title }}</h1>

          <div class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-gray-500 dark:text-gray-400">
            <span class="flex items-center gap-2 text-gray-700 dark:text-gray-300">
              <img v-if="thread.author_avatar_url" :src="thread.author_avatar_url" :alt="thread.author_username" class="h-6 w-6 rounded-full object-cover" />
              <span v-else class="grid h-6 w-6 place-items-center rounded-full bg-indigo-100 text-[10px] font-medium text-indigo-600 dark:bg-indigo-900/60 dark:text-indigo-300">
                {{ thread.author_username.charAt(0).toUpperCase() }}
              </span>
              <span class="font-medium">{{ thread.author_username }}</span>
              <span v-if="thread.author_display_name" class="text-gray-400">({{ thread.author_display_name }})</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>{{ formatDate(thread.created_at) }}</span>
            <span aria-hidden="true">·</span>
            <span>{{ thread.view_count }} vistas</span>
            <span aria-hidden="true">·</span>
            <span>{{ thread.reply_count }} respuestas</span>
          </div>
        </div>

        <div class="markdown-content px-5 py-5" v-html="renderMarkdown(thread.content)"></div>

        <div v-if="authStore.isAuthenticated" class="flex flex-wrap gap-2 border-t border-gray-200 px-5 py-3 dark:border-gray-700">
          <button
            v-if="authStore.user?.id === thread.author_id || authStore.isModerator"
            class="btn-secondary"
            @click="handleLockThread"
          >
            {{ thread.is_locked ? 'Desbloquear' : 'Bloquear' }}
          </button>
          <button v-if="authStore.isModerator" class="btn-secondary" @click="handlePinThread">
            {{ thread.is_pinned ? 'Desfijar' : 'Fijar' }}
          </button>
          <button
            v-if="authStore.isModerator || authStore.user?.id === thread.author_id"
            class="btn-danger ml-auto"
            @click="handleDeleteThread"
          >
            Eliminar hilo
          </button>
        </div>
      </section>

      <section class="card overflow-hidden">
        <div class="flex items-center justify-between gap-3 border-b border-gray-200 px-5 py-3 dark:border-gray-700">
          <h2 class="text-sm font-semibold text-gray-900 dark:text-white">Respuestas ({{ pagination.total }})</h2>
        </div>

        <div v-if="loading" class="divide-y divide-gray-200 dark:divide-gray-700/70">
          <div v-for="i in 3" :key="i" class="flex gap-4 px-5 py-4">
            <div class="h-10 w-10 shrink-0 animate-pulse rounded-full bg-gray-200 dark:bg-gray-700"></div>
            <div class="flex-1 space-y-2">
              <div class="h-3 w-40 animate-pulse rounded bg-gray-200 dark:bg-gray-700"></div>
              <div class="h-3 w-2/3 animate-pulse rounded bg-gray-200 dark:bg-gray-700"></div>
            </div>
          </div>
        </div>

        <ol v-else class="divide-y divide-gray-200 dark:divide-gray-700/70">
          <li
            v-for="post in posts"
            :id="'post-' + post.id"
            :key="post.id"
            class="flex gap-4 px-5 py-4 transition-colors"
          >
            <div class="shrink-0">
              <img v-if="post.author_avatar_url" :src="post.author_avatar_url" :alt="post.author_username" class="h-10 w-10 rounded-full object-cover" />
              <span v-else class="grid h-10 w-10 place-items-center rounded-full bg-indigo-100 text-sm font-medium text-indigo-600 dark:bg-indigo-900/60 dark:text-indigo-300">
                {{ post.author_username.charAt(0).toUpperCase() }}
              </span>
            </div>

            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                <span class="text-sm font-semibold text-gray-900 dark:text-white">{{ post.author_username }}</span>
                <span v-if="post.author_display_name">({{ post.author_display_name }})</span>
                <RouterLink
                  :to="{ name: 'thread', params: { categorySlug: thread.category_slug, threadSlug: thread.slug }, hash: 'post-' + post.id }"
                  class="transition-colors hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  {{ formatDate(post.created_at) }}
                </RouterLink>
                <span v-if="post.is_solution" class="badge badge-success">Solución</span>
                <span v-if="post.author_role === 'moderator'" class="badge badge-primary">Moderador</span>
                <span v-else-if="post.author_role === 'admin'" class="badge badge-danger">Admin</span>
              </div>

              <div class="markdown-content mt-2" v-html="renderMarkdown(post.content)"></div>

              <div
                v-if="authStore.isAuthenticated && (authStore.user?.id === thread.author_id || authStore.user?.id === post.author_id || authStore.isModerator)"
                class="mt-2 flex flex-wrap gap-3 text-xs text-gray-500 dark:text-gray-400"
              >
                <button
                  v-if="!post.is_solution && (authStore.user?.id === thread.author_id || authStore.isModerator)"
                  class="transition-colors hover:text-indigo-600 dark:hover:text-indigo-400"
                  @click="handleMarkSolution(post.id)"
                >
                  Marcar solución
                </button>
                <button
                  v-if="post.is_solution && (authStore.user?.id === thread.author_id || authStore.isModerator)"
                  class="transition-colors hover:text-indigo-600 dark:hover:text-indigo-400"
                  @click="handleUnmarkSolution(post.id)"
                >
                  Desmarcar solución
                </button>
                <button
                  v-if="authStore.user?.id === post.author_id || authStore.isModerator"
                  class="text-red-600 transition-colors hover:text-red-700 dark:text-red-400"
                  @click="handleDeletePost(post.id)"
                >
                  Eliminar
                </button>
              </div>
            </div>
          </li>
        </ol>

        <div v-if="!loading && posts.length === 0" class="px-5 py-12 text-center">
          <h3 class="text-sm font-medium text-gray-900 dark:text-white">No hay respuestas</h3>
          <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">Sé el primero en responder a este hilo.</p>
        </div>

        <div v-if="pagination.total_pages > 1" class="flex items-center justify-center gap-2 border-t border-gray-200 px-5 py-3 dark:border-gray-700">
          <button class="btn-secondary" :disabled="pagination.page === 1" @click="loadPage(pagination.page - 1)">Anterior</button>
          <div class="flex gap-1">
            <button
              v-for="page in getVisiblePages"
              :key="page"
              class="h-9 min-w-9 rounded-lg border px-3 text-sm font-medium transition-colors"
              :class="page === pagination.page
                ? 'border-indigo-600 bg-indigo-600 text-white'
                : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700'"
              @click="loadPage(page)"
            >
              {{ page }}
            </button>
          </div>
          <button class="btn-secondary" :disabled="pagination.page >= pagination.total_pages" @click="loadPage(pagination.page + 1)">Siguiente</button>
        </div>
      </section>

      <section v-if="canPost" class="card p-5">
        <h3 class="text-sm font-semibold text-gray-900 dark:text-white">Escribir una respuesta</h3>
        <form class="mt-3 space-y-3" @submit.prevent="handleSubmitPost">
          <textarea
            v-model="newPostContent"
            rows="4"
            class="input resize-y font-mono text-sm"
            placeholder="Escribe tu respuesta aquí... Se acepta Markdown."
            aria-label="Tu respuesta"
            required
          ></textarea>
          <button type="submit" :disabled="posting || !newPostContent.trim()" class="btn-primary">
            {{ posting ? 'Publicando...' : 'Publicar respuesta' }}
          </button>
        </form>
      </section>

      <p v-else-if="!authStore.isAuthenticated" class="card px-5 py-4 text-center text-sm text-gray-500 dark:text-gray-400">
        <RouterLink to="/login" class="font-medium text-indigo-600 hover:underline dark:text-indigo-400">Inicia sesión</RouterLink>
        o
        <RouterLink to="/register" class="font-medium text-indigo-600 hover:underline dark:text-indigo-400">regístrate</RouterLink>
        para participar en la discusión.
      </p>

      <p v-else-if="thread.is_locked" class="card px-5 py-4 text-center text-sm text-gray-500 dark:text-gray-400">
        Este hilo está cerrado. No se pueden publicar nuevas respuestas.
      </p>
    </div>
  </div>
</template>

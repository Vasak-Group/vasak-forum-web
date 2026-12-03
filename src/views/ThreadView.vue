<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { postApi, reportApi, threadApi } from '@/api/endpoints'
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

const reportTarget = ref<{ type: 'thread' | 'post'; id: string } | null>(null)
const reportReason = ref('')
const reporting = ref(false)
const reportFeedback = ref<{ type: 'thread' | 'post'; id: string; text: string; error: boolean } | null>(null)

const openReport = (type: 'thread' | 'post', id: string) => {
  reportTarget.value = { type, id }
  reportReason.value = ''
  reportFeedback.value = null
}

const cancelReport = () => {
  reportTarget.value = null
  reportReason.value = ''
}

const submitReport = async () => {
  const target = reportTarget.value
  if (!target || !reportReason.value.trim()) return
  reporting.value = true
  try {
    await reportApi.create({
      target_type: target.type,
      target_id: target.id,
      reason: reportReason.value.trim(),
    })
    reportFeedback.value = {
      type: target.type,
      id: target.id,
      text: 'Reporte enviado. Gracias por avisar.',
      error: false,
    }
    reportTarget.value = null
    reportReason.value = ''
  } catch (err) {
    const e = err as { response?: { data?: { error?: string } } }
    reportFeedback.value = {
      type: target.type,
      id: target.id,
      text: e.response?.data?.error || 'No se pudo enviar el reporte.',
      error: true,
    }
  } finally {
    reporting.value = false
  }
}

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
    <nav v-if="thread" class="flex items-center gap-1.5 text-xs text-tx-muted" aria-label="Ruta de navegación">
      <RouterLink to="/forum" class="transition-colors hover:text-primary">Foro</RouterLink>
      <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
      </svg>
      <RouterLink
        :to="{ name: 'category', params: { categorySlug: thread.category_slug } }"
        class="transition-colors hover:text-primary"
      >
        {{ thread.category_name }}
      </RouterLink>
      <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
      </svg>
      <span class="truncate text-tx">{{ thread.title }}</span>
    </nav>

    <div v-if="thread" class="space-y-6">
      <section class="card overflow-hidden">
        <div class="border-b border-line px-5 py-4">
          <div class="flex flex-wrap items-center gap-2">
            <span v-if="thread.is_pinned" class="badge badge-warning">Fijado</span>
            <span v-if="thread.is_locked" class="badge badge-danger">Cerrado</span>
          </div>
          <h1 class="mt-2 text-xl font-bold tracking-tight text-tx sm:text-2xl">{{ thread.title }}</h1>

          <div class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-tx-muted">
            <span class="flex items-center gap-2 text-tx">
              <img v-if="thread.author_avatar_url" :src="thread.author_avatar_url" :alt="thread.author_username" class="h-6 w-6 rounded-full object-cover" />
              <span v-else class="grid h-6 w-6 place-items-center rounded-full bg-primary-soft text-[10px] font-medium text-primary">
                {{ thread.author_username.charAt(0).toUpperCase() }}
              </span>
              <span class="font-medium">{{ thread.author_username }}</span>
              <span v-if="thread.author_display_name" class="text-tx-muted">({{ thread.author_display_name }})</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>{{ formatDate(thread.created_at) }}</span>
            <span aria-hidden="true">·</span>
            <span>{{ thread.view_count }} vistas</span>
            <span aria-hidden="true">·</span>
            <span>{{ thread.reply_count }} respuestas</span>
          </div>
          <!-- Gamification OP postbit -->
          <div v-if="thread.total_xp !== undefined" class="mt-2 flex flex-wrap items-center gap-2 text-xs text-tx-muted">
            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary-soft text-primary">
              <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"/></svg>
              Nv. {{ thread.current_level }}
            </span>
            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-yellow-soft text-yellow-700 dark:text-yellow-300">
              <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              {{ thread.total_xp.toLocaleString() }} XP
            </span>
            <span v-if="thread.streak_days > 0" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-soft text-red-700 dark:text-red-300">
              <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z"/></svg>
              Racha {{ thread.streak_days }}d
            </span>
            <span v-if="thread.gamification_rank" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full" :style="{ backgroundColor: thread.gamification_rank.color + '20', color: thread.gamification_rank.color }">
              <span v-if="thread.gamification_rank.icon" class="text-[10px]">{{ thread.gamification_rank.icon }}</span>
              {{ thread.gamification_rank.name }}
            </span>
          </div>
        </div>

        <div class="markdown-content px-5 py-5" v-html="renderMarkdown(thread.content)"></div>

        <div v-if="authStore.isAuthenticated" class="flex flex-wrap gap-2 border-t border-line px-5 py-3">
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
            v-if="authStore.user?.id !== thread.author_id"
            class="btn-secondary"
            @click="openReport('thread', thread.id)"
          >
            Reportar
          </button>
          <button
            v-if="authStore.isModerator || authStore.user?.id === thread.author_id"
            class="btn-danger ml-auto"
            @click="handleDeleteThread"
          >
            Eliminar hilo
          </button>
        </div>

        <form
          v-if="reportTarget?.type === 'thread' && reportTarget.id === thread.id"
          class="space-y-2 border-t border-line px-5 py-3"
          @submit.prevent="submitReport"
        >
          <textarea
            v-model="reportReason"
            rows="2"
            class="input resize-y"
            placeholder="Motivo del reporte"
            aria-label="Motivo del reporte"
            maxlength="500"
            required
          ></textarea>
          <div class="flex gap-2">
            <button type="submit" class="btn-primary" :disabled="reporting || !reportReason.trim()">
              {{ reporting ? 'Enviando...' : 'Enviar reporte' }}
            </button>
            <button type="button" class="btn-secondary" @click="cancelReport">Cancelar</button>
          </div>
        </form>
        <p
          v-else-if="reportFeedback?.type === 'thread' && reportFeedback.id === thread.id"
          class="border-t border-line px-5 py-2 text-xs"
          :class="reportFeedback.error ? 'text-danger' : 'text-success'"
          role="status"
        >
          {{ reportFeedback.text }}
        </p>
      </section>

      <section class="card overflow-hidden">
        <div class="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
          <h2 class="text-sm font-semibold text-tx">Respuestas ({{ pagination.total }})</h2>
        </div>

        <div v-if="loading" class="divide-y divide-line">
          <div v-for="i in 3" :key="i" class="flex gap-4 px-5 py-4">
            <div class="h-10 w-10 shrink-0 animate-pulse rounded-full bg-veil-strong"></div>
            <div class="flex-1 space-y-2">
              <div class="h-3 w-40 animate-pulse rounded bg-veil-strong"></div>
              <div class="h-3 w-2/3 animate-pulse rounded bg-veil-strong"></div>
            </div>
          </div>
        </div>

        <ol v-else class="divide-y divide-line">
          <li
            v-for="post in posts"
            :id="'post-' + post.id"
            :key="post.id"
            class="flex gap-4 px-5 py-4 transition-colors"
          >
            <div class="shrink-0">
              <img v-if="post.author_avatar_url" :src="post.author_avatar_url" :alt="post.author_username" class="h-10 w-10 rounded-full object-cover" />
              <span v-else class="grid h-10 w-10 place-items-center rounded-full bg-primary-soft text-sm font-medium text-primary">
                {{ post.author_username.charAt(0).toUpperCase() }}
              </span>
            </div>

            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2 text-xs text-tx-muted">
                <span class="text-sm font-semibold text-tx">{{ post.author_username }}</span>
                <span v-if="post.author_display_name">({{ post.author_display_name }})</span>
                <RouterLink
                  :to="{ name: 'thread', params: { categorySlug: thread.category_slug, threadSlug: thread.slug }, hash: 'post-' + post.id }"
                  class="transition-colors hover:text-primary"
                >
                  {{ formatDate(post.created_at) }}
                </RouterLink>
                <span v-if="post.is_solution" class="badge badge-success">Solución</span>
                <span v-if="post.author_role === 'moderator'" class="badge badge-primary">Moderador</span>
                <span v-else-if="post.author_role === 'admin'" class="badge badge-danger">Admin</span>
              </div>
              <!-- Gamification postbit -->
              <div v-if="post.total_xp !== undefined" class="mt-1 flex flex-wrap items-center gap-2 text-xs text-tx-muted">
                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary-soft text-primary">
                  <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"/></svg>
                  Nv. {{ post.current_level }}
                </span>
                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-yellow-soft text-yellow-700 dark:text-yellow-300">
                  <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                  {{ post.total_xp.toLocaleString() }} XP
                </span>
                <span v-if="post.streak_days > 0" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-soft text-red-700 dark:text-red-300">
                  <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z"/></svg>
                  Racha {{ post.streak_days }}d
                </span>
                <span v-if="post.gamification_rank" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full" :style="{ backgroundColor: post.gamification_rank.color + '20', color: post.gamification_rank.color }">
                  <span v-if="post.gamification_rank.icon" class="text-[10px]">{{ post.gamification_rank.icon }}</span>
                  {{ post.gamification_rank.name }}
                </span>
              </div>

              <div class="markdown-content mt-2" v-html="renderMarkdown(post.content)"></div>

              <div
                v-if="authStore.isAuthenticated && (authStore.user?.id === thread.author_id || authStore.user?.id === post.author_id || authStore.isModerator)"
                class="mt-2 flex flex-wrap gap-3 text-xs text-tx-muted"
              >
                <button
                  v-if="!post.is_solution && (authStore.user?.id === thread.author_id || authStore.isModerator)"
                  class="transition-colors hover:text-primary"
                  @click="handleMarkSolution(post.id)"
                >
                  Marcar solución
                </button>
                <button
                  v-if="post.is_solution && (authStore.user?.id === thread.author_id || authStore.isModerator)"
                  class="transition-colors hover:text-primary"
                  @click="handleUnmarkSolution(post.id)"
                >
                  Desmarcar solución
                </button>
                <button
                  v-if="authStore.user?.id === post.author_id || authStore.isModerator"
                  class="text-danger transition-colors hover:text-danger"
                  @click="handleDeletePost(post.id)"
                >
                  Eliminar
                </button>
              </div>

              <div v-if="authStore.isAuthenticated && authStore.user?.id !== post.author_id" class="mt-2">
                <button class="text-xs text-tx-muted transition-colors hover:text-primary" @click="openReport('post', post.id)">
                  Reportar
                </button>
              </div>

              <form
                v-if="reportTarget?.type === 'post' && reportTarget.id === post.id"
                class="mt-2 space-y-2"
                @submit.prevent="submitReport"
              >
                <textarea
                  v-model="reportReason"
                  rows="2"
                  class="input resize-y"
                  placeholder="Motivo del reporte"
                  aria-label="Motivo del reporte"
                  maxlength="500"
                  required
                ></textarea>
                <div class="flex gap-2">
                  <button type="submit" class="btn-primary" :disabled="reporting || !reportReason.trim()">
                    {{ reporting ? 'Enviando...' : 'Enviar reporte' }}
                  </button>
                  <button type="button" class="btn-secondary" @click="cancelReport">Cancelar</button>
                </div>
              </form>
              <p
                v-else-if="reportFeedback?.type === 'post' && reportFeedback.id === post.id"
                class="mt-2 text-xs"
                :class="reportFeedback.error ? 'text-danger' : 'text-success'"
                role="status"
              >
                {{ reportFeedback.text }}
              </p>
            </div>
          </li>
        </ol>

        <div v-if="!loading && posts.length === 0" class="px-5 py-12 text-center">
          <h3 class="text-sm font-medium text-tx">No hay respuestas</h3>
          <p class="mt-1 text-sm text-tx-muted">Sé el primero en responder a este hilo.</p>
        </div>

        <div v-if="pagination.total_pages > 1" class="flex items-center justify-center gap-2 border-t border-line px-5 py-3">
          <button class="btn-secondary" :disabled="pagination.page === 1" @click="loadPage(pagination.page - 1)">Anterior</button>
          <div class="flex gap-1">
            <button
              v-for="page in getVisiblePages"
              :key="page"
              class="h-9 min-w-9 rounded-lg border px-3 text-sm font-medium transition-colors"
              :class="page === pagination.page ? 'border-primary bg-primary text-on-primary' : 'border-line bg-surface text-tx hover:bg-veil'"
              @click="loadPage(page)"
            >
              {{ page }}
            </button>
          </div>
          <button class="btn-secondary" :disabled="pagination.page >= pagination.total_pages" @click="loadPage(pagination.page + 1)">Siguiente</button>
        </div>
      </section>

      <section v-if="canPost" class="card p-5">
        <h3 class="text-sm font-semibold text-tx">Escribir una respuesta</h3>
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

      <p v-else-if="!authStore.isAuthenticated" class="card px-5 py-4 text-center text-sm text-tx-muted">
        <RouterLink to="/login" class="font-medium text-primary hover:underline">Inicia sesión</RouterLink>
        o
        <RouterLink to="/register" class="font-medium text-primary hover:underline">regístrate</RouterLink>
        para participar en la discusión.
      </p>

      <p v-else-if="thread.is_locked" class="card px-5 py-4 text-center text-sm text-tx-muted">
        Este hilo está cerrado. No se pueden publicar nuevas respuestas.
      </p>
    </div>
  </div>
</template>

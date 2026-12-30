<script setup lang="ts">
const somePlaceholder = ref<string>('')
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { postApi, reportApi, threadApi, reactionApi, watchApi, threadApi as threadApiFull } from '@/api/endpoints'
import { useAuthStore } from '@/stores/auth'
import { formatDate } from '@/utils/date'
import { renderMarkdown } from '@/utils/markdown'
import ReactionButtons from '@/components/ReactionButtons.vue'
import ThreadWatchButton from '@/components/ThreadWatchButton.vue'
import MarkdownEditor from '@/components/MarkdownEditor.vue'
import PostItem from '@/components/PostItem.vue'
import type { PostWithAuthor, ThreadWithDetails, ReactionType, ReactionCounts, Poll } from '@/types'

const props = defineProps<{
  categorySlugProp?: string
  threadSlugProp?: string
}>()

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const thread = ref<ThreadWithDetails | null>(null)
const posts = ref<PostWithAuthor[]>([])
const loading = ref(true)
const threadLoading = ref(true)
const notFound = ref(false)
const pagination = ref({ page: 1, per_page: 20, total: 0, total_pages: 0 })
const newPostContent = ref('')
const posting = ref(false)

// Thread reactions
const threadReactionCounts = ref<ReactionCounts>({})
const threadUserReaction = ref<ReactionType | null>(null)

// Thread watch
const threadWatching = ref(false)

// Poll state
const threadPoll = ref<Poll | null>(null)
const userVotedOption = ref<string | null>(null)
const pollLoading = ref(false)
const pollError = ref<string | null>(null)

// Computed for safe access to poll options
const pollOptions = computed(() => threadPoll.value?.options ?? [])
const pollTotalVotes = computed(() => pollOptions.value.reduce((sum, o) => sum + o.vote_count, 0))
const pollPublicVotes = computed(() => threadPoll.value?.public_votes ?? false)
const pollClosesAt = computed(() => threadPoll.value?.closes_at ?? null)

const categorySlug = computed(() => props.categorySlugProp || (route.params.categorySlug as string))
const threadSlug = computed(() => props.threadSlugProp || (route.params.threadSlug as string))

// Type-safe accessors for thread with gamification fields
const threadWithGamification = computed(() => thread.value as ThreadWithDetails | null)
const postsWithGamification = computed(() => posts.value as PostWithAuthor[])

// Thread data (unwrapped for template use)
const threadData = computed(() => thread.value!)

const loadThread = async () => {
  threadLoading.value = true
  notFound.value = false
  try {
    const response = await threadApi.getBySlug(categorySlug.value, threadSlug.value)
    thread.value = response as ThreadWithDetails

    // Load poll if thread has one
    if (thread.value?.poll) {
      threadPoll.value = thread.value.poll
      if (authStore.isAuthenticated) {
        const votedOption = threadPoll.value.options.find(opt => opt.voted)
        if (votedOption) {
          userVotedOption.value = votedOption.id
        }
      }
    } else {
      threadPoll.value = null
      userVotedOption.value = null
    }

    // Load watch status
    if (authStore.isAuthenticated && thread.value) {
      try {
        const watchResponse = await watchApi.getThreadWatchStatus(thread.value.id)
        threadWatching.value = watchResponse.is_watching
      } catch (e) {
        console.error('Error loading watch status:', e)
      }
    }
  } catch (err) {
    console.error('Error loading thread:', err)
    thread.value = null
    notFound.value = true
  } finally {
    threadLoading.value = false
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
    posts.value = response.data
    pagination.value.total = response.total
    pagination.value.total_pages = response.total_pages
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

const handleThreadReaction = async (type: ReactionType) => {
  if (!thread.value) return
  try {
    const response = await reactionApi.addThreadReaction(thread.value.id, { reaction_type: type })
    threadReactionCounts.value = response.counts
    threadUserReaction.value = response.user_reaction
  } catch (err) {
    console.error('Error adding thread reaction:', err)
  }
}

const votePoll = async (optionId: string) => {
  if (!thread.value || !threadPoll.value || pollLoading.value) return
  if (!authStore.isAuthenticated) return

  pollLoading.value = true
  pollError.value = null
  try {
    await threadApiFull.votePoll(thread.value.id, optionId)
    // Update local state
    threadPoll.value.options.forEach(opt => {
      if (opt.id === optionId) {
        opt.vote_count++
        opt.voted = true
      } else {
        opt.voted = false
      }
    })
    userVotedOption.value = optionId
  } catch (err: any) {
    pollError.value = err.response?.data?.error || 'Error al votar'
  } finally {
    pollLoading.value = false
  }
}

const canPost = computed(() => authStore.isAuthenticated && thread.value && !thread.value.is_locked)

// Find solution post (pinned at top)
const solutionPost = computed((): PostWithAuthor | null => posts.value.find(p => p.is_solution) || null)

// Regular posts (excluding solution)
const regularPosts = computed((): PostWithAuthor[] => posts.value.filter(p => !p.is_solution))

const reportTarget = ref<{ type: 'thread' | 'post'; id: string } | null>(null)
const reportReason = ref<'' | 'spam' | 'harassment' | 'inappropriate_content' | 'misinformation' | 'off_topic' | 'flamebait' | 'other'>('')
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
      reason: reportReason.value.trim() as 'spam' | 'harassment' | 'inappropriate_content' | 'misinformation' | 'off_topic' | 'flamebait' | 'other',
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

const loadAll = async () => {
  pagination.value.page = 1
  await loadThread()
  if (thread.value) {
    await loadPosts()
  } else {
    loading.value = false
  }
}

onMounted(loadAll)

watch([categorySlug, threadSlug], () => {
  loadAll()
})
</script>

<template>
  <div v-if="threadLoading" class="space-y-6">
    <div class="h-4 w-56 animate-pulse rounded bg-veil-strong"></div>
    <section class="card p-6 space-y-4">
      <div class="h-7 w-2/3 animate-pulse rounded bg-veil-strong"></div>
      <div class="h-4 w-1/3 animate-pulse rounded bg-veil-strong"></div>
      <div class="space-y-2 pt-4">
        <div class="h-4 w-full animate-pulse rounded bg-veil-strong"></div>
        <div class="h-4 w-5/6 animate-pulse rounded bg-veil-strong"></div>
        <div class="h-4 w-2/3 animate-pulse rounded bg-veil-strong"></div>
      </div>
    </section>
  </div>

  <div v-else-if="notFound" class="card px-6 py-16 text-center">
    <h1 class="text-xl font-bold text-tx">Artículo o hilo no encontrado</h1>
    <p class="mt-2 text-sm text-tx-muted">No pudimos encontrar el contenido que buscás. Puede que haya sido eliminado o que el enlace sea incorrecto.</p>
    <RouterLink to="/forum" class="btn-primary mt-5">Volver al foro</RouterLink>
  </div>

  <nav v-else-if="thread" class="flex items-center gap-1.5 text-xs text-tx-muted mb-6" aria-label="Ruta de navegación">
      <RouterLink to="/forum" class="transition-colors hover:text-primary">Foro</RouterLink>
      <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
      </svg>
      <RouterLink
        :to="{ name: 'category', params: { categorySlug: threadData.category_slug } }"
        class="transition-colors hover:text-primary"
      >
        {{ threadData.category_name }}
      </RouterLink>
      <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
      </svg>
      <span class="truncate text-tx">{{ threadData.title }}</span>
    </nav>

    <div v-if="thread" class="space-y-6">
      <section class="card overflow-hidden">
        <div class="border-b border-line px-5 py-4">
          <div class="flex flex-wrap items-center gap-2">
            <span v-if="threadData.is_pinned" class="badge badge-warning">Fijado</span>
            <span v-if="threadData.is_locked" class="badge badge-danger">Cerrado</span>
          </div>
          <h1 class="mt-2 text-xl font-bold tracking-tight text-tx sm:text-2xl">{{ threadData.title }}</h1>
        </div>

        <div class="flex flex-col md:flex-row py-4 px-4 gap-4 md:gap-0">
          <!-- Mobile compact author bar -->
          <div class="flex items-center gap-3 border-b border-line pb-3 md:hidden">
            <img v-if="threadData.author_avatar_url" :src="threadData.author_avatar_url" :alt="threadData.author_username" class="h-10 w-10 rounded-full object-cover" />
            <span v-else class="grid h-10 w-10 place-items-center rounded-full bg-primary-soft text-sm font-semibold text-primary">
              {{ threadData.author_username.charAt(0).toUpperCase() }}
            </span>
            <div class="min-w-0">
              <p class="truncate text-sm font-semibold text-tx">{{ threadData.author_display_name || threadData.author_username }}</p>
              <p class="text-xs text-tx-muted">{{ formatDate(threadData.created_at) }} · {{ threadData.reply_count }} resp. · {{ threadData.view_count }} vistas</p>
            </div>
          </div>

          <!-- User info sidebar (XenForo style, desktop) -->
          <div class="post-userinfo hidden md:flex shrink-0 w-44 flex-col items-center gap-3 pr-6 border-r border-line">
            <div class="flex flex-col items-center gap-2">
              <img v-if="threadData.author_avatar_url" :src="threadData.author_avatar_url" :alt="threadData.author_username" class="w-16 h-16 rounded-full object-cover" />
              <span v-else class="grid w-16 h-16 place-items-center rounded-full bg-primary-soft text-2xl font-medium text-primary">
                {{ threadData.author_username.charAt(0).toUpperCase() }}
              </span>
              <span class="text-base font-semibold text-tx text-center">{{ threadData.author_username }}</span>
              <span v-if="threadData.author_display_name" class="text-sm text-tx-muted text-center">({{ threadData.author_display_name }})</span>
              <span v-if="threadData.is_pinned" class="badge badge-warning text-sm">Fijado</span>
              <span v-if="threadData.is_locked" class="badge badge-danger text-sm">Cerrado</span>
              <span v-if="threadData.author_role === 'moderator'" class="badge badge-primary text-sm">Moderador</span>
              <span v-else-if="threadData.author_role === 'admin'" class="badge badge-danger text-sm">Admin</span>
            </div>
            <div class="text-sm text-tx-muted text-center mt-4 pt-4 border-t border-line w-full space-y-3">
              <div class="flex items-center justify-center gap-2">
                <font-awesome-icon :icon="['fas', 'calendar-alt']" class="w-4 h-4 text-tx-muted" />
                <span>Registrado: {{ formatDate(threadData.created_at, 'monthYear') }}</span>
              </div>
              <div class="flex items-center justify-center gap-2">
                <font-awesome-icon :icon="['fas', 'comment']" class="w-4 h-4 text-tx-muted" />
                <span>{{ threadData.reply_count }} respuestas</span>
              </div>
              <div class="flex items-center justify-center gap-1">
                <font-awesome-icon :icon="['fas', 'eye']" class="w-4 h-4 text-tx-muted" />
                <span>{{ threadData.view_count }} vistas</span>
              </div>
            </div>
          </div>

          <!-- Main content -->
          <div class="min-w-0 flex-1">
            <div class="markdown-content px-5 py-5" v-html="renderMarkdown(threadData.content)"></div>
          </div>
        </div>

        <!-- Poll (outside flex container) -->
        <div v-if="pollOptions.length > 0" class="mt-4">
          <div v-if="pollError" class="mb-3 p-3 rounded-lg bg-danger/10 border border-danger/50 text-sm text-danger">
            {{ pollError }}
          </div>

          <ul class="space-y-2" role="list">
            <li v-for="option in pollOptions" :key="option.id" class="relative">
              <button
                type="button"
                :disabled="pollLoading || userVotedOption !== null"
                @click="votePoll(option.id)"
                class="w-full text-left p-4 rounded-lg border transition-all"
                :class="[
                  'border-line hover:bg-veil',
                  option.voted ? 'bg-primary/5 border-primary' : '',
                  pollLoading ? 'opacity-50 cursor-wait' : '',
                  userVotedOption !== null ? 'opacity-50' : '',
                ]"
                :aria-pressed="option.voted"
              >
                <div class="flex items-center gap-3">
                  <div
                    class="relative flex-1"
                    :class="option.voted ? 'bg-primary/10' : ''"
                  >
                    <div class="absolute inset-0 rounded-lg bg-primary/20" :style="{ width: option.vote_count > 0 && pollTotalVotes > 0 ? `${Math.min(100, (option.vote_count / pollTotalVotes) * 100)}%` : '0%' }" />
                    <div class="relative p-3">
                      <p class="text-sm font-medium text-tx">{{ option.text }}</p>
                      <p class="text-xs text-tx-muted mt-1">
                        {{ option.vote_count }} {{ option.vote_count === 1 ? 'voto' : 'votos' }}
                        <span v-if="pollPublicVotes && option.voted" class="ml-2 text-primary">(Tu voto)</span>
                      </p>
                    </div>
                  </div>
                  <div class="w-16 text-right text-sm font-mono text-tx-muted">
                    {{ pollTotalVotes > 0 ? Math.round((option.vote_count / pollTotalVotes) * 100) : 0 }}%
                  </div>
                </div>
              </button>
            </li>
          </ul>

          <div class="mt-3 text-center text-xs text-tx-muted">
            <span v-if="userVotedOption">Gracias por votar</span>
            <span v-else-if="!authStore.isAuthenticated">
              <RouterLink to="/login" class="text-primary hover:underline">Inicia sesión</RouterLink> para votar
            </span>
            <span v-else>
              Total: {{ pollTotalVotes }} votos
            </span>
          </div>
        </div>

        <!-- Thread actions -->
        <div v-if="authStore.isAuthenticated" class="flex flex-wrap gap-2 border-t border-line px-5 py-3">
          <button
            v-if="authStore.user?.id === threadData.author_id || authStore.isModerator"
            class="btn-secondary"
            @click="handleLockThread"
          >
            {{ threadData.is_locked ? 'Desbloquear' : 'Bloquear' }}
          </button>
          <button v-if="authStore.isModerator" class="btn-secondary" @click="handlePinThread">
            {{ threadData.is_pinned ? 'Desfijar' : 'Fijar' }}
          </button>
          <button
            v-if="authStore.user?.id !== threadData.author_id"
            class="btn-secondary"
            @click="openReport('thread', threadData.id)"
          >
            Reportar
          </button>
          <button
            v-if="authStore.isModerator || authStore.user?.id === threadData.author_id"
            class="btn-danger ml-auto"
            @click="handleDeleteThread"
          >
            Eliminar hilo
          </button>
        </div>

        <form
          v-if="reportTarget?.type === 'thread' && reportTarget.id === threadData.id"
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
          <textarea
            v-model="somePlaceholder"
            rows="1"
            class="input resize-y"
            placeholder="Motivo adicional"
            aria-label="Motivo adicional"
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
          v-else-if="reportFeedback?.type === 'thread' && reportFeedback.id === threadData.id"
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
          <template v-if="solutionPost">
            <PostItem
              :post="solutionPost"
              :thread="threadData"
              :is-solution="true"
              @unmark-solution="handleUnmarkSolution"
              @delete-post="handleDeletePost"
            />
          </template>

          <li
            v-for="post in regularPosts"
            :id="'post-' + post.id"
            :key="post.id"
            class="flex gap-4 px-4 py-4 transition-colors touch-target"
          >
            <PostItem
              :post="post"
              :thread="threadData"
              @mark-solution="handleMarkSolution"
              @unmark-solution="handleUnmarkSolution"
              @delete-post="handleDeletePost"
              @report="openReport"
            />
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
          <MarkdownEditor
            v-model="newPostContent"
            :placeholder="'Escribe tu respuesta aquí... Se acepta Markdown. Usá @ para mencionar usuarios.'"
            :rows="10"
          />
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

      <p v-else-if="threadData.is_locked" class="card px-5 py-4 text-center text-sm text-tx-muted">
        Este hilo está cerrado. No se pueden publicar nuevas respuestas.
      </p>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useRoute, useRouter } from 'vue-router'
import { threadApi, postApi, threadApi as threadApi2 } from '@/api/endpoints'
import { useAuthStore } from '@/stores/auth'
import { formatDate } from '@/utils/date'
import { renderMarkdown } from '@/utils/markdown'
import type { ThreadWithDetails, PostWithAuthor } from '@/types'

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
  try { const response = await threadApi.getBySlug(categorySlug.value, threadSlug.value); thread.value = response.data } catch (err: any) { console.error('Error loading thread:', err); router.push({ name: 'forum' }) }
}

const loadPosts = async () => { if (!thread.value) return; loading.value = true; try { const response = await postApi.list(thread.value.id, { page: pagination.value.page, per_page: pagination.value.per_page }); posts.value = response.data.data; pagination.value.total = response.data.total; pagination.value.total_pages = response.data.total_pages } catch (err: any) { console.error('Error loading posts:', err) } finally { loading.value = false } }

const handleSubmitPost = async () => { if (!newPostContent.value.trim() || !thread.value) return; posting.value = true; try { await postApi.create(thread.value.id, { content: newPostContent.value }); newPostContent.value = ''; await loadPosts() } catch (err: any) { console.error('Error creating post:', err) } finally { posting.value = false } }

const handleMarkSolution = async (postId: string) => { try { await postApi.markSolution(postId); await loadPosts() } catch (err: any) { console.error('Error marking solution:', err) } }
const handleUnmarkSolution = async (postId: string) => { try { await postApi.unmarkSolution(postId); await loadPosts() } catch (err: any) { console.error('Error unmarking solution:', err) } }
const handleDeletePost = async (postId: string) => { if (!confirm('Estas seguro de que quieres eliminar esta respuesta?')) return; try { await postApi.delete(postId); await loadPosts() } catch (err: any) { console.error('Error deleting post:', err) } }
const handleDeleteThread = async () => { if (!confirm('Estas seguro de que quieres eliminar este hilo?')) return; if (!thread.value) return; try { await threadApi2.delete(thread.value.id); router.push({ name: 'category', params: { categorySlug: thread.value?.category_slug } }) } catch (err: any) { console.error('Error deleting thread:', err) } }
const handleLockThread = async () => { if (!thread.value) return; try { await threadApi2.update(thread.value.id, { is_locked: !thread.value.is_locked }); thread.value = { ...thread.value, is_locked: !thread.value.is_locked } } catch (err: any) { console.error('Error locking thread:', err) } }
const handlePinThread = async () => { if (!thread.value) return; try { await threadApi2.update(thread.value.id, { is_pinned: !thread.value.is_pinned }); thread.value = { ...thread.value, is_pinned: !thread.value.is_pinned } } catch (err: any) { console.error('Error pinning thread:', err) } }

const canModerate = computed(() => authStore.isModerator || (thread.value && thread.value.author_id === authStore.user?.id))
const canPost = computed(() => authStore.isAuthenticated && thread.value && !thread.value.is_locked)

onMounted(async () => {
  await loadThread()
  await loadPosts()
})

const getVisiblePages = computed(() => { const pages = []; const total = pagination.value.total_pages; const current = pagination.value.page; let start = Math.max(1, current - 2); let end = Math.min(total, current + 2); if (end - start < 4) { if (start === 1) end = Math.min(5, total); if (end === total) start = Math.max(1, total - 4) } for (let i = start; i <= end; i++) pages.push(i); return pages })
</script>

<template>
  <div class="container">
    <div v-if="thread" class="card thread-card">
      <div class="thread-header">
        <div class="thread-meta">
          <RouterLink :to="{ name: 'category', params: { categorySlug: thread.category_slug } }" class="category-link">{{ thread.category_name }}</RouterLink>
          <span v-if="thread.is_pinned" class="badge pinned"><svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 11-8.486-8.486l6.414-6.586a4 4 0 015.656 5.656l6.415-6.585a6 6 0 018.486 8.486l-6.414 6.585a4 4 0 00-5.656 5.656l6.828 6.828z"/></svg>Fijado</span>
          <span v-if="thread.is_locked" class="badge locked"><svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2h2.5"/></svg>Cerrado</span>
        </div>
        <h1 class="thread-title">{{ thread.title }}</h1>
        <div class="thread-author">
          <RouterLink :to="{ name: 'profile', query: { userId: thread.author_id } }" class="author-link">
            <img v-if="thread.author_avatar_url" :src="thread.author_avatar_url" :alt="thread.author_username" class="avatar-sm" />
            <div v-else class="avatar-sm placeholder"><span>{{ thread.author_username.charAt(0).toUpperCase() }}</span></div>
            <span class="author-name">{{ thread.author_username }}</span>
            <span v-if="thread.author_display_name" class="author-display-name">({{ thread.author_display_name }})</span>
          </RouterLink>
          <div class="thread-meta-row">
            <span class="meta-item">{{ formatDate(thread.created_at) }}</span>
            <span class="meta-item"><svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.068 7-9.542 7-4.477 0-8.268-2.943-9.542 7z"/></svg><span>{{ thread.view_count }} vistas</span></span>
            <span class="meta-item"><svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/></svg><span>{{ thread.reply_count }} respuestas</span></span>
          </div>
        </div>
      </div>

      <div class="thread-content markdown-content" v-html="renderMarkdown(thread.content)"></div>

      <div v-if="authStore.isAuthenticated" class="thread-actions">
        <button v-if="authStore.user?.id === thread.author_id || authStore.isModerator" @click="handleLockThread" class="btn-secondary"><svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2h2.5"/></svg>{{ thread.is_locked ? 'Desbloquear' : 'Bloquear' }}</button>
        <button v-if="authStore.isModerator" @click="handlePinThread" class="btn-secondary"><svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 11-8.486-8.486l6.414-6.586a4 4 0 015.656 5.656l6.415-6.585a6 6 0 018.486 8.486l-6.414 6.585a4 4 0 00-5.656 5.656l6.828 6.828z"/></svg>{{ thread.is_pinned ? 'Desfijar' : 'Fijar' }}</button>
        <button v-if="authStore.isModerator || authStore.user?.id === thread.author_id" @click="handleDeleteThread" class="btn-danger"><svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>Eliminar hilo</button>
      </div>
    </div>

    <div class="card replies-card">
      <div class="replies-header">
        <h2>Respuestas ({{ pagination.total }})</h2>
      </div>

      <div v-if="loading" class="loading">
        <div v-for="i in 3" :key="i" class="loading-item">
          <div class="skeleton">
            <div class="skeleton-avatar-round"></div>
            <div class="skeleton-content">
              <div class="skeleton-line skeleton-line-40"></div>
              <div class="skeleton-line skeleton-line-60"></div>
              <div class="skeleton-line skeleton-line-30"></div>
            </div>
          </div>
        </div>
      </div>

      <div v-else class="replies-list">
        <div v-for="post in posts" :key="post.id" class="reply-item">
          <div class="reply-content">
            <div class="reply-avatar">
              <img v-if="post.author_avatar_url" :src="post.author_avatar_url" :alt="post.author_username" class="avatar" />
              <div v-else class="avatar placeholder"><span>{{ post.author_username.charAt(0).toUpperCase() }}</span></div>
            </div>
            <div class="reply-body">
              <div class="reply-header">
                <span class="author-name">{{ post.author_username }}</span>
                <span v-if="post.author_display_name" class="author-display-name">({{ post.author_display_name }})</span>
                <RouterLink :to="{ name: 'thread', params: { categorySlug: thread?.category_slug, threadSlug: thread?.slug }, hash: 'post-' + post.id }" class="post-date">{{ formatDate(post.created_at) }}</RouterLink>
                <span v-if="post.is_solution" class="badge solution"><svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>Solucion</span>
                <span v-if="post.author_role === 'moderator'" class="badge mod">Moderador</span>
                <span v-else-if="post.author_role === 'admin'" class="badge admin">Admin</span>
              </div>
              <div class="reply-text markdown-content" v-html="renderMarkdown(post.content)"></div>
              <div class="reply-actions">
                <button v-if="authStore.isAuthenticated && thread && (authStore.user?.id === thread?.author_id || authStore.user?.id === post.author_id || authStore.isModerator) && !post.is_solution" @click.stop="handleMarkSolution(post.id)" class="action-btn"><svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>Marcar solucion</button>
                <button v-if="authStore.isAuthenticated && (authStore.user?.id === thread?.author_id || authStore.isModerator) && post.is_solution" @click.stop="handleUnmarkSolution(post.id)" class="action-btn"><svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>Desmarcar solucion</button>
                <button v-if="authStore.isAuthenticated && (authStore.user?.id === post.author_id || authStore.isModerator)" @click.stop="handleDeletePost(post.id)" class="action-btn danger"><svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>Eliminar</button>
              </div>
            </div>
          </div>
        </div>

        <div v-if="!loading && posts.length === 0" class="empty-state">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/></svg>
          <h3>No hay respuestas</h3>
          <p>Se el primero en responder a este hilo.</p>
        </div>
      </div>

      <div v-if="pagination.total_pages > 1" class="pagination">
        <button @click="pagination.page--" :disabled="pagination.page === 1" class="btn-secondary">Anterior</button>
        <div class="page-numbers">
          <button v-for="page in getVisiblePages" :key="page" @click="pagination.page = page" :class="['page-btn', page === pagination.page ? 'active' : '']">{{ page }}</button>
        </div>
        <button @click="pagination.page++" :disabled="pagination.page >= pagination.total_pages" class="btn-secondary">Siguiente</button>
      </div>

      <div v-if="canPost" class="reply-form">
        <h3>Escribir una respuesta</h3>
        <form @submit.prevent="handleSubmitPost">
          <textarea v-model="newPostContent" rows="4" class="input" placeholder="Escribe tu respuesta aqui..." required></textarea>
          <button type="submit" :disabled="posting || !newPostContent.trim()" class="btn-primary">{{ posting ? 'Publicando...' : 'Publicar respuesta' }}</button>
        </form>
      </div>

      <div v-else-if="!canPost && !authStore.isAuthenticated" class="login-prompt">
        <p><RouterLink to="/login">Inicia sesion</RouterLink> o <RouterLink to="/register">registrate</RouterLink> para participar en la discusion.</p>
      </div>

      <div v-else-if="!canPost && thread && thread.is_locked" class="locked-notice">
        <p>Este hilo esta cerrado. No se pueden publicar nuevas respuestas.</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.container { max-width: 900px; margin: 0 auto; padding: 0 16px; }
.card { background: var(--color-surface); border: 1px solid var(--color-border); border-radius: 12px; padding: 24px; }
.thread-card { margin-bottom: 24px; }
.thread-header { display: flex; flex-direction: column; gap: 16px; margin-bottom: 16px; }
.thread-meta { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 8px; }
.category-link { font-size: 14px; color: var(--color-primary); text-decoration: underline; }
.badge { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 9999px; font-size: 12px; font-weight: 500; }
.badge.pinned { background: #fef3c7; color: #92400e; }
.badge.locked { background: #fee2e2; color: #991b1b; }
.badge.solution { background: #d1fae5; color: #065f46; }
.badge.mod { background: #dbeafe; color: #1e40af; }
.badge.admin { background: #f3e8ff; color: #6b21a8; }
.thread-title { font-size: 1.5rem; font-weight: 700; color: var(--color-text); margin: 0; }
.thread-author { display: flex; flex-wrap: wrap; gap: 16px; margin-top: 8px; font-size: 14px; color: var(--color-text-muted); }
.author-link { display: flex; align-items: center; gap: 8px; text-decoration: none; color: inherit; }
.avatar-sm { width: 24px; height: 24px; border-radius: 50%; }
.avatar-sm.placeholder { background: var(--color-primary-light); display: flex; align-items: center; justify-content: center; }
.avatar-sm.placeholder span { font-size: 12px; font-weight: 500; color: var(--color-primary); }
.author-name { font-weight: 500; color: var(--color-text); }
.author-display-name { color: var(--color-text-muted); }
.thread-meta-row { display: flex; gap: 16px; margin-top: 8px; }
.meta-item { display: flex; align-items: center; gap: 4px; }
.meta-item svg { width: 16px; height: 16px; }
.thread-content { margin-top: 24px; line-height: 1.7; }
.thread-content :deep(p) { margin: 1em 0; }
.thread-content :deep(code) { background: var(--color-bg-muted); padding: 2px 6px; border-radius: 4px; font-family: var(--font-mono); font-size: 13px; color: var(--color-primary); }
.thread-content :deep(pre) { background: var(--color-bg-muted); padding: 16px; border-radius: 8px; overflow-x: auto; }
.thread-content :deep(pre code) { background: transparent; padding: 0; color: var(--color-text); }
.thread-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 24px; padding-top: 16px; border-top: 1px solid var(--color-border); }
.btn-secondary { background: var(--color-bg-muted); color: var(--color-text); border: 1px solid var(--color-border); padding: 8px 12px; border-radius: 8px; font-size: 14px; font-weight: 500; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; transition: all 0.2s; }
.btn-secondary:hover { background: var(--color-border); }
.btn-danger { background: #fef2f2; color: #ef4444; border: 1px solid #fecaca; padding: 8px 12px; border-radius: 8px; font-size: 14px; font-weight: 500; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; transition: all 0.2s; }
.btn-danger:hover { background: #fee2e2; }

.replies-card { border-radius: 12px; overflow: hidden; }
.replies-header { padding: 16px 24px; border-bottom: 1px solid var(--color-border); }
.replies-header h2 { font-size: 1.25rem; font-weight: 700; color: var(--color-text); margin: 0; }
.loading { padding: 16px 24px; }
.loading-item { padding: 16px; border-bottom: 1px solid var(--color-border); }
.skeleton { display: flex; gap: 16px; }
.skeleton-avatar-round { width: 40px; height: 40px; border-radius: 50%; background: var(--color-bg-muted); animation: pulse 1.5s infinite; }
.skeleton-content { display: flex; flex-direction: column; gap: 8px; flex: 1; }
.skeleton-line { background: var(--color-bg-muted); border-radius: 4px; animation: pulse 1.5s infinite; height: 12px; }
.skeleton-line-40 { width: 40%; height: 16px; }
.skeleton-line-60 { width: 60%; }
.skeleton-line-30 { width: 30%; }
@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
.replies-list { border-top: 1px solid var(--color-border); }
.reply-item { display: block; padding: 16px 24px; border-bottom: 1px solid var(--color-border); text-decoration: none; color: inherit; transition: background 0.2s; }
.reply-item:hover { background: var(--color-bg-muted); }
.reply-content { display: flex; gap: 16px; }
.reply-avatar { flex-shrink: 0; }
.avatar { width: 40px; height: 40px; border-radius: 50%; }
.avatar.placeholder { background: var(--color-primary-light); display: flex; align-items: center; justify-content: center; }
.avatar.placeholder span { color: var(--color-primary); font-weight: 500; }
.reply-body { flex: 1; min-width: 0; }
.reply-header { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 8px; align-items: center; }
.reply-header .author-name { font-weight: 500; color: var(--color-text); }
.reply-header .author-display-name { color: var(--color-text-muted); }
.reply-header .post-date { color: var(--color-text-muted); font-size: 14px; }
.reply-text { line-height: 1.6; margin-top: 8px; }
.reply-actions { display: flex; gap: 16px; margin-top: 8px; font-size: 12px; color: var(--color-text-muted); }
.action-btn { background: none; border: none; cursor: pointer; font-size: 12px; color: var(--color-text-muted); display: inline-flex; align-items: center; gap: 4px; }
.action-btn:hover { color: var(--color-primary); }
.action-btn.danger { color: #ef4444; }
.action-btn.danger:hover { color: #dc2626; }
.empty-state { text-align: center; padding: 48px 0; }
.empty-state svg { width: 48px; height: 48px; color: var(--color-text-muted); margin: 0 auto 16px; }
.empty-state h3 { font-size: 14px; font-weight: 500; color: var(--color-text); margin: 16px 0 8px; }
.empty-state p { font-size: 14px; color: var(--color-text-muted); margin: 0; }
.pagination { display: flex; align-items: center; justify-content: center; gap: 8px; margin-top: 24px; padding-top: 16px; border-top: 1px solid var(--color-border); }
.page-numbers { display: flex; gap: 4px; }
.page-btn { padding: 8px 12px; font-size: 14px; font-weight: 500; border-radius: 8px; border: 1px solid var(--color-border); background: var(--color-surface); color: var(--color-text); cursor: pointer; transition: all 0.2s; }
.page-btn.active { background: var(--color-primary); color: white; border-color: var(--color-primary); }
.page-btn:hover:not(.active) { background: var(--color-bg-muted); }
.btn-primary { background: var(--color-primary); color: white; border: none; padding: 12px 24px; border-radius: 8px; font-size: 14px; font-weight: 500; cursor: pointer; transition: all 0.2s; align-self: flex-start; }
.btn-primary:hover:not(:disabled) { background: var(--color-primary-dark); }
.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
.reply-form { margin-top: 24px; padding-top: 24px; border-top: 1px solid var(--color-border); }
.reply-form h3 { font-size: 1.125rem; font-weight: 600; color: var(--color-text); margin: 0 0 16px; }
.reply-form form { display: flex; flex-direction: column; gap: 16px; }
.reply-form .input { width: 100%; padding: 12px 16px; border: 1px solid var(--color-border); border-radius: 8px; font-size: 14px; font-family: inherit; color: var(--color-text); background: var(--color-surface); resize: vertical; box-sizing: border-box; }
.reply-form .input:focus { outline: none; border-color: var(--color-primary); box-shadow: 0 0 0 3px var(--color-primary-light); }
.login-prompt { margin-top: 24px; padding-top: 24px; border-top: 1px solid var(--color-border); text-align: center; }
.login-prompt p { color: var(--color-text-muted); margin: 0; }
.login-prompt a { color: var(--color-primary); text-decoration: underline; }
.locked-notice { margin-top: 24px; padding-top: 24px; border-top: 1px solid var(--color-border); text-align: center; }
.locked-notice p { color: var(--color-text-muted); margin: 0; }
</style>
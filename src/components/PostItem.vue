<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import ReactionButtons from '@/components/ReactionButtons.vue'
import MarkdownEditor from '@/components/MarkdownEditor.vue'
import { useAuthStore } from '@/stores/auth'
import { formatDate } from '@/utils/date'
import { renderMarkdown } from '@/utils/markdown'
import { postApi, reportApi } from '@/api/endpoints'
import type { PostWithAuthor } from '@/types'

interface Props {
  post: PostWithAuthor
  thread: { author_id: string; id: string; category_slug: string; slug: string }
  isSolution?: boolean
}

const props = defineProps<Props>()
const authStore = useAuthStore()
const router = useRouter()

const reportTarget = ref<{ type: 'thread' | 'post'; id: string } | null>(null)
const reportReason = ref<'spam' | 'harassment' | 'inappropriate_content' | 'misinformation' | 'off_topic' | 'flamebait' | 'other'>('other')
const reporting = ref(false)
const reportFeedback = ref<{ type: 'thread' | 'post'; id: string; text: string; error: boolean } | null>(null)

const canManage = computed(() => 
  authStore.isAuthenticated && (
    authStore.user?.id === props.thread.author_id || 
    authStore.user?.id === props.post.author_id || 
    authStore.isModerator
  )
)

const canManagePost = computed(() => 
  authStore.isAuthenticated && (
    authStore.user?.id === props.post.author_id || 
    authStore.isModerator
  )
)

const canManageThread = computed(() => 
  authStore.isAuthenticated && (
    authStore.user?.id === props.thread.author_id || 
    authStore.isModerator
  )
)

const formatDateShort = (dateString: string) => {
  return new Intl.DateTimeFormat('es-ES', {
    month: 'short',
    year: 'numeric',
  }).format(new Date(dateString))
}

const showFullContent = ref(false)
const contentSummary = computed(() => {
  const text = props.post.content.replace(/[#*_`\[\]()~]/g, '').trim()
  return text.length > 300 ? text.slice(0, 300) + '…' : text
})

const isEditing = ref(false)
const editContent = ref('')

const startEdit = () => {
  editContent.value = props.post.content
  isEditing.value = true
}

const cancelEdit = () => {
  isEditing.value = false
  editContent.value = ''
}

const saveEdit = async () => {
  if (!editContent.value.trim()) return
  try {
    await postApi.update(props.post.id, { content: editContent.value })
    isEditing.value = false
  } catch (err) {
    console.error('Error updating post:', err)
  }
}

const cancelReport = () => {
  reportTarget.value = null
  reportReason.value = 'other'
  reportFeedback.value = null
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
    reportReason.value = 'other'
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
</script>

<template>
  <li class="flex gap-4 px-4 py-4 transition-colors touch-target">
    <div class="post-userinfo shrink-0 w-40 flex-shrink-0 flex-col items-center gap-3 pr-6 border-r border-line">
      <div class="flex flex-col items-center gap-2">
        <img v-if="post.author_avatar_url" :src="post.author_avatar_url" :alt="post.author_username" class="w-20 h-20 rounded-full object-cover" />
        <span v-else class="grid w-20 h-20 place-items-center rounded-full bg-primary-soft text-3xl font-medium text-primary">
          {{ post.author_username.charAt(0).toUpperCase() }}
        </span>
        <span class="text-base font-semibold text-tx text-center">{{ post.author_username }}</span>
        <span v-if="post.author_display_name" class="text-sm text-tx-muted text-center">({{ post.author_display_name }})</span>
        <span v-if="post.is_solution" class="badge badge-success text-sm">Solución</span>
        <span v-if="post.author_role === 'moderator'" class="badge badge-primary text-sm">Moderador</span>
        <span v-else-if="post.author_role === 'admin'" class="badge badge-danger text-sm">Admin</span>
      </div>
      <div class="text-sm text-tx-muted text-center mt-4 pt-4 border-t border-line w-full space-y-3">
        <div class="flex items-center justify-center gap-2">
          <font-awesome-icon :icon="['fas', 'calendar-alt']" class="w-4 h-4 text-tx-muted" />
          <span>Registrado: {{ formatDate(post.created_at, 'monthYear') }}</span>
        </div>
        <div class="flex items-center justify-center gap-2">
          <font-awesome-icon :icon="['fas', 'comment']" class="w-4 h-4 text-tx-muted" />
          <span>{{ post.reply_count || 0 }} respuestas</span>
        </div>
      </div>
    </div>

    <div class="min-w-0 flex-1">
      <div class="flex flex-wrap items-center gap-2 text-xs text-tx-muted mb-2">
        <img v-if="post.author_avatar_url" :src="post.author_avatar_url" :alt="post.author_username" class="w-8 h-8 rounded-full object-cover shrink-0" />
        <span v-else class="grid w-8 h-8 place-items-center rounded-full bg-primary-soft text-sm font-medium text-primary shrink-0">
          {{ post.author_username.charAt(0).toUpperCase() }}
        </span>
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

      <div v-if="!isEditing" class="markdown-content prose prose-sm max-w-none">
        <div v-if="!showFullContent && contentSummary !== props.post.content.replace(/[#*_`\[\]()~]/g, '').trim()">
          <div v-html="renderMarkdown(contentSummary)"></div>
          <button class="mt-2 text-sm text-primary hover:underline" @click="showFullContent = true">
            Mostrar más
          </button>
        </div>
        <div v-else v-html="renderMarkdown(props.post.content)"></div>
        <button v-if="showFullContent && contentSummary !== props.post.content.replace(/[#*_`\[\]()~]/g, '').trim()" class="mt-2 text-sm text-primary hover:underline" @click="showFullContent = false">
          Mostrar menos
        </button>
      </div>

      <div v-else class="space-y-3">
        <MarkdownEditor
          v-model="editContent"
          :placeholder="'Editá tu respuesta... Se acepta Markdown. Usá @ para mencionar usuarios.'"
          :rows="12"
        />
        <div class="flex justify-end gap-2">
          <button class="btn-secondary" @click="cancelEdit">Cancelar</button>
          <button class="btn-primary" @click="saveEdit">Guardar</button>
        </div>
      </div>

      <ReactionButtons
        v-if="authStore.isAuthenticated"
        type="post"
        :target-id="post.id"
      />

      <div
        v-if="canManage"
        class="mt-2 flex flex-wrap gap-3 text-xs text-tx-muted"
      >
        <button
          v-if="!post.is_solution && (authStore.user?.id === thread.author_id || authStore.isModerator)"
          class="transition-colors hover:text-primary"
          @click="$emit('mark-solution', post.id)"
        >
          Marcar solución
        </button>
        <button
          v-if="post.is_solution && (authStore.user?.id === thread.author_id || authStore.isModerator)"
          class="transition-colors hover:text-primary"
          @click="$emit('unmark-solution', post.id)"
        >
          Desmarcar solución
        </button>
        <button
          v-if="canManagePost"
          class="transition-colors hover:text-primary"
          @click="startEdit"
        >
          Editar
        </button>
        <button
          v-if="canManagePost"
          class="text-danger transition-colors hover:text-danger"
          @click="$emit('delete-post', post.id)"
        >
          Eliminar
        </button>
      </div>

      <div v-if="authStore.isAuthenticated && authStore.user?.id !== post.author_id" class="mt-2">
        <button class="text-xs text-tx-muted transition-colors hover:text-primary" @click="$emit('report', post.id)">
          Reportar
        </button>
      </div>

      <form
        v-if="reportTarget?.type === 'post' && reportTarget.id === post.id"
        class="mt-2 space-y-2"
        @submit.prevent="$emit('submit-report', { postId: post.id, reason: reportReason })"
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
</template>
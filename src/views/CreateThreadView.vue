<script setup lang="ts">
import { onMounted, ref, computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { categoryApi, threadApi } from '@/api/endpoints'
import type { CategoryWithStats, Forum, ThreadType } from '@/types'
import MarkdownEditor from '@/components/MarkdownEditor.vue'
import Icon from '@/components/Icon.vue'

const route = useRoute()
const router = useRouter()

const title = ref('')
const content = ref('')
const threadType = ref<ThreadType>('discussion')
const forumId = ref<string | null>(null)
const forumLocked = ref(false)
const categories = ref<CategoryWithStats[]>([])
const submitting = ref(false)
const error = ref<string | null>(null)

// Poll state
const showPollOptions = ref(false)
const pollOptions = ref<string[]>(['', ''])
const pollClosesAt = ref<string>('')
const pollPublicVotes = ref(false)

const threadTypeOptions = [
  { value: 'discussion', label: 'Discusión', icon: 'message-circle' },
  { value: 'question', label: 'Pregunta', icon: 'help-circle' },
  { value: 'poll', label: 'Encuesta', icon: 'clipboard-list' },
  { value: 'article', label: 'Artículo', icon: 'file-text' },
] as const

const isPollType = computed(() => threadType.value === 'poll')

// Foros agrupados por categoría para el selector (solo categorías con foros activos).
const forumGroups = computed(() =>
  categories.value
    .map((category) => ({
      category,
      forums: (category.forums ?? []).filter((forum) => forum.is_active),
    }))
    .filter((group) => group.forums.length > 0)
)

// Foro seleccionado: de él se deriva la categoría a la que pertenece el hilo.
const selectedForum = computed<Forum | null>(() => {
  for (const category of categories.value) {
    const match = (category.forums ?? []).find((forum) => forum.id === forumId.value)
    if (match) return match
  }
  return null
})

const selectedForumCategory = computed<CategoryWithStats | null>(() => {
  if (!selectedForum.value) return null
  return categories.value.find((category) => category.id === selectedForum.value?.category_id) ?? null
})

const threadTypeOptionsComputed = computed(() => threadTypeOptions.map(opt => ({
  ...opt,
  isActive: threadType.value === opt.value
})))

onMounted(async () => {
  try {
    const response = await categoryApi.list({ with_stats: true })
    categories.value = response.data as CategoryWithStats[]

    // El foro llega por contexto (slug) desde la vista del foro: lo resolvemos a su
    // UUID y bloqueamos el selector. route.query.forum y route.query.category son SLUGS,
    // no UUIDs: mandar el slug como forum_id es lo que rompía con 422.
    const forumSlug = route.query.forum as string | undefined
    const categorySlug = route.query.category as string | undefined
    if (forumSlug) {
      const scoped = categorySlug
        ? categories.value.filter((category) => category.slug === categorySlug)
        : categories.value
      for (const category of scoped) {
        const match = (category.forums ?? []).find((forum) => forum.slug === forumSlug)
        if (match) {
          forumId.value = match.id
          forumLocked.value = true
          break
        }
      }
    }
  } catch (err) {
    console.error('Error cargando foros:', err)
  }
})

const addPollOption = () => {
  if (pollOptions.value.length < 10) {
    pollOptions.value.push('')
  }
}

const removePollOption = (index: number) => {
  if (pollOptions.value.length > 2) {
    pollOptions.value.splice(index, 1)
  }
}

const setThreadType = (type: ThreadType) => {
  threadType.value = type
}

const initPollOptions = () => {
  showPollOptions.value = true
  if (pollOptions.value.length < 2) {
    pollOptions.value = ['', '']
  }
}

const handleSubmit = async (e: Event) => {
  e.preventDefault()
  if (!title.value.trim() || !content.value.trim() || !selectedForum.value) {
    error.value = 'Completá todos los campos y elegí un foro'
    return
  }
  if (isPollType.value) {
    const validOptions = pollOptions.value.filter(opt => opt.trim())
    if (validOptions.length < 2) {
      error.value = 'Una encuesta necesita al menos 2 opciones'
      return
    }
  }
  submitting.value = true
  error.value = null
  try {
    const payload: any = {
      title: title.value,
      content: content.value,
      category_id: selectedForum.value.category_id,
      forum_id: selectedForum.value.id,
      thread_type: threadType.value,
    }
    if (isPollType.value) {
      payload.poll_options = pollOptions.value.filter(opt => opt.trim())
      if (pollClosesAt.value) {
        payload.poll_closes_at = pollClosesAt.value
      }
      payload.poll_public_votes = pollPublicVotes.value
    }
    const thread = await threadApi.create(payload)
    router.push({ name: 'thread', params: { categorySlug: thread.category_slug, threadSlug: thread.slug } })
  } catch (err: any) {
    error.value = err.response?.data?.error || 'Error al crear el hilo'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-6">
    <header>
      <h1 class="text-2xl font-bold tracking-tight text-tx">Crear nuevo hilo</h1>
      <p class="mt-1 text-sm text-tx-muted">Compartí tu conocimiento o hacé una pregunta a la comunidad.</p>
    </header>

    <form class="card space-y-5 p-6" @submit="handleSubmit">
      <div v-if="error" class="rounded-lg border border-danger/50 bg-danger/10 px-4 py-3 text-sm text-danger">
        {{ error }}
      </div>

      <div>
        <label class="label">Tipo de hilo</label>
        <div class="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            v-for="opt in threadTypeOptionsComputed"
            :key="opt.value"
            type="button"
            :class="[
              'thread-type-option relative flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all',
              opt.isActive
                ? 'border-primary bg-primary/5'
                : 'border-line hover:border-primary/50',
            ]"
            @click="setThreadType(opt.value)"
          >
            <Icon :name="opt.icon" class="h-6 w-6" :class="opt.isActive ? 'text-primary' : 'text-tx-muted'" aria-hidden="true" />
            <span class="text-sm font-medium" :class="opt.isActive ? 'text-primary' : 'text-tx'">{{ opt.label }}</span>
          </button>
        </div>
      </div>

      <div>
        <label for="forum" class="label">Foro</label>
        <!-- Cuando el foro viene por contexto no mostramos selector, solo el foro elegido. -->
        <div v-if="forumLocked && selectedForum" class="input flex items-center justify-between">
          <span class="truncate text-tx">
            <span v-if="selectedForumCategory" class="text-tx-muted">{{ selectedForumCategory.name }} › </span>{{ selectedForum.name }}
          </span>
          <button type="button" class="ml-3 shrink-0 text-xs font-medium text-primary hover:underline" @click="forumLocked = false">
            Cambiar
          </button>
        </div>
        <select v-else id="forum" v-model="forumId" required class="input">
          <option :value="null" disabled>Elegí un foro</option>
          <optgroup v-for="group in forumGroups" :key="group.category.id" :label="group.category.name">
            <option v-for="forum in group.forums" :key="forum.id" :value="forum.id">{{ forum.name }}</option>
          </optgroup>
        </select>
        <p v-if="!forumLocked && forumGroups.length === 0" class="mt-1 text-xs text-tx-muted">
          No hay foros disponibles todavía.
        </p>
      </div>

      <div>
        <label for="title" class="label">Título</label>
        <input id="title" v-model="title" type="text" required maxlength="200" class="input" placeholder="Un título descriptivo" />
        <p class="mt-1 text-xs text-tx-muted">Máximo 200 caracteres. Cuanto más específico, mejores respuestas.</p>
      </div>

      <div>
        <label for="content" class="label">Contenido</label>
        <MarkdownEditor
          v-model="content"
          :placeholder="'Contá tu pregunta o tema con detalle. Se acepta Markdown. Usá @ para mencionar usuarios.'"
          :rows="18"
        />
      </div>

      <!-- Poll Options -->
      <div v-if="showPollOptions" class="space-y-4 p-4 bg-veil/50 rounded-xl border border-line">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-semibold text-tx">Opciones de la encuesta</h3>
          <button type="button" class="btn-secondary text-xs" @click="showPollOptions = false">Quitar encuesta</button>
        </div>
        <p class="text-xs text-tx-muted">Mínimo 2 opciones, máximo 10.</p>
        <div v-for="(option, index) in pollOptions" :key="index" class="flex items-center gap-2">
          <input
            v-model="pollOptions[index]"
            type="text"
            class="input flex-1"
            :placeholder="`Opción ${index + 1}`"
            maxlength="100"
          />
          <button
            type="button"
            class="btn-secondary text-danger p-2"
            @click="removePollOption(index)"
            :disabled="pollOptions.length <= 2"
            aria-label="Eliminar opción"
          >
            <Icon name="x" class="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <button type="button" class="btn-secondary text-sm" @click="addPollOption" :disabled="pollOptions.length >= 10">
          <Icon name="plus" class="h-4 w-4 mr-1" aria-hidden="true" />
          Añadir opción
        </button>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label for="pollClosesAt" class="label">Fecha de cierre (opcional)</label>
            <input id="pollClosesAt" v-model="pollClosesAt" type="datetime-local" class="input" />
          </div>
          <div>
            <label class="label flex items-center gap-2 cursor-pointer">
              <input v-model="pollPublicVotes" type="checkbox" class="checkbox" />
              <span class="text-sm">Votos públicos (se ve quién votó qué)</span>
            </label>
          </div>
        </div>
      </div>

      <div v-else class="flex items-center gap-2 p-3 bg-veil/50 rounded-xl border border-line">
        <Icon name="clipboard-list" class="h-6 w-6 text-tx-muted" aria-hidden="true" />
        <span class="text-sm text-tx">Añadir una encuesta a este hilo</span>
        <button type="button" class="btn-secondary text-sm ml-auto" @click="initPollOptions">
          Crear encuesta
        </button>
      </div>

      <div class="flex justify-end gap-3 border-t border-line pt-4">
        <RouterLink to="/forum" class="btn-secondary">Cancelar</RouterLink>
        <button type="submit" :disabled="submitting" class="btn-primary">{{ submitting ? 'Publicando...' : 'Publicar hilo' }}</button>
      </div>
    </form>
  </div>
</template>
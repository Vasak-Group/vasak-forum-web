<script setup lang="ts">
import { onMounted, ref, computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { categoryApi, threadApi } from '@/api/endpoints'
import type { Category, ThreadType } from '@/types'
import MentionsAutocomplete from '@/components/MentionsAutocomplete.vue'

const route = useRoute()
const router = useRouter()

const title = ref('')
const content = ref('')
const threadType = ref<ThreadType>('discussion')
const categoryId = ref<string | null>(null)
const forumId = ref<string | null>(null)
const categories = ref<Category[]>([])
const submitting = ref(false)
const error = ref<string | null>(null)

// Poll state
const showPollOptions = ref(false)
const pollOptions = ref<string[]>(['', ''])
const pollClosesAt = ref<string>('')
const pollPublicVotes = ref(false)

const threadTypeOptions = [
  { value: 'discussion', label: 'Discusión', icon: 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z' },
  { value: 'question', label: 'Pregunta', icon: 'M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3c0 1.4 1.278 2.575 3.006 2.907.542.104.994.54.994 1.093m0 3c0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093' },
  { value: 'poll', label: 'Encuesta', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 00-2 2v12a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 012-2h2a2 2 0 012 2' },
  { value: 'article', label: 'Artículo', icon: 'M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v12a2 2 0 01-2 2zM9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z' },
] as const

const isPollType = computed(() => threadType.value === 'poll')

const threadTypeOptionsComputed = computed(() => threadTypeOptions.map(opt => ({
  ...opt,
  isActive: threadType.value === opt.value
})))

onMounted(async () => {
  try {
    const response = await categoryApi.list({ include_inactive: false })
    categories.value = response.data
    const requested = categories.value.find((category) => category.slug === route.query.category)
    categoryId.value = requested?.id ?? categories.value[0]?.id ?? null
    
    // Set forum_id from query if provided
    if (route.query.forum) {
      forumId.value = route.query.forum as string
    }
  } catch (err) {
    console.error('Error loading categories:', err)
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
  if (!title.value.trim() || !content.value.trim() || !categoryId.value) {
    error.value = 'Completá todos los campos'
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
      category_id: categoryId.value,
      thread_type: threadType.value,
    }
    if (forumId.value) {
      payload.forum_id = forumId.value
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
            <svg class="h-6 w-6" :class="opt.isActive ? 'text-primary' : 'text-tx-muted'" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="opt.icon" />
            </svg>
            <span class="text-sm font-medium" :class="opt.isActive ? 'text-primary' : 'text-tx'">{{ opt.label }}</span>
          </button>
        </div>
      </div>

      <div>
        <label for="category" class="label">Categoría</label>
        <select id="category" v-model="categoryId" required class="input">
          <option value="" disabled>Elegí una categoría</option>
          <option v-for="category in categories" :key="category.id" :value="category.id">{{ category.name }}</option>
        </select>
      </div>

      <div>
        <label for="title" class="label">Título</label>
        <input id="title" v-model="title" type="text" required maxlength="200" class="input" placeholder="Un título descriptivo" />
        <p class="mt-1 text-xs text-tx-muted">Máximo 200 caracteres. Cuanto más específico, mejores respuestas.</p>
      </div>

      <div>
        <label for="content" class="label">Contenido</label>
        <MentionsAutocomplete v-model="content" :placeholder="'Contá tu pregunta o tema con detalle. Se acepta Markdown. Usá @ para mencionar usuarios.'" />
        <p class="mt-1 text-xs text-tx-muted">
          Podés usar
          <a href="https://www.markdownguide.org/basic-syntax/" target="_blank" rel="noopener noreferrer" class="font-medium text-primary hover:underline">Markdown</a>
          para formatear el texto.
        </p>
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
            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <button type="button" class="btn-secondary text-sm" @click="addPollOption" :disabled="pollOptions.length >= 10">
          <svg class="h-4 w-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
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
        <svg class="h-6 w-6 text-tx-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 012-2h2a2 2 0 012 2v2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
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
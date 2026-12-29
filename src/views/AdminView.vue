<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch, Teleport } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { categoryApi, forumApi, reportApi, threadApi, userApi, moderationApi } from '@/api/endpoints'
import { useAuthStore } from '@/stores/auth'
import { formatDate } from '@/utils/date'
import type {
  AdminUser,
  CategoryWithStats,
  Forum,
  PaginatedResponse,
  ReportWithContext,
  ThreadWithDetails,
  ModerationLogWithContext,
  ModerationLogListParams,
  UserNoteWithContext,
  CreateUserNoteRequest,
  UpdateUserNoteRequest,
  BanUserRequest,
  UnbanUserRequest,
  ModerationAction,
  ModerationStats,
} from '@/types'

const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()

const isAdmin = computed(() => authStore.isAdmin)
const isModerator = computed(() => authStore.isModerator)

const tabs = ['categories', 'users', 'content', 'reports', 'moderation'] as const
type Tab = (typeof tabs)[number]
const labels: Record<Tab, string> = {
  categories: 'Categorías',
  users: 'Usuarios',
  content: 'Contenido',
  reports: 'Reportes',
  moderation: 'Moderación',
}

const activeTab = computed<Tab>(() => {
  const tab = route.query.tab as Tab
  return tabs.includes(tab) ? tab : 'categories'
})

const error = ref<string | null>(null)
const notice = ref<string | null>(null)

const report = (e: unknown, fallback: string) => {
  const err = e as { response?: { data?: { error?: string } } }
  error.value = err.response?.data?.error || fallback
  notice.value = null
}

const ok = (message: string) => {
  notice.value = message
  error.value = null
}

const clampPage = (page: number, totalPages: number) =>
  totalPages > 0 && page > totalPages ? totalPages : page

// Categorías
const categories = ref<CategoryWithStats[]>([])
const categoriesLoading = ref(false)
const newCategory = reactive({ name: '', slug: '', description: '' })
const savingCategory = ref(false)

// Foros (por categoría seleccionada)
const selectedCategoryForForums = ref<string | null>(null)
const forums = ref<Forum[]>([])
const forumsLoading = ref(false)
const newForum = reactive({ category_id: '', name: '', slug: '', description: '', icon: '', color: '', sort_order: 0 })
const savingForum = ref(false)
const editingForum = ref<Forum | null>(null)

const loadCategories = async () => {
  categoriesLoading.value = true
  error.value = null
  notice.value = null
  try {
    const res = await categoryApi.list({ with_stats: true, include_inactive: true })
    categories.value = res.data as CategoryWithStats[]
  } catch (e) {
    categories.value = []
    report(e, 'No se pudieron cargar las categorías.')
  } finally {
    categoriesLoading.value = false
  }
}

const createCategory = async () => {
  savingCategory.value = true
  try {
    await categoryApi.create({
      name: newCategory.name,
      slug: newCategory.slug,
      description: newCategory.description || undefined,
    })
    newCategory.name = ''
    newCategory.slug = ''
    newCategory.description = ''
    await loadCategories()
    ok('Categoría creada.')
  } catch (e) {
    report(e, 'No se pudo crear la categoría.')
  } finally {
    savingCategory.value = false
  }
}

const toggleCategory = async (category: CategoryWithStats) => {
  try {
    await categoryApi.update(category.id, { is_active: !category.is_active })
    await loadCategories()
    ok(category.is_active ? 'Categoría oculta.' : 'Categoría visible.')
  } catch (e) {
    report(e, 'No se pudo actualizar la categoría.')
  }
}

const deleteCategory = async (category: CategoryWithStats) => {
  if (!confirm(`¿Eliminar la categoría «${category.name}» junto con sus hilos?`)) return
  try {
    await categoryApi.delete(category.id)
    await loadCategories()
    ok('Categoría eliminada.')
  } catch (e) {
    report(e, 'No se pudo eliminar la categoría.')
  }
}

// Foros
const loadForums = async () => {
  if (!selectedCategoryForForums.value) return
  forumsLoading.value = true
  try {
    const res = await forumApi.listByCategory(selectedCategoryForForums.value, { include_inactive: true })
    forums.value = res.data
  } catch (e) {
    forums.value = []
    report(e, 'No se pudieron cargar los foros.')
  } finally {
    forumsLoading.value = false
  }
}

const selectCategoryForForums = async (category: CategoryWithStats) => {
  selectedCategoryForForums.value = category.id
  await loadForums()
}

const createForum = async () => {
  if (!selectedCategoryForForums.value) return
  savingForum.value = true
  try {
    await forumApi.create(selectedCategoryForForums.value, {
      name: newForum.name,
      slug: newForum.slug,
      description: newForum.description || undefined,
      icon: newForum.icon || undefined,
      color: newForum.color || undefined,
      sort_order: newForum.sort_order,
    })
    newForum.name = ''
    newForum.slug = ''
    newForum.description = ''
    newForum.icon = ''
    newForum.color = ''
    newForum.sort_order = 0
    await loadForums()
    ok('Foro creado.')
  } catch (e) {
    report(e, 'No se pudo crear el foro.')
  } finally {
    savingForum.value = false
  }
}

const startEditForum = (forum: Forum) => {
  editingForum.value = forum
}

const saveForum = async () => {
  if (!editingForum.value) return
  savingForum.value = true
  try {
    await forumApi.update(editingForum.value.id, {
      name: editingForum.value.name,
      description: editingForum.value.description || undefined,
      icon: editingForum.value.icon || undefined,
      color: editingForum.value.color || undefined,
      sort_order: editingForum.value.sort_order,
      is_active: editingForum.value.is_active,
    })
    editingForum.value = null
    await loadForums()
    ok('Foro actualizado.')
  } catch (e) {
    report(e, 'No se pudo actualizar el foro.')
  } finally {
    savingForum.value = false
  }
}

const cancelEditForum = () => {
  editingForum.value = null
}

const toggleForum = async (forum: Forum) => {
  try {
    await forumApi.update(forum.id, { is_active: !forum.is_active })
    await loadForums()
    ok(forum.is_active ? 'Foro oculto.' : 'Foro visible.')
  } catch (e) {
    report(e, 'No se pudo actualizar el foro.')
  }
}

const deleteForum = async (forum: Forum) => {
  if (!confirm(`¿Eliminar el foro «${forum.name}» junto con sus hilos?`)) return
  try {
    await forumApi.delete(forum.id)
    await loadForums()
    ok('Foro eliminado.')
  } catch (e) {
    report(e, 'No se pudo eliminar el foro.')
  }
}

// Usuarios
const users = ref<PaginatedResponse<AdminUser> | null>(null)
const usersLoading = ref(false)
const roleDrafts = reactive<Record<string, AdminUser['role']>>({})
const userFilters = reactive<{ role: string; is_active: string; page: number }>({
  role: '',
  is_active: '',
  page: 1,
})

const loadUsers = async () => {
  usersLoading.value = true
  error.value = null
  notice.value = null
  try {
    const params: Record<string, unknown> = { page: userFilters.page }
    if (userFilters.role) params.role = userFilters.role
    if (userFilters.is_active !== '') params.is_active = userFilters.is_active === 'true'
    const res = await userApi.list(params)
    const clamped = clampPage(userFilters.page, res.total_pages)
    if (clamped !== userFilters.page) {
      userFilters.page = clamped
      return loadUsers()
    }
    users.value = res
    for (const user of res.data) roleDrafts[user.id] = user.role
  } catch (e) {
    users.value = null
    report(e, 'No se pudieron cargar los usuarios.')
  } finally {
    usersLoading.value = false
  }
}

const saveRole = async (user: AdminUser) => {
  const role = roleDrafts[user.id]
  if (role === user.role) return
  if (role === 'admin' && !confirm(`¿Dar permisos de administrador a ${user.username}?`)) {
    roleDrafts[user.id] = user.role
    return
  }
  try {
    await userApi.update(user.id, { role })
    await loadUsers()
    ok(`Rol de ${user.username} actualizado.`)
  } catch (e) {
    roleDrafts[user.id] = user.role
    report(e, 'No se pudo cambiar el rol.')
  }
}

const toggleActive = async (user: AdminUser) => {
  if (user.is_active && !confirm(`¿Desactivar la cuenta de ${user.username}?`)) return
  try {
    await userApi.update(user.id, { is_active: !user.is_active })
    await loadUsers()
    ok(user.is_active ? `${user.username} desactivado.` : `${user.username} reactivado.`)
  } catch (e) {
    report(e, 'No se pudo cambiar el estado de la cuenta.')
  }
}

watch(() => [userFilters.role, userFilters.is_active], () => {
  userFilters.page = 1
  loadUsers()
})

// Contenido
const threads = ref<PaginatedResponse<ThreadWithDetails> | null>(null)
const threadsLoading = ref(false)
const threadPage = ref(1)

const loadThreads = async () => {
  threadsLoading.value = true
  error.value = null
  notice.value = null
  try {
    const res = await threadApi.list({ page: threadPage.value, per_page: 20, sort: 'newest' })
    const clamped = clampPage(threadPage.value, res.total_pages)
    if (clamped !== threadPage.value) {
      threadPage.value = clamped
      return loadThreads()
    }
    threads.value = res
  } catch (e) {
    threads.value = null
    report(e, 'No se pudo cargar el contenido.')
  } finally {
    threadsLoading.value = false
  }
}

const moderateThread = async (thread: ThreadWithDetails, data: { is_pinned?: boolean; is_locked?: boolean }) => {
  try {
    await threadApi.update(thread.id, data)
    await loadThreads()
    ok('Hilo actualizado.')
  } catch (e) {
    report(e, 'No se pudo moderar el hilo.')
  }
}

const deleteThread = async (thread: ThreadWithDetails) => {
  if (!confirm(`¿Eliminar el hilo «${thread.title}» con todas sus respuestas?`)) return
  try {
    await threadApi.delete(thread.id)
    await loadThreads()
    ok('Hilo eliminado.')
  } catch (e) {
    report(e, 'No se pudo eliminar el hilo.')
  }
}

// Reportes
const reports = ref<PaginatedResponse<ReportWithContext> | null>(null)
const reportsLoading = ref(false)
const reportStatus = ref<'pending' | 'resolved'>('pending')
const reportPage = ref(1)
const reportNotes = reactive<Record<string, string>>({})
const resolvingId = ref<string | null>(null)

const loadReports = async () => {
  reportsLoading.value = true
  error.value = null
  notice.value = null
  try {
    const res = await reportApi.list({
      status: reportStatus.value,
      page: reportPage.value,
      per_page: 20,
    })
    const clamped = clampPage(reportPage.value, res.total_pages)
    if (clamped !== reportPage.value) {
      reportPage.value = clamped
      return loadReports()
    }
    reports.value = res
  } catch (e) {
    reports.value = null
    report(e, 'No se pudieron cargar los reportes.')
  } finally {
    reportsLoading.value = false
  }
}

const resolveReport = async (item: ReportWithContext) => {
  resolvingId.value = item.id
  try {
    await reportApi.resolve(item.id, { resolution_note: reportNotes[item.id] || undefined })
    await loadReports()
    ok('Reporte resuelto.')
  } catch (e) {
    report(e, 'No se pudo resolver el reporte.')
  } finally {
    resolvingId.value = null
  }
}

watch(reportStatus, () => {
  reportPage.value = 1
  loadReports()
})

// Moderation
const moderationLogs = ref<PaginatedResponse<ModerationLogWithContext> | null>(null)
const moderationLogsLoading = ref(false)
const moderationLogFilters = ref<ModerationLogListParams>({
  page: 1,
  per_page: 20,
})
const moderationStats = ref<ModerationStats | null>(null)

const loadModerationLogs = async () => {
  moderationLogsLoading.value = true
  error.value = null
  notice.value = null
  try {
    const res = await moderationApi.getModerationLogs(moderationLogFilters.value)
    const clamped = clampPage(moderationLogFilters.value.page!, res.total_pages)
    if (clamped !== moderationLogFilters.value.page) {
      moderationLogFilters.value.page = clamped
      return loadModerationLogs()
    }
    moderationLogs.value = res
    if (!moderationStats.value) {
      try {
        const statsRes = await moderationApi.getModerationStats()
        moderationStats.value = statsRes
      } catch {
        // Ignore stats error
      }
    }
  } catch (e) {
    moderationLogs.value = null
    report(e, 'No se pudieron cargar los logs de moderación.')
  } finally {
    moderationLogsLoading.value = false
  }
}

const moderationActionLabels: Record<ModerationAction, string> = {
  user_ban: 'Banear usuario',
  user_unban: 'Desbanear usuario',
  user_suspend: 'Suspender usuario',
  user_unsuspend: 'Levantar suspensión',
  thread_lock: 'Cerrar hilo',
  thread_unlock: 'Reabrir hilo',
  thread_pin: 'Fijar hilo',
  thread_unpin: 'Desfijar hilo',
  thread_delete: 'Eliminar hilo',
  post_delete: 'Eliminar mensaje',
  post_mark_solution: 'Marcar solución',
  post_unmark_solution: 'Desmarcar solución',
  report_resolve: 'Resolver reporte',
  report_dismiss: 'Descartar reporte',
  category_create: 'Crear categoría',
  category_update: 'Actualizar categoría',
  category_delete: 'Eliminar categoría',
  user_note_add: 'Añadir nota de usuario',
  user_note_update: 'Actualizar nota de usuario',
  user_note_delete: 'Eliminar nota de usuario',
}

const getModerationActionLabel = (action: ModerationAction) => moderationActionLabels[action] || action

// Moderation Queue
const moderationQueue = ref<any[]>([])
const moderationQueueLoading = ref(false)
const moderationQueuePage = ref(1)
const moderationQueuePerPage = ref(20)

const loadModerationQueue = async () => {
  moderationQueueLoading.value = true
  error.value = null
  notice.value = null
  try {
    const res = await moderationApi.getModerationQueue({
      page: moderationQueuePage.value,
      per_page: moderationQueuePerPage.value,
    })
    moderationQueue.value = res.data || []
    moderationQueuePage.value = res.page || 1
  } catch (e) {
    moderationQueue.value = []
    report(e, 'No se pudieron cargar la cola de moderación.')
  } finally {
    moderationQueueLoading.value = false
  }
}

const approveQueuePost = async (postId: string) => {
  try {
    await moderationApi.approveModerationPost(postId)
    ok('Post aprobado.')
    await loadModerationQueue()
  } catch (e) {
    report(e, 'No se pudo aprobar el post.')
  }
}

const denyQueuePost = async (postId: string, reason: string) => {
  try {
    await moderationApi.denyModerationPost(postId, { reason })
    ok('Post denegado.')
    await loadModerationQueue()
  } catch (e) {
    report(e, 'No se pudo denegar el post.')
  }
}

const moderationQueueActionLabels: Record<string, string> = {
  approve: 'Aprobar',
  deny: 'Denegar',
  view: 'Ver',
}

const getModerationQueueActionLabel = (action: string) => moderationQueueActionLabels[action] || action

// User Notes
const userNotesMap = ref<Record<string, UserNoteWithContext[]>>({})
const userNotesLoading = ref<Record<string, boolean>>({})
const newNoteContent = ref<Record<string, string>>({})
const editingNoteId = ref<string | null>(null)
const editingNoteContent = ref('')

const loadUserNotes = async (userId: string) => {
  userNotesLoading.value[userId] = true
  try {
    const res = await moderationApi.getUserNotes(userId)
    userNotesMap.value[userId] = res
  } catch (e) {
    userNotesMap.value[userId] = []
    console.error('Error loading user notes:', e)
  } finally {
    userNotesLoading.value[userId] = false
  }
}

const createUserNote = async (userId: string) => {
  const content = newNoteContent.value[userId]?.trim()
  if (!content) return
  try {
    await moderationApi.createUserNote(userId, { note: content, is_private: true })
    newNoteContent.value[userId] = ''
    await loadUserNotes(userId)
    ok('Nota creada.')
  } catch (e) {
    report(e, 'No se pudo crear la nota.')
  }
}

const startEditNote = (note: UserNoteWithContext) => {
  editingNoteId.value = note.id
  editingNoteContent.value = note.note
}

const saveEditNote = async (note: UserNoteWithContext) => {
  if (!editingNoteContent.value.trim()) return
  try {
    await moderationApi.updateUserNote(note.id, { note: editingNoteContent.value.trim() })
    editingNoteId.value = null
    editingNoteContent.value = ''
    await loadUserNotes(note.user_id)
    ok('Nota actualizada.')
  } catch (e) {
    report(e, 'No se pudo actualizar la nota.')
  }
}

const cancelEditNote = () => {
  editingNoteId.value = null
  editingNoteContent.value = ''
}

const deleteUserNote = async (note: UserNoteWithContext) => {
  if (!confirm('¿Eliminar esta nota?')) return
  try {
    await moderationApi.deleteUserNote(note.id)
    await loadUserNotes(note.user_id)
    ok('Nota eliminada.')
  } catch (e) {
    report(e, 'No se pudo eliminar la nota.')
  }
}

// Ban/Suspend user
const banUserModal = ref<{ user: AdminUser | null; type: 'ban' | 'suspend' }>({ user: null, type: 'ban' })
const banForm = ref({ reason: '', duration_days: 7, permanent: false })
const banning = ref(false)

const openBanModal = (user: AdminUser, type: 'ban' | 'suspend') => {
  banUserModal.value = { user, type }
  banForm.value.reason = ''
  banForm.value.duration_days = type === 'suspend' ? 7 : 0
  banForm.value.permanent = type === 'ban'
}

const closeBanModal = () => {
  banUserModal.value = { user: null, type: 'ban' }
}

const submitBan = async () => {
  const { user, type } = banUserModal.value
  if (!user || !banForm.value.reason.trim()) return
  banning.value = true
  try {
    if (type === 'ban') {
      await moderationApi.banUser(user.id, {
        reason: banForm.value.reason.trim(),
        duration_days: banForm.value.permanent ? undefined : banForm.value.duration_days,
        permanent: banForm.value.permanent,
      })
      ok(banForm.value.permanent ? 'Usuario baneado permanentemente.' : 'Usuario suspendido.')
    } else {
      await moderationApi.banUser(user.id, {
        reason: banForm.value.reason.trim(),
        duration_days: banForm.value.duration_days,
        permanent: false,
      })
      ok('Usuario suspendido.')
    }
    closeBanModal()
    await loadUsers()
    await loadModerationLogs()
  } catch (e) {
    report(e, 'No se pudo banear/suspender al usuario.')
  } finally {
    banning.value = false
  }
}

const unbanUser = async (user: AdminUser) => {
  const reason = prompt('Razón para desbanear/levantar suspensión (opcional):')
  if (reason === null) return // User cancelled
  try {
    await moderationApi.unbanUser(user.id, { reason: reason || undefined })
    ok('Usuario desbaneado / suspensión levantada.')
    await loadUsers()
    await loadModerationLogs()
  } catch (e) {
    report(e, 'No se pudo desbanear al usuario.')
  }
}

const loadActiveTab = () => {
  // Reset forum selection when leaving categories tab
  if (activeTab.value !== 'categories') {
    selectedCategoryForForums.value = null
    forums.value = []
  }
  if (activeTab.value === 'categories') loadCategories()
  else if (activeTab.value === 'users') loadUsers()
  else if (activeTab.value === 'content') loadThreads()
  else if (activeTab.value === 'reports') loadReports()
  else if (activeTab.value === 'moderation') loadModerationLogs()
}

watch(activeTab, loadActiveTab)

watch(() => [moderationLogFilters.value.moderator_id, moderationLogFilters.value.target_user_id, moderationLogFilters.value.action, moderationLogFilters.value.date_from, moderationLogFilters.value.date_to], () => {
  moderationLogFilters.value.page = 1
  loadModerationLogs()
})

onMounted(() => {
  if (!authStore.isModerator) {
    router.replace({ name: 'forum' })
    return
  }
  loadActiveTab()
})
</script>

<template>
  <div class="mx-auto max-w-5xl space-y-6">
    <header>
      <h1 class="text-2xl font-bold tracking-tight text-tx">Administración</h1>
      <p class="mt-1 text-sm text-tx-muted">
        Categorías, cuentas, contenido y reportes del foro.
      </p>
    </header>

    <p v-if="error" class="card border-danger/40 px-5 py-3 text-sm text-danger" role="alert">{{ error }}</p>
    <p v-if="notice" class="card border-success/40 px-5 py-3 text-sm text-success" role="status">{{ notice }}</p>

    <section class="card overflow-hidden">
      <nav class="flex overflow-x-auto border-b border-line" aria-label="Secciones de administración">
        <RouterLink
          v-for="tab in tabs"
          :key="tab"
          v-slot="{ href, navigate }"
          :to="{ name: 'admin', query: { tab } }"
          custom
        >
          <a
            :href="href"
            class="nav-tab"
            :aria-current="activeTab === tab ? 'page' : undefined"
            @click="navigate"
          >
            {{ labels[tab] }}
          </a>
        </RouterLink>
      </nav>

      <!-- Categorías -->
      <div v-if="activeTab === 'categories'" class="space-y-5 px-5 py-5">
        <form v-if="authStore.isAdmin" class="grid gap-3 sm:grid-cols-4" @submit.prevent="createCategory">
          <input v-model="newCategory.name" class="input" placeholder="Nombre" aria-label="Nombre de la categoría" required />
          <input v-model="newCategory.slug" class="input" placeholder="slug" aria-label="Slug de la categoría" required />
          <input v-model="newCategory.description" class="input sm:col-span-2" placeholder="Descripción" aria-label="Descripción de la categoría" />
          <button type="submit" class="btn-primary sm:col-span-4 sm:justify-self-start" :disabled="savingCategory">
            {{ savingCategory ? 'Creando...' : 'Crear categoría' }}
          </button>
        </form>

        <p v-if="categoriesLoading" class="text-sm text-tx-muted">Cargando categorías...</p>
        <ul v-else class="divide-y divide-line">
          <li v-for="category in categories" :key="category.id" class="flex flex-wrap items-center gap-3 py-3">
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2">
                <span class="text-sm font-semibold text-tx">{{ category.name }}</span>
                <span class="badge" :class="category.is_active ? 'badge-success' : 'badge-warning'">
                  {{ category.is_active ? 'Activa' : 'Inactiva' }}
                </span>
              </div>
              <p class="text-xs text-tx-muted">/{{ category.slug }} · {{ category.thread_count }} hilos · {{ category.forums?.length ?? 0 }} foros</p>
            </div>
            <div v-if="authStore.isAdmin" class="flex gap-2">
              <button class="btn-secondary" @click="toggleCategory(category)">
                {{ category.is_active ? 'Ocultar' : 'Mostrar' }}
              </button>
              <button class="btn-secondary" @click="selectCategoryForForums(category)">
                {{ selectedCategoryForForums === category.id ? 'Ocultar foros' : 'Gestionar foros' }}
              </button>
              <button
                class="btn-danger"
                :aria-label="'Eliminar la categoría ' + category.name"
                @click="deleteCategory(category)"
              >
                Eliminar
              </button>
            </div>
          </li>
        </ul>

        <!-- Gestión de foros de la categoría seleccionada -->
        <div v-if="selectedCategoryForForums && authStore.isAdmin" class="card border-primary/30 p-4 space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-semibold text-tx">Foros de "{{ categories.find(c => c.id === selectedCategoryForForums)?.name }}"</h3>
            <button class="btn-secondary text-sm" @click="selectedCategoryForForums = null">Volver</button>
          </div>

          <form v-if="!editingForum" class="grid gap-3 sm:grid-cols-5" @submit.prevent="createForum">
            <input v-model="newForum.name" class="input" placeholder="Nombre" required />
            <input v-model="newForum.slug" class="input" placeholder="slug" required />
            <input v-model="newForum.description" class="input sm:col-span-2" placeholder="Descripción" />
            <input v-model="newForum.icon" class="input" placeholder="Icono (ej: chat, megaphone)" />
            <input v-model="newForum.color" class="input" placeholder="Color (ej: #3B82F6)" />
            <input v-model.number="newForum.sort_order" type="number" class="input" placeholder="Orden" />
            <button type="submit" class="btn-primary sm:col-span-5 sm:justify-self-start" :disabled="savingForum">
              {{ savingForum ? 'Creando...' : 'Crear foro' }}
            </button>
          </form>

          <form v-else class="grid gap-3 sm:grid-cols-5" @submit.prevent="saveForum">
            <input v-model="editingForum.name" class="input" placeholder="Nombre" required />
            <input v-model="editingForum.description" class="input sm:col-span-2" placeholder="Descripción" />
            <input v-model="editingForum.icon" class="input" placeholder="Icono" />
            <input v-model="editingForum.color" class="input" placeholder="Color" />
            <input v-model.number="editingForum.sort_order" type="number" class="input" placeholder="Orden" />
            <label class="flex items-center gap-2 text-sm">
              <input type="checkbox" v-model="editingForum.is_active" class="rounded border-line" />
              <span class="text-tx">Activo</span>
            </label>
            <div class="flex gap-2 sm:col-span-5 sm:justify-self-start">
              <button type="submit" class="btn-primary" :disabled="savingForum">
                {{ savingForum ? 'Guardando...' : 'Guardar' }}
              </button>
              <button type="button" class="btn-secondary" @click="cancelEditForum">Cancelar</button>
            </div>
          </form>

          <p v-if="forumsLoading" class="text-sm text-tx-muted">Cargando foros...</p>
          <ul v-else class="divide-y divide-line">
            <li v-for="forum in forums" :key="forum.id" class="flex flex-wrap items-center gap-3 py-3">
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2">
                  <span class="grid h-6 w-6 place-items-center rounded" :style="{ backgroundColor: forum.color + '20', color: forum.color }" v-if="forum.color">
                    {{ forum.icon || 'chat' }}
                  </span>
                  <span class="text-sm font-semibold text-tx">{{ forum.name }}</span>
                  <span class="badge" :class="forum.is_active ? 'badge-success' : 'badge-warning'">
                    {{ forum.is_active ? 'Activo' : 'Inactivo' }}
                  </span>
                </div>
                <p class="text-xs text-tx-muted">/{{ forum.slug }} · {{ forum.thread_count }} hilos · {{ forum.post_count }} mensajes</p>
              </div>
              <div class="flex gap-2">
                <button class="btn-secondary" @click="toggleForum(forum)">
                  {{ forum.is_active ? 'Ocultar' : 'Mostrar' }}
                </button>
                <button class="btn-secondary" @click="startEditForum(forum)">
                  {{ editingForum?.id === forum.id ? 'Cancelar edición' : 'Editar' }}
                </button>
                <button
                  class="btn-danger"
                  :aria-label="'Eliminar el foro ' + forum.name"
                  @click="deleteForum(forum)"
                >
                  Eliminar
                </button>
              </div>
            </li>
          </ul>
        </div>
      </div>

      <!-- Usuarios -->
      <div v-else-if="activeTab === 'users'" class="space-y-5 px-5 py-5">
        <div class="flex flex-wrap gap-2">
          <select v-model="userFilters.role" class="input max-w-40" aria-label="Filtrar por rol">
            <option value="">Todos los roles</option>
            <option value="user">Usuarios</option>
            <option value="moderator">Moderadores</option>
            <option value="admin">Administradores</option>
          </select>
          <select v-model="userFilters.is_active" class="input max-w-40" aria-label="Filtrar por estado">
            <option value="">Todos los estados</option>
            <option value="true">Activos</option>
            <option value="false">Inactivos</option>
          </select>
        </div>

        <p v-if="usersLoading" class="text-sm text-tx-muted">Cargando usuarios...</p>
        <ul v-else-if="users" class="divide-y divide-line">
          <li v-for="user in users.data" :key="user.id" class="flex flex-wrap items-center gap-3 py-3">
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-sm font-semibold text-tx">{{ user.username }}</span>
                <span class="badge" :class="user.is_active ? 'badge-success' : 'badge-warning'">
                  {{ user.is_active ? 'Activo' : 'Inactivo' }}
                </span>
                <span v-if="user.id === authStore.user?.id" class="badge badge-primary">Vos</span>
              </div>
              <p class="text-xs text-tx-muted">{{ user.email }} · desde {{ formatDate(user.created_at) }}</p>
            </div>

            <div v-if="authStore.isAdmin && user.id !== authStore.user?.id" class="flex flex-wrap gap-2">
              <select v-model="roleDrafts[user.id]" class="input max-w-36" :aria-label="'Rol de ' + user.username">
                <option value="user">Usuario</option>
                <option value="moderator">Moderador</option>
                <option value="admin">Administrador</option>
              </select>
              <button
                class="btn-secondary"
                :disabled="roleDrafts[user.id] === user.role"
                @click="saveRole(user)"
              >
                Guardar rol
              </button>
              <button
                class="btn-secondary"
                :aria-label="(user.is_active ? 'Desactivar a ' : 'Activar a ') + user.username"
                @click="toggleActive(user)"
              >
                {{ user.is_active ? 'Desactivar' : 'Activar' }}
              </button>
            </div>
            <span v-else class="text-xs capitalize text-tx-muted">{{ user.role }}</span>
          </li>
        </ul>

        <div v-if="users && users.total_pages > 1" class="flex items-center justify-center gap-2">
          <button class="btn-secondary" :disabled="userFilters.page === 1" @click="userFilters.page--; loadUsers()">Anterior</button>
          <span class="text-xs text-tx-muted">Página {{ users.page }} de {{ users.total_pages }}</span>
          <button class="btn-secondary" :disabled="userFilters.page >= users.total_pages" @click="userFilters.page++; loadUsers()">Siguiente</button>
        </div>
      </div>

      <!-- Contenido -->
      <div v-else-if="activeTab === 'content'" class="space-y-5 px-5 py-5">
        <p v-if="threadsLoading" class="text-sm text-tx-muted">Cargando contenido...</p>
        <ul v-else-if="threads" class="divide-y divide-line">
          <li v-for="thread in threads.data" :key="thread.id" class="flex flex-wrap items-center gap-3 py-3">
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <RouterLink
                  :to="{ name: 'thread', params: { categorySlug: thread.category_slug, threadSlug: thread.slug } }"
                  class="truncate text-sm font-semibold text-tx hover:text-primary"
                >
                  {{ thread.title }}
                </RouterLink>
                <span v-if="thread.is_pinned" class="badge badge-warning">Fijado</span>
                <span v-if="thread.is_locked" class="badge badge-danger">Cerrado</span>
              </div>
              <p class="text-xs text-tx-muted">
                {{ thread.category_name }} · {{ thread.author_username }} · {{ formatDate(thread.created_at) }}
              </p>
            </div>
            <div class="flex flex-wrap gap-2">
              <button class="btn-secondary" @click="moderateThread(thread, { is_pinned: !thread.is_pinned })">
                {{ thread.is_pinned ? 'Desfijar' : 'Fijar' }}
              </button>
              <button class="btn-secondary" @click="moderateThread(thread, { is_locked: !thread.is_locked })">
                {{ thread.is_locked ? 'Reabrir' : 'Cerrar' }}
              </button>
              <button
                class="btn-danger"
                :aria-label="'Eliminar el hilo ' + thread.title"
                @click="deleteThread(thread)"
              >
                Eliminar
              </button>
            </div>
          </li>
        </ul>

        <div v-if="threads && threads.total_pages > 1" class="flex items-center justify-center gap-2">
          <button class="btn-secondary" :disabled="threadPage === 1" @click="threadPage--; loadThreads()">Anterior</button>
          <span class="text-xs text-tx-muted">Página {{ threads.page }} de {{ threads.total_pages }}</span>
          <button class="btn-secondary" :disabled="threadPage >= threads.total_pages" @click="threadPage++; loadThreads()">Siguiente</button>
        </div>
      </div>

      <!-- Reportes -->
      <div v-else-if="activeTab === 'reports'" class="space-y-5 px-5 py-5">
        <div class="flex gap-2">
          <button
            class="btn-secondary"
            :class="reportStatus === 'pending' ? '!border-primary !text-primary' : ''"
            :aria-pressed="reportStatus === 'pending'"
            @click="reportStatus = 'pending'"
          >
            Pendientes
          </button>
          <button
            class="btn-secondary"
            :class="reportStatus === 'resolved' ? '!border-primary !text-primary' : ''"
            :aria-pressed="reportStatus === 'resolved'"
            @click="reportStatus = 'resolved'"
          >
            Resueltos
          </button>
        </div>

        <p v-if="reportsLoading" class="text-sm text-tx-muted">Cargando reportes...</p>
        <p v-else-if="reports && reports.data.length === 0" class="py-8 text-center text-sm text-tx-muted">
          No hay reportes {{ reportStatus === 'pending' ? 'pendientes' : 'resueltos' }}.
        </p>
        <ul v-else-if="reports" class="space-y-3">
          <li v-for="item in reports.data" :key="item.id" class="rounded-xl border border-line bg-veil px-4 py-3">
            <div class="flex flex-wrap items-center gap-2 text-xs text-tx-muted">
              <span class="badge" :class="item.target_type === 'thread' ? 'badge-primary' : 'badge-warning'">
                {{ item.target_type === 'thread' ? 'Hilo' : 'Mensaje' }}
              </span>
              <span>por <strong class="text-tx">{{ item.reporter_username }}</strong></span>
              <span>·</span>
              <span>{{ formatDate(item.created_at) }}</span>
            </div>

            <RouterLink
              :to="{ name: 'thread', params: { categorySlug: item.category_slug, threadSlug: item.thread_slug } }"
              class="mt-1 block truncate text-sm font-semibold text-tx hover:text-primary"
            >
              {{ item.thread_title }}
            </RouterLink>
            <p v-if="item.post_excerpt" class="mt-1 line-clamp-2 text-xs text-tx-muted">{{ item.post_excerpt }}</p>
            <p class="mt-2 text-sm text-tx">{{ item.reason }}</p>

            <div v-if="item.status === 'pending'" class="mt-3 flex flex-wrap gap-2">
              <input
                v-model="reportNotes[item.id]"
                class="input flex-1"
                maxlength="500"
                placeholder="Nota de resolución (opcional)"
                aria-label="Nota de resolución"
              />
              <button
                class="btn-primary"
                :disabled="resolvingId === item.id"
                :aria-label="'Resolver el reporte de ' + item.reporter_username"
                @click="resolveReport(item)"
              >
                {{ resolvingId === item.id ? 'Resolviendo...' : 'Resolver' }}
              </button>
            </div>
            <p v-else class="mt-2 text-xs text-tx-muted">
              Resuelto {{ formatDate(item.resolved_at || item.updated_at) }}
              <span v-if="item.resolution_note">· {{ item.resolution_note }}</span>
            </p>
          </li>
        </ul>

        <div v-if="reports && reports.total_pages > 1" class="flex items-center justify-center gap-2">
          <button class="btn-secondary" :disabled="reportPage === 1" @click="reportPage--; loadReports()">Anterior</button>
          <span class="text-xs text-tx-muted">Página {{ reports.page }} de {{ reports.total_pages }}</span>
          <button class="btn-secondary" :disabled="reportPage >= reports.total_pages" @click="reportPage++; loadReports()">Siguiente</button>
        </div>
      </div>

      <!-- Moderación -->
      <div v-else-if="activeTab === 'moderation'" class="space-y-5 px-5 py-5">
        <!-- Stats -->
        <div v-if="moderationStats" class="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-9">
          <div class="card p-3 lg:col-span-1">
            <p class="text-xs text-tx-muted">Baneos totales</p>
            <p class="text-xl font-bold text-tx">{{ moderationStats.total_bans }}</p>
          </div>
          <div class="card p-3 lg:col-span-1">
            <p class="text-xs text-tx-muted">Suspensiones totales</p>
            <p class="text-xl font-bold text-tx">{{ moderationStats.total_suspensions }}</p>
          </div>
          <div class="card p-3 sm:col-span-2 lg:col-span-1">
            <p class="text-xs text-tx-muted">Reportes resueltos</p>
            <p class="text-xl font-bold text-tx">{{ moderationStats.total_reports_resolved }}</p>
          </div>
          <div class="card p-3 sm:col-span-2 lg:col-span-1">
            <p class="text-xs text-tx-muted">Reportes pendientes</p>
            <p class="text-xl font-bold text-tx">{{ moderationStats.total_reports_pending }}</p>
          </div>
          <div class="card p-3 lg:col-span-1">
            <p class="text-xs text-tx-muted">Hilos cerrados</p>
            <p class="text-xl font-bold text-tx">{{ moderationStats.total_threads_locked }}</p>
          </div>
          <div class="card p-3 lg:col-span-1">
            <p class="text-xs text-tx-muted">Mensajes eliminados</p>
            <p class="text-xl font-bold text-tx">{{ moderationStats.total_posts_deleted }}</p>
          </div>
          <div class="card p-3 lg:col-span-1">
            <p class="text-xs text-tx-muted">Acciones hoy</p>
            <p class="text-xl font-bold text-tx">{{ moderationStats.actions_today }}</p>
          </div>
          <div class="card p-3 lg:col-span-1">
            <p class="text-xs text-tx-muted">Esta semana</p>
            <p class="text-xl font-bold text-tx">{{ moderationStats.actions_this_week }}</p>
          </div>
          <div class="card p-3 lg:col-span-1">
            <p class="text-xs text-tx-muted">Este mes</p>
            <p class="text-xl font-bold text-tx">{{ moderationStats.actions_this_month }}</p>
          </div>
        </div>

        <!-- Filters -->
        <div class="card p-4 border-t border-line">
          <div class="flex flex-wrap gap-2">
            <select v-model="moderationLogFilters.moderator_id" class="input max-w-full sm:max-w-40" aria-label="Filtrar por moderador">
              <option value="">Todos los moderadores</option>
            </select>
            <select v-model="moderationLogFilters.target_user_id" class="input max-w-full sm:max-w-40" aria-label="Filtrar por usuario objetivo">
              <option value="">Todos los usuarios</option>
            </select>
            <select v-model="moderationLogFilters.action" class="input max-w-full sm:max-w-48" aria-label="Filtrar por acción">
              <option value="">Todas las acciones</option>
              <option v-for="act in Object.keys(moderationActionLabels)" :key="act" :value="act">{{ getModerationActionLabel(act as ModerationAction) }}</option>
            </select>
            <input v-model="moderationLogFilters.date_from" type="date" class="input max-w-full sm:max-w-40" aria-label="Desde fecha" />
            <input v-model="moderationLogFilters.date_to" type="date" class="input max-w-full sm:max-w-40" aria-label="Hasta fecha" />
          </div>
        </div>

        <!-- Logs -->
        <div class="card overflow-hidden">
          <p v-if="moderationLogsLoading" class="p-5 text-center text-sm text-tx-muted">Cargando logs de moderación...</p>

          <!-- Mobile card view -->
          <div v-else-if="moderationLogs" class="md:hidden space-y-3 p-4 divide-y divide-line">
            <div v-for="log in moderationLogs.data" :key="log.id" class="py-3">
              <div class="flex items-center gap-2 mb-2">
                <span class="badge" :class="log.action.startsWith('user_') ? 'badge-danger' : log.action.startsWith('thread_') ? 'badge-warning' : log.action.startsWith('post_') ? 'badge-primary' : log.action.startsWith('report_') ? 'badge-success' : 'badge-primary'">
                  {{ getModerationActionLabel(log.action) }}
                </span>
                <span class="text-xs text-tx-muted">{{ formatDate(log.created_at) }}</span>
              </div>
              <div class="grid gap-1 text-sm">
                <div><span class="font-medium text-tx-muted">Moderador:</span> <span class="text-tx">{{ log.moderator_username }}</span></div>
                <div v-if="log.target_username"><span class="font-medium text-tx-muted">Usuario:</span> <span class="text-tx">{{ log.target_username }}</span></div>
                <div v-if="log.target_thread_title"><span class="font-medium text-tx-muted">Hilo:</span> <span class="text-tx truncate">{{ log.target_thread_title }}</span></div>
                <div v-else-if="log.target_post_excerpt"><span class="font-medium text-tx-muted">Mensaje:</span> <span class="text-tx truncate">{{ log.target_post_excerpt }}</span></div>
                <div v-if="log.reason"><span class="font-medium text-tx-muted">Razón:</span> <span class="text-tx">{{ log.reason }}</span></div>
              </div>
            </div>
            <div v-if="moderationLogs.data.length === 0" class="py-8 text-center text-sm text-tx-muted">
              No hay logs de moderación.
            </div>
          </div>

          <!-- Desktop table view -->
          <div v-else class="hidden md:block overflow-x-auto">
            <table class="w-full text-sm">
              <thead class="bg-veil/50">
                <tr class="border-b border-line">
                  <th class="text-left px-4 py-2 text-xs uppercase text-tx-muted">Acción</th>
                  <th class="text-left px-4 py-2 text-xs uppercase text-tx-muted">Moderador</th>
                  <th class="text-left px-4 py-2 text-xs uppercase text-tx-muted">Usuario objetivo</th>
                  <th class="text-left px-4 py-2 text-xs uppercase text-tx-muted">Objetivo</th>
                  <th class="text-left px-4 py-2 text-xs uppercase text-tx-muted">Razón</th>
                  <th class="text-left px-4 py-2 text-xs uppercase text-tx-muted">Fecha</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-line">
                <tr v-for="log in moderationLogs!.data" :key="log.id" class="hover:bg-veil/30">
                  <td class="px-4 py-2">
                    <span class="badge" :class="log.action.startsWith('user_') ? 'badge-danger' : log.action.startsWith('thread_') ? 'badge-warning' : log.action.startsWith('post_') ? 'badge-primary' : log.action.startsWith('report_') ? 'badge-success' : 'badge-primary'">
                      {{ getModerationActionLabel(log.action) }}
                    </span>
                  </td>
                  <td class="px-4 py-2 font-medium text-tx">{{ log.moderator_username }}</td>
                  <td class="px-4 py-2">{{ log.target_username || '—' }}</td>
                  <td class="px-4 py-2 text-xs text-tx-muted">
                    <span v-if="log.target_thread_title">Hilo: {{ log.target_thread_title }}</span>
                    <span v-else-if="log.target_post_excerpt">Mensaje: {{ log.target_post_excerpt }}</span>
                    <span v-else>—</span>
                  </td>
                  <td class="px-4 py-2 text-xs text-tx-muted max-w-xs truncate">{{ log.reason || '—' }}</td>
                  <td class="px-4 py-2 text-xs text-tx-muted">{{ formatDate(log.created_at) }}</td>
                </tr>
              </tbody>
            </table>
            <div v-if="moderationLogs!.data.length === 0" class="p-5 text-center text-sm text-tx-muted">
              No hay logs de moderación.
            </div>
          </div>
          <div v-if="moderationLogs && moderationLogs.total_pages > 1" class="flex flex-wrap items-center justify-center gap-2 p-4 border-t border-line">
            <button class="btn-secondary" :disabled="(moderationLogFilters.page ?? 1) === 1" @click="moderationLogFilters.page = (moderationLogFilters.page ?? 1) - 1; loadModerationLogs()">Anterior</button>
            <span class="text-xs text-tx-muted">Página {{ moderationLogs!.page }} de {{ moderationLogs!.total_pages }}</span>
            <button class="btn-secondary" :disabled="(moderationLogFilters.page ?? 1) >= moderationLogs!.total_pages" @click="moderationLogFilters.page = (moderationLogFilters.page ?? 1) + 1; loadModerationLogs()">Siguiente</button>
          </div>
        </div>

        <!-- User Notes (admin only) -->
        <div v-if="isAdmin" class="space-y-5 pt-5 border-t border-line">
          <h3 class="text-lg font-semibold text-tx">Notas de moderador</h3>
          <div v-if="users && users.data.length > 0" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div v-for="user in users.data" :key="user.id" class="card p-4">
              <div class="flex items-center gap-2 mb-3">
                <span class="font-medium text-tx">{{ user.username }}</span>
                <span class="badge" :class="user.is_active ? 'badge-success' : 'badge-warning'">
                  {{ user.is_active ? 'Activo' : 'Inactivo' }}
                </span>
              </div>
              <div v-if="userNotesLoading[user.id]" class="text-xs text-tx-muted">Cargando...</div>
              <div v-else class="space-y-2">
                <p v-if="userNotesMap[user.id]?.length === 0" class="text-xs text-tx-muted">Sin notas.</p>
                <ul v-else class="space-y-2 max-h-40 overflow-y-auto">
                  <li v-for="note in userNotesMap[user.id]" :key="note.id" class="p-2 rounded bg-veil/50 border border-line">
                    <div class="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div class="flex-1 min-w-0">
                        <p class="text-xs text-tx">{{ note.note }}</p>
                        <p class="text-[10px] text-tx-muted">
                          por {{ note.moderator_username }} · {{ formatDate(note.created_at) }}
                          <span v-if="note.is_private" class="ml-1 badge badge-warning">Privada</span>
                        </p>
                      </div>
                      <div class="flex gap-1">
                        <button v-if="editingNoteId !== note.id" class="btn-secondary text-xs p-2 touch-target" @click="startEditNote(note)" aria-label="Editar nota">
                          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                        </button>
                        <button v-if="editingNoteId !== note.id" class="btn-danger text-xs p-2 touch-target" @click="deleteUserNote(note)" aria-label="Eliminar nota">
                          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                        <div v-else class="flex gap-1">
                          <button class="btn-primary text-xs p-2 touch-target" @click="saveEditNote(note)" aria-label="Guardar">
                            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>
                          </button>
                          <button class="btn-secondary text-xs p-2 touch-target" @click="cancelEditNote" aria-label="Cancelar">
                            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
                          </button>
                        </div>
                      </div>
                    </div>
                    <textarea v-if="editingNoteId === note.id" v-model="editingNoteContent" class="mt-2 input" maxlength="2000" rows="2" />
                  </li>
                </ul>
              </div>
              <div class="mt-3">
                <textarea v-model="newNoteContent[user.id]" class="input w-full mb-2" maxlength="2000" rows="2" placeholder="Nueva nota (privada)..." />
                <button class="btn-primary text-sm w-full touch-target" @click="createUserNote(user.id)" :disabled="!newNoteContent[user.id]?.trim()">Añadir nota</button>
              </div>
            </div>
          </div>
        </div>

        <!-- Ban/Suspend Modal -->
        <Teleport to="body">
          <div v-if="banUserModal.user" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 safe-top safe-bottom">
            <div class="card w-full max-w-md p-6 space-y-4">
              <h3 class="text-lg font-semibold text-tx">{{ banUserModal.type === 'ban' ? 'Banear usuario' : 'Suspender usuario' }}</h3>
              <p class="text-sm text-tx-muted">Usuario: <strong>{{ banUserModal.user.username }}</strong></p>
              <div>
                <label class="label">Razón <span class="text-danger">*</span></label>
                <textarea v-model="banForm.reason" class="input" maxlength="500" rows="3" placeholder="Motivo del baneo/suspensión..." required />
              </div>
              <div v-if="banUserModal.type === 'ban'">
                <label class="label flex items-center gap-2 cursor-pointer touch-target">
                  <input v-model="banForm.permanent" type="checkbox" class="checkbox" />
                  <span class="text-sm">Baneo permanente</span>
                </label>
                <div v-if="!banForm.permanent" class="mt-2">
                  <label class="label">Días de duración</label>
                  <input v-model.number="banForm.duration_days" type="number" min="1" max="3650" class="input" />
                </div>
              </div>
              <div v-else>
                <label class="label">Días de suspensión</label>
                <input v-model.number="banForm.duration_days" type="number" min="1" max="3650" class="input" />
              </div>
              <div class="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2">
                <button class="btn-secondary touch-target" @click="closeBanModal">Cancelar</button>
                <button class="btn-danger touch-target" @click="submitBan" :disabled="banning || !banForm.reason.trim()">
                  {{ banning ? 'Procesando...' : (banUserModal.type === 'ban' ? 'Banear' : 'Suspender') }}
                </button>
              </div>
            </div>
          </div>
        </Teleport>
      </div>
    </section>
  </div>
</template>

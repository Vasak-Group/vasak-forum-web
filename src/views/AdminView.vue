<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { categoryApi, reportApi, threadApi, userApi } from '@/api/endpoints'
import { useAuthStore } from '@/stores/auth'
import { formatDate } from '@/utils/date'
import type {
  AdminUser,
  CategoryWithStats,
  PaginatedResponse,
  ReportWithContext,
  ThreadWithDetails,
} from '@/types'

const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()

const tabs = ['categories', 'users', 'content', 'reports'] as const
type Tab = (typeof tabs)[number]
const labels: Record<Tab, string> = {
  categories: 'Categorías',
  users: 'Usuarios',
  content: 'Contenido',
  reports: 'Reportes',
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
    const res = await userApi.list({
      page: userFilters.page,
      role: (userFilters.role || undefined) as AdminUser['role'] | undefined,
      is_active: userFilters.is_active === '' ? undefined : userFilters.is_active === 'true',
    })
    const clamped = clampPage(userFilters.page, res.data.total_pages)
    if (clamped !== userFilters.page) {
      userFilters.page = clamped
      return loadUsers()
    }
    users.value = res.data
    for (const user of res.data.data) roleDrafts[user.id] = user.role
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
    const clamped = clampPage(threadPage.value, res.data.total_pages)
    if (clamped !== threadPage.value) {
      threadPage.value = clamped
      return loadThreads()
    }
    threads.value = res.data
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
    const clamped = clampPage(reportPage.value, res.data.total_pages)
    if (clamped !== reportPage.value) {
      reportPage.value = clamped
      return loadReports()
    }
    reports.value = res.data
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

const loadActiveTab = () => {
  if (activeTab.value === 'categories') loadCategories()
  else if (activeTab.value === 'users') loadUsers()
  else if (activeTab.value === 'content') loadThreads()
  else loadReports()
}

watch(activeTab, loadActiveTab)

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
              <p class="text-xs text-tx-muted">/{{ category.slug }} · {{ category.thread_count }} hilos</p>
            </div>
            <div v-if="authStore.isAdmin" class="flex gap-2">
              <button class="btn-secondary" @click="toggleCategory(category)">
                {{ category.is_active ? 'Ocultar' : 'Mostrar' }}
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
      <div v-else class="space-y-5 px-5 py-5">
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
    </section>
  </div>
</template>

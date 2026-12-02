import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createServer, type ViteDevServer } from 'vite'
import vue from '@vitejs/plugin-vue'
import { compileScript, compileTemplate, parse } from '@vue/compiler-sfc'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'

const root = resolve(import.meta.dir, '..')
const adminViewPath = resolve(root, 'src/views/AdminView.vue')
const threadViewPath = resolve(root, 'src/views/ThreadView.vue')

type Role = 'user' | 'moderator' | 'admin'
type User = { id: string; username: string; role: Role; is_active: boolean; email: string; created_at: string }
type Category = { id: string; name: string; slug: string; is_active: boolean; thread_count: number }
type Thread = {
  id: string
  title: string
  slug: string
  category_slug: string
  category_name: string
  author_username: string
  created_at: string
  is_pinned: boolean
  is_locked: boolean
}
type Report = {
  id: string
  target_type: 'thread' | 'post'
  thread_id: string
  thread_title: string
  thread_slug: string
  category_slug: string
  reporter_username: string
  created_at: string
  status: 'pending' | 'resolved'
  reason: string
  post_excerpt: string | null
}
type ApiCall = [string, ...unknown[]]
type TestState = {
  query: { tab?: string | string[] }
  params: Record<string, string>
  user: User | null
  calls: ApiCall[]
  replaced: unknown[]
  categories: Category[]
  users: User[]
  threads: Thread[]
  reports: Report[]
  totalPages: number
  failNext: string | null
}

const createState = (): TestState => ({
  query: {},
  params: {},
  user: null,
  calls: [],
  replaced: [],
  categories: [{ id: 'c1', name: 'General', slug: 'general', is_active: true, thread_count: 2 }],
  users: [
    { id: 'u1', username: 'yo', role: 'admin', is_active: true, email: 'a@b.c', created_at: '2026-01-01' },
    { id: 'u2', username: 'otro', role: 'user', is_active: true, email: 'o@b.c', created_at: '2026-01-01' },
  ],
  threads: [
    {
      id: 't1',
      title: 'Hilo',
      slug: 'hilo',
      category_slug: 'general',
      category_name: 'General',
      author_username: 'otro',
      created_at: '2026-01-01',
      is_pinned: false,
      is_locked: false,
    },
  ],
  reports: [
    {
      id: 'r1',
      target_type: 'post',
      thread_id: 't1',
      thread_title: 'Hilo',
      thread_slug: 'hilo',
      category_slug: 'general',
      reporter_username: 'otro',
      created_at: '2026-01-01',
      status: 'pending',
      reason: 'spam',
      post_excerpt: null,
    },
  ],
  totalPages: 1,
  failNext: null,
})

const state = createState()
;(globalThis as { __qaState?: TestState }).__qaState = state

const apiModule = `
const state = () => globalThis.__qaState
const page = (rows, params) => {
  const s = state()
  const failure = s.failNext
  s.failNext = null
  if (failure) throw { response: { data: { error: failure } } }
  return {
    data: {
      data: rows,
      page: params?.page || 1,
      per_page: params?.per_page || 20,
      total: rows.length,
      total_pages: s.totalPages,
    },
  }
}
export const categoryApi = {
  list: async () => ({ data: state().categories }),
  create: async (data) => { state().calls.push(['categoryApi.create', data]); return {} },
  update: async (id, data) => { state().calls.push(['categoryApi.update', id, data]); return {} },
  delete: async (id) => { state().calls.push(['categoryApi.delete', id]); return {} },
}
export const userApi = {
  list: async (params) => { state().calls.push(['userApi.list', params]); return page(state().users, params) },
  update: async (id, data) => { state().calls.push(['userApi.update', id, data]); return {} },
}
export const threadApi = {
  list: async (params) => { state().calls.push(['threadApi.list', params]); return page(state().threads, params) },
  getBySlug: async (categorySlug, threadSlug) => {
    state().calls.push(['threadApi.getBySlug', categorySlug, threadSlug])
    return { data: { ...state().threads[0], category_slug: categorySlug, slug: threadSlug } }
  },
  update: async (id, data) => { state().calls.push(['threadApi.update', id, data]); return {} },
  delete: async (id) => { state().calls.push(['threadApi.delete', id]); return {} },
}
export const postApi = {
  list: async (threadId, params) => {
    state().calls.push(['postApi.list', threadId, params])
    return page([], params)
  },
  create: async (threadId, data) => { state().calls.push(['postApi.create', threadId, data]); return {} },
  markSolution: async (id) => { state().calls.push(['postApi.markSolution', id]); return {} },
  unmarkSolution: async (id) => { state().calls.push(['postApi.unmarkSolution', id]); return {} },
  delete: async (id) => { state().calls.push(['postApi.delete', id]); return {} },
}
export const reportApi = {
  create: async (data) => {
    state().calls.push(['reportApi.create', data])
    const failure = state().failNext
    state().failNext = null
    if (failure) throw { response: { data: { error: failure } } }
    return {}
  },
  list: async (params) => {
    state().calls.push(['reportApi.list', params])
    const failure = state().failNext
    state().failNext = null
    if (failure) throw { response: { data: { error: failure } } }
    return { data: { data: state().reports, page: params?.page || 1, per_page: params?.per_page || 20, total: state().reports.length, total_pages: state().totalPages } }
  },
  resolve: async (id, data) => { state().calls.push(['reportApi.resolve', id, data]); return {} },
}
`

const authModule = `
import { computed, reactive } from 'vue'
const state = () => globalThis.__qaState
export function useAuthStore() {
  return reactive({
    get user() { return state().user },
    get isAuthenticated() { return !!state().user },
    isAdmin: computed(() => state().user?.role === 'admin'),
    isModerator: computed(() => state().user?.role === 'admin' || state().user?.role === 'moderator'),
  })
}
`

const compileView = (filename: string, id: string) => {
  const { descriptor, errors } = parse(readFileSync(filename, 'utf8'), { filename })
  if (errors.length) throw errors[0]
  const compiled = compileScript(descriptor, { id, inlineTemplate: false })
  const template = compileTemplate({
    source: descriptor.template!.content,
    filename,
    id,
    compilerOptions: { bindingMetadata: compiled.bindings },
  })
  if (template.errors.length) throw template.errors[0]
  const script = compiled.content.replace(
    'export default /*@__PURE__*/_defineComponent(',
    'const __component = /*@__PURE__*/_defineComponent('
  )
  return new Bun.Transpiler({ loader: 'ts', target: 'bun' }).transformSync(
    `${script}\n${template.code}\n__component.render = render\nexport default __component\n`
  )
}

let server: ViteDevServer
let adminView: { setup: (props: unknown, ctx: unknown) => Record<string, any> }
let threadView: { setup: (props: unknown, ctx: unknown) => Record<string, any> }
let admin: Record<string, any>
let thread: Record<string, any>

beforeAll(async () => {
  let adminModule: string | null = null
  try {
    adminModule = compileView(adminViewPath, 'qa-admin')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }
  const threadModule = compileView(threadViewPath, 'qa-thread')
  const virtualIds = ['api', 'auth', 'admin', 'thread'].map((name) => `virtual:qa-${name}.ts`)

  const plugin = {
    name: 'qa-forum-stubs',
    enforce: 'pre' as const,
    resolveId(id: string) {
      const aliases: Record<string, string> = {
        '@/api/endpoints': 'virtual:qa-api.ts',
        '@/stores/auth': 'virtual:qa-auth.ts',
      }
      if (id.endsWith('/src/api/endpoints') || id.endsWith('/src/api/endpoints.ts')) return '\0virtual:qa-api.ts'
      if (id.endsWith('/src/stores/auth') || id.endsWith('/src/stores/auth.ts')) return '\0virtual:qa-auth.ts'
      const target = aliases[id] || (virtualIds.includes(id) ? id : null)
      return target ? `\0${target}` : null
    },
    load(id: string) {
      const name = id.replace(/^.*__x00__/, '').replace(/^\0/, '')
      switch (name) {
        case 'virtual:qa-api.ts': return apiModule
        case 'virtual:qa-auth.ts': return authModule
        case 'virtual:qa-admin.ts': return adminModule
        case 'virtual:qa-thread.ts': return threadModule
      }
    },
  }

  server = await createServer({
    root,
    configFile: false,
    logLevel: 'silent',
    server: { middlewareMode: true },
    plugins: [plugin, vue()],
    resolve: { alias: { 'vue-router': resolve(root, 'tests/stubs/vue-router.ts'), '@': resolve(root, 'src') } },
  })
  if (adminModule) adminView = (await server.ssrLoadModule('virtual:qa-admin.ts')).default
  threadView = (await server.ssrLoadModule('virtual:qa-thread.ts')).default
})

afterAll(async () => {
  await server?.close()
})

const reset = (role: Role | null, tab?: string | string[]) => {
  if (!adminView) throw new Error('AdminView.vue no existe en la base: falta el panel de administración')
  Object.assign(state, createState())
  state.user = role ? { id: 'u1', username: 'yo', role, is_active: true, email: 'a@b.c', created_at: '2026-01-01' } : null
  if (tab !== undefined) state.query.tab = tab
  admin = adminView.setup({}, { emit() {}, attrs: {}, slots: {}, expose() {} })
}

const installThread = (role: Role) => {
  Object.assign(state, createState())
  state.user = { id: 'u1', username: 'yo', role, is_active: true, email: 'a@b.c', created_at: '2026-01-01' }
  state.params = { categorySlug: 'general', threadSlug: 'hilo' }
  thread = threadView.setup({}, { emit() {}, attrs: {}, slots: {}, expose() {} })
}

const renderAdmin = () => renderToString(createSSRApp({ ...adminView, setup: () => admin }))

describe('el panel de administración respeta pestañas, permisos y paginación', () => {
  test('la pestaña activa sale del query y las desconocidas caen en categorías', async () => {
    for (const tab of ['categories', 'users', 'content', 'reports']) {
      await reset('admin', tab)
      expect(admin.activeTab.value).toBe(tab)
    }
    await reset('admin', 'inventada')
    expect(admin.activeTab.value).toBe('categories')
    await reset('admin', undefined)
    expect(admin.activeTab.value).toBe('categories')
  })

  test('un moderador ve categorías y usuarios en modo lectura, sin acciones de admin', async () => {
    await reset('moderator', 'categories')
    await admin.loadActiveTab()
    const categoriesHtml = await renderAdmin()
    expect(categoriesHtml).not.toContain('Crear categoría')
    expect(categoriesHtml).not.toContain('Ocultar')
    expect(categoriesHtml).not.toContain('Eliminar')

    await reset('moderator', 'users')
    await admin.loadActiveTab()
    const usersHtml = await renderAdmin()
    expect(usersHtml).not.toContain('Guardar rol')
    expect(usersHtml).not.toContain('Desactivar')
    expect(usersHtml).not.toContain('Rol de otro')
  })

  test('un administrador no puede cambiar su propio rol ni su activación', async () => {
    await reset('admin', 'users')
    await admin.loadActiveTab()
    const html = await renderAdmin()
    expect(html).not.toContain('Rol de yo')
    expect(html).not.toContain('Desactivar a yo')
    expect(html).toContain('Rol de otro')
    expect(html).toContain('Desactivar a otro')
  })

  test('moderador y admin pueden moderar hilos y resolver reportes', async () => {
    for (const role of ['moderator', 'admin'] as Role[]) {
      await reset(role, 'content')
      await admin.loadActiveTab()
      const contentHtml = await renderAdmin()
      expect(contentHtml).toContain('Fijar')
      expect(contentHtml).toContain('Eliminar el hilo Hilo')

      await reset(role, 'reports')
      await admin.loadActiveTab()
      const reportsHtml = await renderAdmin()
      expect(reportsHtml).toContain('Resolver el reporte de otro')
    }
  })

  test('los reportes alternan entre pendientes y resueltos y reinician la página', async () => {
    await reset('moderator', 'reports')
    await admin.loadActiveTab()
    expect(state.calls).toEqual([['reportApi.list', { status: 'pending', page: 1, per_page: 20 }]])

    state.calls = []
    state.reports = []
    admin.reportStatus.value = 'resolved'
    await Promise.resolve()
    await Promise.resolve()
    expect(state.calls[0]).toEqual(['reportApi.list', { status: 'resolved', page: 1, per_page: 20 }])
    expect(admin.reportPage.value).toBe(1)
    const html = await renderAdmin()
    expect(html).toContain('No hay reportes resueltos.')
  })

  test('la paginación se limita a la última página y reemplaza las filas viejas', async () => {
    await reset('moderator', 'users')
    await admin.loadActiveTab()
    expect(admin.clampPage(4, 2)).toBe(2)
    expect(admin.clampPage(1, 0)).toBe(1)
    expect(admin.clampPage(3, 0)).toBe(3)

    state.calls = []
    state.totalPages = 2
    admin.userFilters.page = 4
    await admin.loadUsers()
    expect(state.calls).toEqual([
      ['userApi.list', { page: 4 }],
      ['userApi.list', { page: 2 }],
    ])
    expect(admin.userFilters.page).toBe(2)
    expect(admin.users.value.data.map((user: User) => user.username)).toEqual(['yo', 'otro'])
    expect(admin.error.value).toBeNull()
  })

  test('cambiar un filtro de usuarios vuelve a la primera página', async () => {
    await reset('admin', 'users')
    await admin.loadActiveTab()
    state.calls = []
    admin.userFilters.page = 3
    admin.userFilters.role = 'moderator'
    await Promise.resolve()
    await Promise.resolve()
    expect(state.calls).toEqual([
      ['userApi.list', { page: 1, role: 'moderator', is_active: undefined }],
    ])
    expect(admin.userFilters.page).toBe(1)
  })

  test('un error deja el mensaje y limpia el aviso y las filas', async () => {
    await reset('moderator', 'reports')
    state.failNext = 'Sin permiso'
    await admin.loadReports()
    expect(admin.error.value).toBe('Sin permiso')
    expect(admin.notice.value).toBeNull()
    expect(admin.reports.value).toBeNull()
    const html = await renderAdmin()
    expect(html).toContain('role="alert"')
    expect(html).toContain('Sin permiso')
  })
})

describe('el formulario de reportes valida el motivo y deja la respuesta junto al objetivo', () => {
  test('un motivo vacío o solo con espacios no se envía', async () => {
    await installThread('user')
    thread.openReport('thread', 't1')
    thread.reportReason.value = '   '
    await thread.submitReport()
    expect(state.calls).toEqual([])
    expect(thread.reportTarget.value).toEqual({ type: 'thread', id: 't1' })
  })

  test('el motivo se recorta y el éxito queda asociado al hilo reportado', async () => {
    await installThread('user')
    thread.openReport('thread', 't1')
    thread.reportReason.value = '  spam  '
    await thread.submitReport()
    expect(state.calls).toEqual([
      ['reportApi.create', { target_type: 'thread', target_id: 't1', reason: 'spam' }],
    ])
    expect(thread.reportFeedback.value).toEqual({
      type: 'thread',
      id: 't1',
      text: 'Reporte enviado. Gracias por avisar.',
      error: false,
    })
    expect(thread.reportTarget.value).toBeNull()
    expect(thread.reportReason.value).toBe('')
  })

  test('un error deja el mensaje de error y conserva el formulario del mensaje reportado', async () => {
    await installThread('user')
    thread.openReport('post', 'p1')
    thread.reportReason.value = 'abuso'
    state.failNext = 'Ya reportaste este mensaje'
    await thread.submitReport()
    expect(thread.reportFeedback.value).toEqual({
      type: 'post',
      id: 'p1',
      text: 'Ya reportaste este mensaje',
      error: true,
    })
    expect(thread.reportTarget.value).toEqual({ type: 'post', id: 'p1' })
    expect(thread.reportReason.value).toBe('abuso')
  })

  test('el textarea limita el motivo a 500 caracteres', () => {
    const source = readFileSync(threadViewPath, 'utf8')
    expect(source.match(/maxlength="500"/g)?.length).toBe(2)
    expect(source.match(/required/g)?.length).toBeGreaterThanOrEqual(2)
  })
})

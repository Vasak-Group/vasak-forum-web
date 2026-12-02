import { beforeAll, describe, expect, mock, test } from 'bun:test'
import { resolve } from 'node:path'

const root = resolve(import.meta.dir, '..')
const routerModulePath = resolve(root, 'src/router/index.ts')

type RouteRecord = { path: string; name?: string; meta?: Record<string, unknown> }
type Next = (target?: unknown) => void
type Guard = (to: { meta?: Record<string, unknown>; fullPath?: string }, from: unknown, next: Next) => Promise<void>

let guard: Guard
let routes: RouteRecord[] = []

const auth = {
  isAuthenticated: false,
  isModerator: false,
  initAuth: async () => {},
}

beforeAll(async () => {
  mock.module('vue-router', () => ({
    createWebHistory: () => ({}),
    createRouter: (options: { routes: RouteRecord[] }) => {
      routes = options.routes
      return {
        beforeEach: (fn: Guard) => {
          guard = fn
        },
      }
    },
  }))
  mock.module('@/stores/auth', () => ({ useAuthStore: () => auth }))
  await import(routerModulePath)
})

const goThroughGuard = async (to: { meta?: Record<string, unknown>; fullPath?: string }) => {
  const decisions: unknown[] = []
  await guard(to, {}, (target) => decisions.push(target))
  return decisions
}

describe('la ruta de administración queda detrás de la guarda de staff', () => {
  test('la ruta /admin existe, pide sesión y pide staff', () => {
    const adminRoute = routes.find((route) => route.path === '/admin')
    expect(adminRoute?.name).toBe('admin')
    expect(adminRoute?.meta).toEqual({ requiresAuth: true, requiresStaff: true })
  })

  test('sin sesión manda al login guardando a dónde quería ir', async () => {
    auth.isAuthenticated = false
    auth.isModerator = false
    const decisions = await goThroughGuard({
      meta: { requiresAuth: true, requiresStaff: true },
      fullPath: '/admin?tab=reports',
    })
    expect(decisions).toEqual([{ name: 'login', query: { redirect: '/admin?tab=reports' } }])
  })

  test('un usuario con sesión pero sin rol de staff vuelve al foro', async () => {
    auth.isAuthenticated = true
    auth.isModerator = false
    const decisions = await goThroughGuard({
      meta: { requiresAuth: true, requiresStaff: true },
      fullPath: '/admin',
    })
    expect(decisions).toEqual([{ name: 'forum' }])
  })

  test('un moderador o administrador entra sin desvío', async () => {
    auth.isAuthenticated = true
    auth.isModerator = true
    const decisions = await goThroughGuard({
      meta: { requiresAuth: true, requiresStaff: true },
      fullPath: '/admin',
    })
    expect(decisions).toEqual([undefined])
  })
})

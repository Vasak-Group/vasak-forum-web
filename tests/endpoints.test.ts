import { beforeEach, describe, expect, test } from 'bun:test'
import { resolve } from 'node:path'
import { mock } from 'bun:test'

const root = resolve(import.meta.dir, '..')
const clientPath = resolve(root, 'src/api/client.ts')
const endpointsPath = resolve(root, 'src/api/endpoints.ts')

type Call = { method: string; url: string; data?: unknown; params?: unknown }
const calls: Call[] = []

const client = {
  get: (url: string, config?: { params?: unknown }) => {
    calls.push({ method: 'get', url, params: config?.params })
    return Promise.resolve({ data: {} })
  },
  post: (url: string, data?: unknown) => {
    calls.push({ method: 'post', url, data })
    return Promise.resolve({ data: {} })
  },
  put: (url: string, data?: unknown) => {
    calls.push({ method: 'put', url, data })
    return Promise.resolve({ data: {} })
  },
  delete: (url: string) => {
    calls.push({ method: 'delete', url })
    return Promise.resolve({ data: {} })
  },
}

mock.module(clientPath, () => ({ default: client }))

const load = async () => import(endpointsPath)

beforeEach(() => {
  calls.length = 0
})

describe('las rutas de administración y reportes arman la petición correcta', () => {
  test('listar usuarios manda página, rol y estado como parámetros', async () => {
    const { userApi } = await load()
    await userApi.list({ page: 2, role: 'moderator', is_active: false })
    expect(calls).toEqual([
      { method: 'get', url: '/users', params: { page: 2, role: 'moderator', is_active: false } },
    ])
  })

  test('cambiar un usuario apunta a su id con el cuerpo exacto', async () => {
    const { userApi } = await load()
    await userApi.update('u2', { role: 'admin' })
    expect(calls).toEqual([{ method: 'put', url: '/users/u2', data: { role: 'admin' } }])
  })

  test('crear un reporte manda el tipo, el objetivo y el motivo', async () => {
    const { reportApi } = await load()
    await reportApi.create({ target_type: 'post', target_id: 'p1', reason: 'spam' })
    expect(calls).toEqual([
      {
        method: 'post',
        url: '/reports',
        data: { target_type: 'post', target_id: 'p1', reason: 'spam' },
      },
    ])
  })

  test('listar reportes filtra por estado y página', async () => {
    const { reportApi } = await load()
    await reportApi.list({ status: 'resolved', page: 3, per_page: 20 })
    expect(calls).toEqual([
      { method: 'get', url: '/reports', params: { status: 'resolved', page: 3, per_page: 20 } },
    ])
  })

  test('resolver un reporte usa la ruta del reporte y la nota', async () => {
    const { reportApi } = await load()
    await reportApi.resolve('r1', { resolution_note: 'revisado' })
    expect(calls).toEqual([
      { method: 'put', url: '/reports/r1/resolve', data: { resolution_note: 'revisado' } },
    ])
  })

  test('resolver sin nota manda un cuerpo vacío, no undefined', async () => {
    const { reportApi } = await load()
    await reportApi.resolve('r1')
    expect(calls).toEqual([{ method: 'put', url: '/reports/r1/resolve', data: {} }])
  })
})

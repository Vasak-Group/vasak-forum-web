import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(import.meta.dir, '..')
const clientPath = resolve(root, 'src/api/client.ts')
const endpointsPath = resolve(root, 'src/api/endpoints.ts')
const routerPath = resolve(root, 'src/router/index.ts')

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

beforeEach(() => {
  calls.length = 0
})

describe('endpoints de recursos arman las rutas correctas', () => {
  test('categorías, listado, detalle por slug y descarga', async () => {
    const { resourceApi } = await import(endpointsPath)
    await resourceApi.listCategories()
    await resourceApi.list({ category_id: 'cat-1', sort: 'top_rated', page: 2, per_page: 12 })
    await resourceApi.getBySlug('utilidades', 'mi-app')
    await resourceApi.trackDownload('res-1')

    expect(calls).toEqual([
      { method: 'get', url: '/resources/categories', params: undefined },
      {
        method: 'get',
        url: '/resources',
        params: { category_id: 'cat-1', sort: 'top_rated', page: 2, per_page: 12 },
      },
      { method: 'get', url: '/resources/by-slug/utilidades/mi-app', params: undefined },
      { method: 'post', url: '/resources/res-1/download', data: undefined },
    ])
  })

  test('versiones, etiquetas y reseñas', async () => {
    const { resourceApi } = await import(endpointsPath)
    await resourceApi.createVersion('res-1', { version_string: '2.0.0', changelog: 'Cambios' })
    await resourceApi.addTag('res-1', { name: 'rust' })
    await resourceApi.removeTag('res-1', 'tag-1')
    await resourceApi.addReview('res-1', { rating: 5, title: 'Excelente', content: 'Muy útil' })
    await resourceApi.deleteReview('res-1', 'rev-1')

    expect(calls).toEqual([
      {
        method: 'post',
        url: '/resources/res-1/versions',
        data: { version_string: '2.0.0', changelog: 'Cambios' },
      },
      { method: 'post', url: '/resources/res-1/tags', data: { name: 'rust' } },
      { method: 'delete', url: '/resources/res-1/tags/tag-1' },
      {
        method: 'post',
        url: '/resources/res-1/reviews',
        data: { rating: 5, title: 'Excelente', content: 'Muy útil' },
      },
      { method: 'delete', url: '/resources/res-1/reviews/rev-1' },
    ])
  })
})

describe('rutas de foro y recursos no colisionan', () => {
  test('forum-threads y thread tienen patrones distintos y /resources/create precede a /:categorySlug', () => {
    const source = readFileSync(routerPath, 'utf8')
    expect(source).toContain("path: '/forum/:categorySlug/f/:forumSlug'")
    expect(source).toContain("path: '/forum/:categorySlug/:threadSlug'")
    expect(source).toContain("import('@/views/ForumOrThreadView.vue')")

    const createIdx = source.indexOf("path: '/resources/create'")
    const catIdx = source.indexOf("path: '/resources/:categorySlug'")
    expect(createIdx).toBeGreaterThan(-1)
    expect(catIdx).toBeGreaterThan(createIdx)
  })
})

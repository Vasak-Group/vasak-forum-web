<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useRoute, useRouter } from 'vue-router'
import ForumIcon from '@/components/ForumIcon.vue'
import { categoryApi, forumApi } from '@/api/endpoints'
import { useAuthStore } from '@/stores/auth'
import { formatRelativeTime } from '@/utils/date'
import type { Category, Forum } from '@/types'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const category = ref<Category | null>(null)
const forums = ref<Forum[]>([])
const loading = ref(true)

const categorySlug = computed(() => route.params.categorySlug as string)

const loadCategory = async () => {
  try {
    const response = await categoryApi.list({ with_stats: true })
    category.value = (response.data as Category[]).find((c) => c.slug === categorySlug.value) ?? null
  } catch (err) {
    console.error('Error loading category:', err)
  }
}

const loadForums = async () => {
  if (!category.value) return
  loading.value = true
  try {
    const response = await forumApi.listByCategory(category.value.id, { include_inactive: false })
    forums.value = response.data
  } catch (err) {
    console.error('Error loading forums:', err)
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await loadCategory()
  await loadForums()
})

const createThread = () => {
  // Navigate to first forum or create thread in category
  const firstForum = forums.value[0]
  if (firstForum) {
    router.push({ name: 'forum-threads', params: { categorySlug: category.value!.slug, forumSlug: firstForum.slug } })
  }
}

const tint = (color: string | null) => `${color ?? '#4F46E5'}1a`
</script>

<template>
  <div class="space-y-6">
    <nav class="flex items-center gap-1.5 text-xs text-tx-muted" aria-label="Ruta de navegación">
      <RouterLink to="/forum" class="transition-colors hover:text-primary">Foro</RouterLink>
      <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
      </svg>
      <span class="text-tx">{{ category?.name ?? 'Categoría' }}</span>
    </nav>

    <section class="card overflow-hidden">
      <div class="flex flex-wrap items-center gap-4 border-b border-line px-5 py-4">
        <span
          class="grid h-12 w-12 shrink-0 place-items-center rounded-xl"
          :style="{ backgroundColor: tint(category?.color ?? null), color: category?.color ?? '#4F46E5' }"
        >
          <ForumIcon :name="category?.icon" />
        </span>
        <div class="min-w-0 flex-1">
          <h1 class="text-xl font-bold tracking-tight text-tx">{{ category?.name ?? 'Categoría' }}</h1>
          <p v-if="category?.description" class="mt-0.5 line-clamp-1 text-sm text-tx-muted">
            {{ category.description }}
          </p>
        </div>
        <RouterLink v-if="authStore.isAuthenticated && forums.length > 0" :to="{ name: 'forum-threads', params: { categorySlug: category?.slug, forumSlug: forums[0]?.slug } }" class="btn-primary gap-2">
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Nuevo hilo
        </RouterLink>
      </div>

      <div v-if="loading" class="divide-y divide-line">
        <div v-for="i in 5" :key="i" class="flex items-center gap-4 px-5 py-4">
          <div class="h-11 w-11 shrink-0 animate-pulse rounded-lg bg-veil-strong"></div>
          <div class="flex-1 space-y-2">
            <div class="h-4 w-1/3 animate-pulse rounded bg-veil-strong"></div>
            <div class="h-3 w-2/3 animate-pulse rounded bg-veil-strong"></div>
          </div>
        </div>
      </div>

      <div v-else>
        <ul v-if="forums.length > 0" class="divide-y divide-line">
          <li v-for="forum in forums" :key="forum.id">
            <RouterLink
              :to="{ name: 'forum-threads', params: { categorySlug: category?.slug, forumSlug: forum.slug } }"
              class="group grid grid-cols-[auto_minmax(0,1fr)_6rem_13rem] items-center gap-4 px-5 py-4 transition-colors hover:bg-veil touch-target"
            >
              <span
                class="grid h-11 w-11 shrink-0 place-items-center rounded-lg"
                :style="{ backgroundColor: tint(forum.color), color: forum.color ?? '#4F46E5' }"
              >
                <ForumIcon :name="forum.icon" />
              </span>

              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="truncate text-[15px] font-semibold text-tx transition-colors group-hover:text-primary">
                    {{ forum.name }}
                  </span>
                </div>
                <p v-if="forum.description" class="mt-0.5 line-clamp-1 text-sm text-tx-muted">
                  {{ forum.description }}
                </p>
                <div class="mt-2 flex flex-wrap items-center gap-2 text-xs text-tx-muted">
                  <span>{{ forum.thread_count }} hilos</span>
                  <span aria-hidden="true">·</span>
                  <span>{{ forum.post_count }} mensajes</span>
                </div>
              </div>

              <div class="hidden gap-4 text-xs text-tx-muted md:flex">
                <span class="flex flex-col items-center">
                  <span class="text-sm font-semibold leading-tight text-tx">{{ forum.thread_count }}</span>
                  <span class="text-[10px] text-tx-muted">hilos</span>
                </span>
                <span class="flex flex-col items-center">
                  <span class="text-sm font-semibold leading-tight text-tx">{{ forum.post_count }}</span>
                  <span class="text-[10px] text-tx-muted">mensajes</span>
                </span>
              </div>

              <div class="hidden min-w-0 text-xs text-tx-muted md:block">
                <span v-if="forum.last_post_at" class="block">
                  {{ formatRelativeTime(forum.last_post_at) }}
                </span>
                <span v-else>Sin mensajes</span>
              </div>
            </RouterLink>
          </li>
        </ul>

        <div v-if="!loading && forums.length === 0" class="px-5 py-12 text-center">
          <h3 class="text-sm font-medium text-tx">No hay foros</h3>
          <p class="mt-1 text-sm text-tx-muted">No hay foros en esta categoría aún.</p>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { categoryApi } from '@/api/endpoints'
import ForumThreadView from '@/views/ForumThreadView.vue'
import ThreadView from '@/views/ThreadView.vue'
import type { CategoryWithStats } from '@/types'

const route = useRoute()

type ResolvedMode = 'loading' | 'forum' | 'thread'
const mode = ref<ResolvedMode>('loading')

const categorySlug = () => route.params.categorySlug as string
const slugParam = () => route.params.threadSlug as string

const resolveTarget = async () => {
  const catSlug = categorySlug()
  const slug = slugParam()
  if (!catSlug || !slug) {
    mode.value = 'thread'
    return
  }

  mode.value = 'loading'
  try {
    const response = await categoryApi.list({ with_stats: true })
    const categories = response.data as CategoryWithStats[]
    const category = categories.find((c) => c.slug === catSlug)
    const isForum = Boolean(category?.forums?.some((f) => f.slug === slug))
    mode.value = isForum ? 'forum' : 'thread'
  } catch {
    // If category lookup fails, assume it's a thread URL so ThreadView can attempt loading it directly
    mode.value = 'thread'
  }
}

watch(
  () => [route.params.categorySlug, route.params.threadSlug],
  () => {
    resolveTarget()
  },
  { immediate: true }
)
</script>

<template>
  <div v-if="mode === 'loading'" class="space-y-6">
    <div class="h-4 w-48 animate-pulse rounded bg-veil-strong"></div>
    <div class="card overflow-hidden p-6">
      <div class="space-y-4">
        <div class="h-7 w-2/3 animate-pulse rounded bg-veil-strong"></div>
        <div class="h-4 w-full animate-pulse rounded bg-veil-strong"></div>
        <div class="h-4 w-5/6 animate-pulse rounded bg-veil-strong"></div>
        <div class="h-4 w-1/2 animate-pulse rounded bg-veil-strong"></div>
      </div>
    </div>
  </div>

  <ForumThreadView
    v-else-if="mode === 'forum'"
    :key="`forum-${categorySlug()}-${slugParam()}`"
    :category-slug-prop="categorySlug()"
    :forum-slug-prop="slugParam()"
  />

  <ThreadView
    v-else
    :key="`thread-${categorySlug()}-${slugParam()}`"
    :category-slug-prop="categorySlug()"
    :thread-slug-prop="slugParam()"
  />
</template>

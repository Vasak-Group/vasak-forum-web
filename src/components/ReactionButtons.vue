<script setup lang="ts">
import { ref, computed } from 'vue'
import Icon from '@/components/Icon.vue'
import type { IconName } from '@/lib/icons'
import type { ReactionType, ReactionResponse, ReactionCounts } from '@/types'

interface Props {
  type: 'post' | 'thread'
  targetId: string
  initialCounts?: ReactionCounts
  initialUserReaction?: ReactionType | null
  onReactionAdded?: (counts: ReactionCounts, userReaction: ReactionType | null) => void
}

const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'update', counts: ReactionCounts, userReaction: ReactionType | null): void
}>()

const reactionTypes: { type: ReactionType; label: string; icon: IconName }[] = [
  { type: 'like', label: 'Me gusta', icon: 'thumbs-up' },
  { type: 'love', label: 'Me encanta', icon: 'heart' },
  { type: 'useful', label: 'Útil', icon: 'check' },
  { type: 'funny', label: 'Divertido', icon: 'funny' },
  { type: 'disagree', label: 'En desacuerdo', icon: 'thumbs-down' },
]

const counts = ref<ReactionCounts>(props.initialCounts || {})
const userReaction = ref<ReactionType | null>(props.initialUserReaction || null)
const loading = ref<ReactionType | null>(null)

const totalCount = computed(() => Object.values(counts.value).reduce((sum, c) => sum + c, 0))

const hasReactions = computed(() => totalCount.value > 0)

async function handleAddReaction(type: ReactionType) {
  if (loading.value) return
  loading.value = type

  try {
    const apiImport = await import('@/api/endpoints')
    const reactionApi = apiImport.reactionApi
    let response
    if (props.type === 'post') {
      response = await reactionApi.addPostReaction(props.targetId, { reaction_type: type })
    } else {
      response = await reactionApi.addThreadReaction(props.targetId, { reaction_type: type })
    }
    counts.value = response.counts
    userReaction.value = response.user_reaction
    emit('update', response.counts, response.user_reaction)
    if (props.onReactionAdded) {
      props.onReactionAdded(response.counts, response.user_reaction)
    }
  } catch (err) {
    console.error('Error adding reaction:', err)
  } finally {
    loading.value = null
  }
}

function getCount(type: ReactionType): number {
  return counts.value[type] || 0
}

function isSelected(type: ReactionType): boolean {
  return userReaction.value === type
}
</script>

<template>
  <div class="reaction-buttons flex items-center gap-1">
    <button
      v-for="r in reactionTypes"
      :key="r.type"
      type="button"
      :class="[
        'reaction-btn flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium transition-all duration-150',
        isSelected(r.type) ? 'bg-primary-soft text-primary' : 'text-tx-muted hover:text-tx hover:bg-veil',
        loading === r.type ? 'opacity-50 cursor-wait' : '',
      ]"
      :title="r.label"
      @click="handleAddReaction(r.type)"
      :disabled="loading !== null"
      :aria-pressed="isSelected(r.type)"
      :aria-label="`${r.label}${getCount(r.type) > 0 ? ` (${getCount(r.type)})` : ''}`"
    >
      <Icon :name="r.icon" :class="['h-4 w-4', isSelected(r.type) ? 'fill-current' : '']" aria-hidden="true" />
      <span v-if="getCount(r.type) > 0" class="reaction-count" aria-hidden="true">{{ getCount(r.type) }}</span>
    </button>

    <div v-if="hasReactions" class="ml-1 px-2 py-1 rounded-lg bg-veil-strong text-xs text-tx-muted" aria-label="Total de reacciones">
      {{ totalCount }}
    </div>
  </div>
</template>

<style scoped>
.reaction-btn {
  border: 1px solid transparent;
}
.reaction-btn:hover {
  border-color: var(--ui-border);
}
.reaction-btn:focus-visible {
  outline: 2px solid var(--ui-focus);
  outline-offset: 2px;
}
.reaction-count {
  min-width: 1.25rem;
  text-align: center;
}
</style>
<script setup lang="ts">
import { computed } from 'vue'
import { getPresence } from '@/composables/usePresence'
import { useAuthStore } from '@/stores/auth'
import type { OnlineUser } from '@/types'

const authStore = useAuthStore()
const isAuthenticated = computed(() => authStore.isAuthenticated)

const { onlineUsers, onlineCount, loaded } = getPresence()

const rank = (r: OnlineUser['role']) => (r === 'admin' ? 0 : r === 'moderator' ? 1 : 2)

const nameOf = (u: OnlineUser) => u.display_name || u.username

const sorted = computed<OnlineUser[]>(() =>
  [...onlineUsers.value].sort((a, b) => {
    const d = rank(a.role) - rank(b.role)
    return d !== 0 ? d : nameOf(a).localeCompare(nameOf(b))
  }),
)

const initials = (u: OnlineUser) => nameOf(u).trim().slice(0, 2).toUpperCase() || '?'

const roleLabel = (r: OnlineUser['role']) =>
  r === 'admin' ? 'Admin' : r === 'moderator' ? 'Mod' : ''
</script>

<template>
  <section v-if="isAuthenticated" class="card overflow-hidden">
    <div class="flex items-center justify-between border-b border-line px-4 py-3">
      <h2 class="text-sm font-semibold text-tx">En línea ahora</h2>
      <span class="inline-flex items-center gap-1.5 text-xs font-medium text-success">
        <span class="h-2 w-2 rounded-full bg-success" aria-hidden="true" />
        {{ onlineCount }}
      </span>
    </div>

    <ul v-if="sorted.length" class="flex flex-wrap gap-2 px-4 py-3">
      <li
        v-for="u in sorted"
        :key="u.id"
        class="inline-flex items-center gap-2 rounded-full bg-veil py-1 pe-3 ps-1"
        :title="nameOf(u)"
      >
        <span
          class="relative inline-grid h-7 w-7 shrink-0 place-items-center overflow-hidden rounded-full bg-primary/15 text-[0.7rem] font-semibold text-primary"
        >
          <img
            v-if="u.avatar_url"
            :src="u.avatar_url"
            :alt="nameOf(u)"
            class="h-full w-full object-cover"
          />
          <template v-else>{{ initials(u) }}</template>
          <span
            class="absolute -bottom-0.5 -end-0.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-success"
            aria-hidden="true"
          />
        </span>
        <span class="max-w-28 truncate text-xs font-medium text-tx">{{ nameOf(u) }}</span>
        <span v-if="roleLabel(u.role)" class="badge badge-primary text-[0.6rem]">
          {{ roleLabel(u.role) }}
        </span>
      </li>
    </ul>

    <p v-else class="px-4 py-6 text-center text-sm text-tx-muted">
      {{ loaded ? 'No hay nadie más en línea ahora.' : 'Cargando…' }}
    </p>
  </section>
</template>

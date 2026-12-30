<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { getWebSocket } from '@/composables/useWebSocket'
import { RouterLink, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { userApi } from '@/api/endpoints'
import { formatDate } from '@/utils/date'
import type { GamificationProfile } from '@/types'

const authStore = useAuthStore()
const route = useRoute()
const { isUserOnline } = getWebSocket()

const user = computed(() => authStore.user)
const tabs = ['perfil', 'actividad', 'gamificacion', 'configuracion'] as const
const activeTab = computed(() => {
  const tab = route.query.tab as string
  return tabs.includes(tab as (typeof tabs)[number]) ? tab : 'perfil'
})

const roleLabel = computed(() => {
  if (user.value?.role === 'admin') return { text: 'Admin', class: 'badge badge-danger' }
  if (user.value?.role === 'moderator') return { text: 'Moderador', class: 'badge badge-primary' }
  return { text: 'Usuario', class: 'badge badge-success' }
})

const gamification = ref<GamificationProfile | null>(null)
const gamificationLoading = ref(false)
const canInteractWithUser = computed(() => user.value?.id !== authStore.user?.id)

function isUserIgnored(userId: string | undefined): boolean {
  if (!userId) return false
  const ignored = authStore.ignoredUsers || []
  return ignored.some((id: string) => id === userId)
}

function ignoreUser(userId: string | undefined): void {
  if (!userId) return
  const ignored = authStore.ignoredUsers || []
  if (!ignored.some((id: string) => id === userId)) {
    authStore.setIgnoredUsers([...ignored, userId])
  }
}

function unignoreUser(userId: string | undefined): void {
  if (!userId) return
  const ignored = authStore.ignoredUsers || []
  authStore.setIgnoredUsers(ignored.filter((id: string) => id !== userId))
}

const loadGamification = async () => {
  if (!user.value) return
  gamificationLoading.value = true
  try {
    gamification.value = await userApi.getGamificationProfile(user.value.id)
  } catch (e) {
    console.error('Error loading gamification:', e)
  } finally {
    gamificationLoading.value = false
  }
}

onMounted(() => {
  if (user.value) loadGamification()
})

const xpProgress = computed(() => {
  if (!gamification.value) return 0
  const total = gamification.value.total_xp + gamification.value.xp_to_next_level
  return total > 0 ? (gamification.value.total_xp / total) * 100 : 0
})

function reputationClass(reputation: number): string {
  if (reputation >= 1000) return 'reputation-great'
  if (reputation >= 100) return 'reputation-good'
  return 'reputation-low'
}

function formatLastSeen(date: string | null): string {
  if (!date) return 'N/A'
  const d = new Date(date)
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffDays = Math.floor(diffMs / 86400000)
  if (diffDays === 0) return 'Hoy'
  if (diffDays === 1) return 'Ayer'
  return `hace ${diffDays} días`
}

const avatarStyle = computed(() => {
  if (!user.value?.avatar_url) return {}
  return { backgroundImage: `url(${user.value.avatar_url})` }
})
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-6">
    <section class="card overflow-hidden">
      <div class="flex flex-col items-center gap-5 px-6 py-6 sm:flex-row sm:items-start">
        <div class="shrink-0">
          <div
            v-if="user?.avatar_url"
            class="h-24 w-24 rounded-full bg-cover bg-center ring-1 ring-line"
            :style="avatarStyle"
          />
          <div v-else class="grid h-24 w-24 place-items-center rounded-full bg-primary-soft text-4xl font-bold text-primary">
            {{ user?.username?.charAt(0).toUpperCase() }}
          </div>
        </div>

        <div class="min-w-0 flex-1 text-center sm:text-left">
          <div class="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <h1 class="text-2xl font-bold tracking-tight text-tx">{{ user?.username }}</h1>
            <span :class="roleLabel.class">{{ roleLabel.text }}</span>
          </div>
          <p v-if="user?.display_name" class="mt-1 text-sm text-tx-muted">{{ user?.display_name }}</p>
          <p v-if="user?.bio" class="mt-3 text-sm text-tx-muted">{{ user?.bio }}</p>

          <!-- Online status indicator -->
          <div v-if="isUserOnline(user?.id)" class="mt-2 flex items-center gap-1">
            <span class="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
            <span class="text-xs text-success">En línea</span>
          </div>

          <!-- Reputation score -->
          <div v-if="user?.reputation" class="mt-2 flex items-center gap-2">
            <span class="text-xs text-tx-muted">Reputation:</span>
            <span :class="reputationClass(user.reputation)" class="font-medium text-tx">{{ user.reputation }}</span>
          </div>

          <!-- Ignore/Block controls -->
          <div v-if="canInteractWithUser" class="mt-3 flex flex-wrap items-center gap-2">
            <button 
              v-if="!isUserIgnored(user?.id)" 
              @click="ignoreUser(user?.id)" 
              class="rounded bg-warning text-tx font-semibold text-[10px] px-3 py-1 hover:bg-yellow-200 transition-colors"
              title="Ignorar usuario"
            >
              Ignorar
            </button>
            <button 
              v-if="isUserIgnored(user?.id)" 
              @click="unignoreUser(user?.id)" 
              class="rounded bg-success text-tx font-semibold text-[10px] px-3 py-1 hover:bg-green-200 transition-colors"
              title="Desbloquear usuario"
            >
              Desbloquear
            </button>
          </div>

          <!-- Last activity timestamp -->
          <div v-if="user?.last_seen_at" class="mt-3 text-xs text-tx-muted">
            <span v-if="isUserOnline(user?.id)">En línea hace poco</span>
            <span v-else>Última actividad: {{ formatLastSeen(user.last_seen_at) }}</span>
          </div>

          <!-- Gamification summary in header -->
          <div v-if="gamification" class="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-xs text-tx-muted sm:justify-start">
            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary-soft text-primary">
              <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"/></svg>
              Nv. {{ gamification.current_level }}
            </span>
            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-yellow-soft text-yellow-700 dark:text-yellow-300">
              <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              {{ gamification.total_xp.toLocaleString() }} XP
            </span>
            <span v-if="gamification.streak_days > 0" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-soft text-red-700 dark:text-red-300">
              <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z"/></svg>
              Racha {{ gamification.streak_days }}d
            </span>
            <span v-if="gamification.gamification_rank" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full" :style="{ backgroundColor: (gamification.gamification_rank.color || '') + '20', color: gamification.gamification_rank.color || '' }">
              <span v-if="gamification.gamification_rank.icon" class="text-[10px]">{{ gamification.gamification_rank.icon }}</span>
              {{ gamification.gamification_rank.name }}
            </span>
          </div>

          <div class="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-tx-muted sm:justify-start">
            <span>Miembro desde {{ formatDate(user?.created_at || '') }}</span>
            <span v-if="user?.email">{{ user?.email }}</span>
          </div>

          <RouterLink to="/profile/edit" class="btn-primary mt-4">Editar perfil</RouterLink>
        </div>
      </div>
    </section>

    <section class="card overflow-hidden">
      <nav class="flex border-b border-line" aria-label="Secciones del perfil">
        <RouterLink
          v-for="tab in tabs"
          :key="tab"
          :to="{ name: 'profile', query: { tab } }"
          class="nav-tab capitalize"
        >
          {{ tab }}
        </RouterLink>
      </nav>

      <div class="px-6 py-6">
        <div v-if="activeTab === 'perfil'" class="space-y-6">
          <dl class="grid gap-4 sm:grid-cols-2">
            <div>
              <dt class="text-xs font-medium uppercase tracking-wide text-tx-muted">Nombre de usuario</dt>
              <dd class="mt-1 text-sm text-tx">{{ user?.username }}</dd>
            </div>
            <div>
              <dt class="text-xs font-medium uppercase tracking-wide text-tx-muted">Correo electrónico</dt>
              <dd class="mt-1 text-sm text-tx">{{ user?.email }}</dd>
            </div>
            <div>
              <dt class="text-xs font-medium uppercase tracking-wide text-tx-muted">Nombre para mostrar</dt>
              <dd class="mt-1 text-sm text-tx">{{ user?.display_name || '—' }}</dd>
            </div>
            <div>
              <dt class="text-xs font-medium uppercase tracking-wide text-tx-muted">Rol</dt>
              <dd class="mt-1 text-sm capitalize text-tx">{{ user?.role }}</dd>
            </div>
          </dl>

          <div class="border-t border-line pt-5">
            <h2 class="text-xs font-medium uppercase tracking-wide text-tx-muted">Biografía</h2>
            <p class="mt-1 whitespace-pre-wrap text-sm text-tx">{{ user?.bio || 'Sin biografía' }}</p>
          </div>
        </div>

        <p v-else-if="activeTab === 'actividad'" class="py-8 text-center text-sm text-tx-muted">
          Próximamente: historial de actividad.
        </p>

        <div v-else-if="activeTab === 'gamificacion'" class="space-y-6">
          <!-- XP Progress -->
          <div v-if="gamification" class="card p-5">
            <h3 class="text-sm font-semibold text-tx">Progreso de nivel</h3>
            <div class="mt-3 flex items-center gap-4">
              <div class="flex-1 h-3 bg-veil-strong rounded-full overflow-hidden">
                <div
                  class="h-full bg-primary transition-all duration-500"
                  :style="{ width: xpProgress + '%' }"
                />
              </div>
              <div class="text-sm font-mono text-tx-muted whitespace-nowrap">
                {{ gamification.total_xp.toLocaleString() }} / {{ (gamification.total_xp + gamification.xp_to_next_level).toLocaleString() }} XP
              </div>
            </div>
            <p class="mt-1 text-xs text-tx-muted">
              Nivel {{ gamification.current_level }} · Faltan {{ gamification.xp_to_next_level.toLocaleString() }} XP para el siguiente nivel
            </p>
          </div>

          <!-- Current Rank -->
          <div v-if="gamification?.gamification_rank" class="card p-5">
            <h3 class="text-sm font-semibold text-tx">Rango actual</h3>
            <div class="mt-3 flex items-center gap-4">
              <div class="h-16 w-16 rounded-full flex items-center justify-center" :style="{ backgroundColor: (gamification.gamification_rank.color || '') + '20' }">
                <span v-if="gamification.gamification_rank.icon" class="text-3xl">{{ gamification.gamification_rank.icon }}</span>
                <span v-else class="text-2xl font-bold" :style="{ color: gamification.gamification_rank.color || '' }">{{ gamification.current_level }}</span>
              </div>
              <div>
                <p class="text-lg font-semibold text-tx" :style="{ color: gamification.gamification_rank.color || '' }">{{ gamification.gamification_rank.name }}</p>
                <p class="text-xs text-tx-muted">Niveles {{ gamification.gamification_rank.min_level }}–{{ gamification.gamification_rank.max_level || '∞' }}</p>
              </div>
            </div>
          </div>

          <!-- Special Ranks -->
          <div v-if="gamification?.special_ranks?.length" class="card p-5">
            <h3 class="text-sm font-semibold text-tx">Rangos especiales</h3>
            <div class="mt-3 flex flex-wrap gap-2">
              <span
                v-for="rank in gamification.special_ranks"
                :key="rank.name"
                class="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs"
                :style="{ backgroundColor: (rank.color || '') + '20', color: rank.color || '', borderColor: (rank.color || '') + '60' }"
                :title="rank.description || ''"
              >
                <span v-if="rank.icon" class="text-sm">{{ rank.icon }}</span>
                {{ rank.name }}
              </span>
            </div>
          </div>

          <!-- Recent Achievements -->
          <div v-if="gamification?.recent_achievements?.length" class="card p-5">
            <h3 class="text-sm font-semibold text-tx">Logros recientes</h3>
            <div class="mt-3 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              <div
                v-for="ach in gamification.recent_achievements"
                :key="ach.id"
                class="rounded-lg border border-line p-4 transition-colors hover:border-primary/40"
              >
                <div class="flex items-start gap-3">
                  <div class="shrink-0 h-10 w-10 rounded-lg flex items-center justify-center" :style="{ backgroundColor: 'var(--color-tier-' + ach.tier + ')' }">
                    <span v-if="ach.icon_url" class="text-xl">{{ ach.icon_url }}</span>
                    <span v-else class="text-xs font-medium" :style="{ color: 'var(--color-tier-' + ach.tier + '-text)' }">
                      {{ ach.tier === 3 ? '🥇' : ach.tier === 2 ? '🥈' : '🥉' }}
                    </span>
                  </div>
                  <div class="min-w-0 flex-1">
                    <p class="font-medium text-tx">{{ ach.name }}</p>
                    <p class="text-xs text-tx-muted line-clamp-2">{{ ach.description }}</p>
                    <p class="mt-1 text-[10px] text-tx-muted">+{{ ach.xp_reward.toLocaleString() }} XP · {{ formatDate(ach.unlocked_at) }}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Streak -->
          <div v-if="gamification" class="card p-5">
            <h3 class="text-sm font-semibold text-tx">Racha diaria</h3>
            <div class="mt-3 flex items-center gap-4">
              <div class="h-14 w-14 rounded-full flex items-center justify-center bg-red-soft">
                <svg class="h-7 w-7 text-red-700 dark:text-red-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z"/></svg>
              </div>
              <div>
                <p class="text-3xl font-bold text-tx">{{ gamification.streak_days }}</p>
                <p class="text-xs text-tx-muted">días consecutivos</p>
              </div>
              <div class="ml-auto text-right" v-if="gamification.last_activity_at">
                <p class="text-xs text-tx-muted">Última actividad</p>
                <p class="text-sm text-tx">{{ formatDate(gamification.last_activity_at) }}</p>
              </div>
            </div>
          </div>

        </div>

        <div v-else class="space-y-3">
          <p class="text-sm text-tx-muted">Cambiá tu nombre para mostrar, tu biografía o tu foto de perfil.</p>
          <RouterLink to="/profile/edit" class="btn-primary">Editar perfil</RouterLink>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { formatDate } from '@/utils/date'

const authStore = useAuthStore()
const route = useRoute()

const user = computed(() => authStore.user)
const tabs = ['perfil', 'actividad', 'configuracion'] as const
const activeTab = computed(() => {
  const tab = route.query.tab as string
  return tabs.includes(tab as (typeof tabs)[number]) ? tab : 'perfil'
})

const roleLabel = computed(() => {
  if (user.value?.role === 'admin') return { text: 'Admin', class: 'badge badge-danger' }
  if (user.value?.role === 'moderator') return { text: 'Moderador', class: 'badge badge-primary' }
  return { text: 'Usuario', class: 'badge badge-success' }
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
            :style="{ backgroundImage: 'url(' + (user?.avatar_url || '') + ')' }"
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

        <div v-else class="space-y-3">
          <p class="text-sm text-tx-muted">Cambiá tu nombre para mostrar, tu biografía o tu foto de perfil.</p>
          <RouterLink to="/profile/edit" class="btn-primary">Editar perfil</RouterLink>
        </div>
      </div>
    </section>
  </div>
</template>

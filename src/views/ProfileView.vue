<script setup lang="ts">
import { ref, computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { formatDate } from '@/utils/date'

const authStore = useAuthStore()

const user = computed(() => authStore.user)
const activeTab = ref('Perfil')
</script>

<template>
  <div class="container">
    <div class="card profile-header-card">
      <div class="profile-header">
        <div class="avatar-wrap">
          <div v-if="user?.avatar_url" class="avatar" :style="{ backgroundImage: 'url(' + (user?.avatar_url || '') + ')' }" />
          <div v-else class="avatar placeholder"><span class="avatar-initial">{{ user?.username?.charAt(0).toUpperCase() }}</span></div>
        </div>
        <div class="profile-info">
          <div class="name-row">
            <h1 class="name">{{ user?.username }}</h1>
            <span v-if="user?.role === 'admin'" class="badge admin">Admin</span>
            <span v-else-if="user?.role === 'moderator'" class="badge mod">Moderador</span>
            <span v-else class="badge user">Usuario</span>
          </div>
          <p v-if="user?.display_name" class="display-name">{{ user?.display_name }}</p>
          <p v-if="user?.bio" class="bio">{{ user?.bio }}</p>
          <div class="profile-meta">
            <span class="meta-item"><svg class="meta-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h18a7 7 0 00-7-7z" /></svg><span>{{ formatDate(user?.created_at || "") }} miembro</span></span>
            <span v-if="user?.email" class="meta-item"><svg class="meta-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg><span>{{ user?.email }}</span></span>
          </div>
        </div>
      </div>
    </div>

    <div class="card profile-tabs-card">
      <nav class="tabs" aria-label="Tabs">
        <RouterLink v-for="tab in ['Perfil', 'Actividad', 'Configuracion']" :key="tab" :to="{ name: 'profile', query: { tab: tab.toLowerCase() } }" :class="['tab', activeTab === tab ? 'active' : '']">{{ tab }}</RouterLink>
      </nav>
      <div class="tab-content">
        <div v-if="activeTab === 'Perfil'" class="profile-content">
          <div class="grid">
            <div><label class="label">Nombre de usuario</label><p class="value">{{ user?.username }}</p></div>
            <div><label class="label">Correo electronico</label><p class="value">{{ user?.email }}</p></div>
            <div><label class="label">Nombre para mostrar</label><p class="value">{{ user?.display_name || '—' }}</p></div>
            <div><label class="label">Rol</label><p class="value capitalize">{{ user?.role }}</p></div>
          </div>
          <div class="bio-section"><label class="label">Biografia</label><p class="value whitespace-pre-wrap">{{ user?.bio || 'Sin biografia' }}</p></div>
          <div class="stats"><h3 class="stats-title">Estadisticas</h3><div class="stats-grid"><div class="stat"><p class="stat-value">0</p><p class="stat-label">Hilos creados</p></div><div class="stat"><p class="stat-value">0</p><p class="stat-label">Respuestas</p></div><div class="stat"><p class="stat-value">0</p><p class="stat-label">Soluciones</p></div><div class="stat"><p class="stat-value">{{ formatDate(user?.created_at || "") }}</p><p class="stat-label">Miembro desde</p></div></div></div>
        </div>

        <div v-else-if="activeTab === 'Actividad'" class="activity-content"><p class="text-center py-8 text-muted">Proximamente: historial de actividad</p></div>

        <div v-else-if="activeTab === 'Configuracion'" class="settings-content"><RouterLink to="/profile/edit" class="btn-primary"><svg class="icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>Editar perfil</RouterLink></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.container { max-width: 800px; margin: 0 auto; padding: 0 16px; }
.card { background: var(--color-surface); border: 1px solid var(--color-border); border-radius: 12px; padding: 24px; }
.profile-header-card { margin-bottom: 24px; }
.profile-header { display: flex; flex-direction: column; gap: 24px; }
@media (min-width: 640px) { .profile-header { flex-direction: row; align-items: center; } }
.avatar-wrap { flex-shrink: 0; }
.avatar { width: 96px; height: 96px; border-radius: 50%; background-size: cover; background-position: center; }
.placeholder { background: var(--color-primary-light); display: flex; align-items: center; justify-content: center; }
.avatar-initial { font-size: 48px; font-weight: 700; color: var(--color-primary); }
.profile-info { flex: 1; text-align: center; }
@media (min-width: 640px) { .profile-info { text-align: left; } }
.name-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 8px; justify-content: center; }
@media (min-width: 640px) { .name-row { justify-content: flex-start; } }
.name { font-size: 1.5rem; font-weight: 700; color: var(--color-text); margin: 0; }
.badge { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 9999px; font-size: 12px; font-weight: 500; }
.badge.admin { background: #f3e8ff; color: #6b21a8; }
.badge.mod { background: #dbeafe; color: #1e40af; }
.badge.user { background: var(--color-bg-muted); color: var(--color-text-muted); }
.display-name { color: var(--color-text-muted); margin: 8px 0 0; }
.bio { color: var(--color-text-muted); margin: 16px 0 0; }
.profile-meta { display: flex; flex-wrap: wrap; gap: 16px; margin-top: 16px; font-size: 14px; color: var(--color-text-muted); justify-content: center; }
@media (min-width: 640px) { .profile-meta { justify-content: flex-start; } }
.meta-item { display: flex; align-items: center; gap: 6px; }
.meta-icon { width: 16px; height: 16px; color: var(--color-text-muted); }
.profile-tabs-card { padding: 0; }
.tabs { display: flex; border-bottom: 1px solid var(--color-border); }
.tab { padding: 16px 24px; font-size: 14px; font-weight: 500; color: var(--color-text-muted); border-bottom: 2px solid transparent; transition: all 0.2s; text-decoration: none; }
.tab:hover { color: var(--color-text); }
.tab.active { color: var(--color-primary); border-bottom-color: var(--color-primary); }
.tab-content { padding: 24px; }
.label { display: block; font-size: 14px; font-weight: 500; color: var(--color-text-muted); margin-bottom: 4px; }
.value { color: var(--color-text); }
.whitespace-pre-wrap { white-space: pre-wrap; }
.stat { background: var(--color-bg-muted); border-radius: 8px; padding: 16px; text-align: center; }
.stat-value { font-size: 24px; font-weight: 700; color: var(--color-primary); margin: 0; }
.stat-label { font-size: 12px; color: var(--color-text-muted); margin: 4px 0 0; }
.grid { display: grid; grid-template-columns: repeat(1, minmax(0, 1fr)); gap: 24px; }
@media (min-width: 768px) { .grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
.bio-section { margin-top: 24px; padding-top: 24px; border-top: 1px solid var(--color-border); }
.stats { margin-top: 24px; padding-top: 24px; border-top: 1px solid var(--color-border); }
.stats-title { font-size: 1.125rem; font-weight: 600; color: var(--color-text); margin: 0 0 16px; }
.stats-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
@media (min-width: 768px) { .stats-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
.activity-content { text-align: center; padding: 32px 0; }
.text-center { text-align: center; }
.text-muted { color: var(--color-text-muted); }
.py-8 { padding-top: 32px; padding-bottom: 32px; }
.settings-content { padding-top: 24px; }
.btn-primary { background: var(--color-primary); color: white; border: none; padding: 12px 24px; border-radius: 8px; font-size: 14px; font-weight: 500; cursor: pointer; transition: all 0.2s; display: inline-flex; align-items: center; gap: 8px; text-decoration: none; }
.btn-primary:hover { background: var(--color-primary-dark); }
.icon-sm { width: 16px; height: 16px; }
</style>
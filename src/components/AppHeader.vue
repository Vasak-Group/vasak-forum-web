<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const router = useRouter()

const showDropdown = ref(false)
const mobileMenuOpen = ref(false)
const searchQuery = ref('')

const logout = async () => {
  await authStore.logout()
  showDropdown.value = false
  mobileMenuOpen.value = false
  await router.push({ name: 'forum' })
}

const submitSearch = () => {
  const q = searchQuery.value.trim()
  if (!q) return
  mobileMenuOpen.value = false
  router.push({ name: 'search', query: { q } })
}

const onLeave = (el: Element) => {
  const htmlEl = el as HTMLElement
  htmlEl.style.height = '0'
  htmlEl.style.opacity = '0'
  htmlEl.style.overflow = 'hidden'
}
</script>

<template>
  <header class="sticky top-0 z-50 border-b border-gray-200 bg-white/95 backdrop-blur dark:border-gray-800 dark:bg-gray-900/95">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="flex h-16 items-center gap-4">
        <RouterLink to="/forum" class="flex shrink-0 items-center gap-2.5">
          <span class="grid h-9 w-9 place-items-center rounded-lg bg-indigo-600 text-white shadow-sm">
            <svg class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </span>
          <span class="text-lg font-semibold tracking-tight text-gray-900 dark:text-white">
            VasakOS <span class="text-indigo-600 dark:text-indigo-400">Forum</span>
          </span>
        </RouterLink>

        <form class="ml-auto hidden max-w-md flex-1 md:block" role="search" @submit.prevent="submitSearch">
          <div class="relative">
            <svg class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              v-model="searchQuery"
              type="search"
              placeholder="Buscar en el foro..."
              aria-label="Buscar en el foro"
              class="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 transition-colors focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder:text-gray-500 dark:focus:bg-gray-800"
            />
          </div>
        </form>

        <div class="ml-auto flex items-center gap-2 md:ml-0">
          <div v-if="!authStore.isAuthenticated" class="hidden items-center gap-2 md:flex">
            <RouterLink
              to="/login"
              class="rounded-lg px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white"
            >
              Iniciar sesión
            </RouterLink>
            <RouterLink
              to="/register"
              class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700"
            >
              Registrarse
            </RouterLink>
          </div>

          <div v-if="authStore.isAuthenticated" class="relative">
            <button
              class="flex items-center gap-2 rounded-full p-1.5 pr-2 transition-colors hover:bg-gray-100 dark:hover:bg-gray-800"
              :aria-expanded="showDropdown"
              aria-haspopup="menu"
              @click="showDropdown = !showDropdown"
            >
              <span
                v-if="authStore.user?.avatar_url"
                :style="{ backgroundImage: 'url(' + (authStore.user?.avatar_url || '') + ')' }"
                class="h-8 w-8 rounded-full bg-cover bg-center"
              />
              <span v-else class="grid h-8 w-8 place-items-center rounded-full bg-indigo-100 text-sm font-medium text-indigo-600 dark:bg-indigo-900/60 dark:text-indigo-300">
                {{ authStore.user?.username?.charAt(0).toUpperCase() }}
              </span>
              <span class="hidden text-sm font-medium text-gray-700 dark:text-gray-300 sm:block">
                {{ authStore.user?.username }}
              </span>
              <svg class="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            <Transition @leave="onLeave">
              <div
                v-show="showDropdown"
                class="absolute right-0 mt-2 w-48 overflow-hidden rounded-xl border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-700 dark:bg-gray-800"
                role="menu"
              >
                <RouterLink to="/profile" class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-700/60">
                  Mi perfil
                </RouterLink>
                <RouterLink to="/profile/edit" class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-700/60">
                  Editar perfil
                </RouterLink>
                <hr class="my-1 border-gray-200 dark:border-gray-700" />
                <button class="block w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-gray-50 dark:text-red-400 dark:hover:bg-gray-700/60" @click="logout">
                  Cerrar sesión
                </button>
              </div>
            </Transition>
          </div>

          <button
            class="rounded-lg p-2 text-gray-700 transition-colors hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800 md:hidden"
            aria-label="Abrir menú"
            :aria-expanded="mobileMenuOpen"
            @click="mobileMenuOpen = !mobileMenuOpen"
          >
            <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path v-if="!mobileMenuOpen" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
              <path v-else stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <div class="hidden border-t border-gray-200 dark:border-gray-800 md:block">
      <nav class="mx-auto flex max-w-7xl items-center gap-1 px-4 sm:px-6 lg:px-8" aria-label="Principal">
        <RouterLink to="/forum" class="nav-tab">Foro</RouterLink>
        <RouterLink v-if="authStore.isAuthenticated" to="/create-thread" class="nav-tab">Nuevo hilo</RouterLink>
        <RouterLink v-if="authStore.isAuthenticated" to="/profile" class="nav-tab">Perfil</RouterLink>
        <RouterLink to="/search" class="nav-tab">Buscar</RouterLink>
      </nav>
    </div>

    <Transition @leave="onLeave">
      <div v-show="mobileMenuOpen" class="border-t border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900 md:hidden">
        <div class="space-y-1 px-4 py-4">
          <form class="mb-3" role="search" @submit.prevent="submitSearch">
            <input
              v-model="searchQuery"
              type="search"
              placeholder="Buscar en el foro..."
              aria-label="Buscar en el foro"
              class="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </form>
          <RouterLink to="/forum" class="mobile-link">Foro</RouterLink>
          <RouterLink v-if="authStore.isAuthenticated" to="/create-thread" class="mobile-link">Nuevo hilo</RouterLink>
          <RouterLink v-if="authStore.isAuthenticated" to="/profile" class="mobile-link">Mi perfil</RouterLink>
          <RouterLink to="/search" class="mobile-link">Buscar</RouterLink>
          <hr class="my-2 border-gray-200 dark:border-gray-700" />
          <RouterLink v-if="!authStore.isAuthenticated" to="/login" class="mobile-link">Iniciar sesión</RouterLink>
          <RouterLink v-if="!authStore.isAuthenticated" to="/register" class="mobile-link text-indigo-600 dark:text-indigo-400">Registrarse</RouterLink>
          <button v-if="authStore.isAuthenticated" class="mobile-link w-full text-left text-red-600 dark:text-red-400" @click="logout">
            Cerrar sesión
          </button>
        </div>
      </div>
    </Transition>
  </header>
</template>

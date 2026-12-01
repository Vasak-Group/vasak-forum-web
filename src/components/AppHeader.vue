<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const router = useRouter()

const showDropdown = ref(false)
const mobileMenuOpen = ref(false)

const logout = async () => {
  await authStore.logout()
  showDropdown.value = false
  mobileMenuOpen.value = false
  await router.push({ name: 'forum' })
}

const onLeave = (el: Element) => {
  const htmlEl = el as HTMLElement
  htmlEl.style.height = '0'
  htmlEl.style.opacity = '0'
  htmlEl.style.overflow = 'hidden'
}
</script>

<template>
  <header class="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-50">
    <nav class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-label="Main navigation">
      <div class="flex h-16 items-center justify-between">
        <!-- Logo -->
        <div class="flex items-center">
          <RouterLink to="/" class="flex items-center space-x-2">
            <svg class="h-8 w-8 text-indigo-600 dark:text-indigo-400" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z"/>
            </svg>
            <span class="text-xl font-bold text-gray-900 dark:text-white">VasakOS Forum</span>
          </RouterLink>
        </div>

        <!-- Desktop Navigation -->
        <div class="hidden md:flex md:items-center md:space-x-8">
          <RouterLink
            to="/forum"
            class="text-gray-700 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 px-3 py-2 rounded-md text-sm font-medium transition-colors"
          >
            Foro
          </RouterLink>
          <RouterLink
            to="/profile"
            v-if="authStore.isAuthenticated"
            class="text-gray-700 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 px-3 py-2 rounded-md text-sm font-medium transition-colors"
          >
            Perfil
          </RouterLink>
          <RouterLink
            to="/create-thread"
            v-if="authStore.isAuthenticated"
            class="text-gray-700 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 px-3 py-2 rounded-md text-sm font-medium transition-colors"
          >
            Nuevo hilo
          </RouterLink>
        </div>

        <!-- Search button -->
        <RouterLink
          to="/search"
          class="hidden md:flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
          Buscar
        </RouterLink>

        <!-- Right side: Auth buttons or User menu -->
        <div class="flex items-center space-x-4">
          <div v-if="!authStore.isAuthenticated" class="hidden md:flex md:items-center md:space-x-4">
            <RouterLink
              to="/login"
              class="text-gray-700 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 px-3 py-2 rounded-md text-sm font-medium transition-colors"
            >
              Iniciar sesión
            </RouterLink>
            <RouterLink
              to="/register"
              class="bg-indigo-600 text-white hover:bg-indigo-700 px-4 py-2 rounded-md text-sm font-medium transition-colors"
            >
              Registrarse
            </RouterLink>
          </div>

          <!-- User dropdown -->
          <div v-if="authStore.isAuthenticated" class="relative">
            <button
              @click="showDropdown = !showDropdown"
              class="flex items-center space-x-2 p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              <div
                v-if="authStore.user?.avatar_url"
                :style="{ backgroundImage: 'url(' + (authStore.user?.avatar_url || '') + ')' }"
                class="h-8 w-8 rounded-full bg-cover bg-center"
              />
              <div v-else class="h-8 w-8 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center">
                <span class="text-indigo-600 dark:text-indigo-400 font-medium text-sm">
                  {{ authStore.user?.username?.charAt(0).toUpperCase() }}
                </span>
              </div>
              <span class="hidden sm:block text-sm font-medium text-gray-700 dark:text-gray-300">
                {{ authStore.user?.username }}
              </span>
              <svg class="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            <!-- Dropdown menu -->
            <Transition @leave="onLeave">
              <div
                v-show="showDropdown"
                class="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-md shadow-lg py-1 ring-1 ring-black ring-opacity-5 z-50"
              >
                <RouterLink
                  to="/profile"
                  class="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  Mi perfil
                </RouterLink>
                <RouterLink
                  to="/profile/edit"
                  class="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  Editar perfil
                </RouterLink>
                <hr class="border-gray-200 dark:border-gray-700 my-1" />
                <button
                  @click="logout"
                  class="block w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  Cerrar sesión
                </button>
              </div>
            </Transition>
          </div>

          <!-- Mobile menu button -->
          <button
            @click="mobileMenuOpen = !mobileMenuOpen"
            class="md:hidden p-2 rounded-md text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
            aria-label="Toggle menu"
          >
            <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path v-if="!mobileMenuOpen" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
              <path v-else stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </nav>

    <!-- Mobile menu -->
    <Transition @leave="onLeave">
      <div v-show="mobileMenuOpen" class="md:hidden border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
        <div class="space-y-1 px-4 py-4">
          <RouterLink
            to="/forum"
            class="block px-3 py-2 rounded-md text-base font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            Foro
          </RouterLink>
          <RouterLink
            v-if="authStore.isAuthenticated"
            to="/profile"
            class="block px-3 py-2 rounded-md text-base font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            Mi perfil
          </RouterLink>
          <RouterLink
            v-if="authStore.isAuthenticated"
            to="/create-thread"
            class="block px-3 py-2 rounded-md text-base font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            Nuevo hilo
          </RouterLink>
          <hr class="border-gray-200 dark:border-gray-700 my-2" />
          <RouterLink
            v-if="!authStore.isAuthenticated"
            to="/login"
            class="block px-3 py-2 rounded-md text-base font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            Iniciar sesión
          </RouterLink>
          <RouterLink
            v-if="!authStore.isAuthenticated"
            to="/register"
            class="block px-3 py-2 rounded-md text-base font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20"
          >
            Registrarse
          </RouterLink>
          <button
            v-if="authStore.isAuthenticated"
            @click="logout"
            class="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    </Transition>
  </header>
</template>

<style scoped>
/* Dropdown animation */
[v-cloak] {
  display: none;
}
</style>
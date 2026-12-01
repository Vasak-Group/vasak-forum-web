<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <footer class="bg-gray-50 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 mt-auto">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-8">
        <!-- Brand -->
        <div class="col-span-1 md:col-span-2">
          <div class="flex items-center space-x-2 mb-4">
            <svg class="h-8 w-8 text-indigo-600 dark:text-indigo-400" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z"/>
            </svg>
            <span class="text-xl font-bold text-gray-900 dark:text-white">VasakOS Forum</span>
          </div>
          <p class="text-gray-600 dark:text-gray-400 text-sm max-w-xs">
            Comunidad oficial de VasakOS. Comparte conocimiento, resuelve dudas y colabora con otros usuarios.
          </p>
        </div>

        <!-- Navigation -->
        <div>
          <h3 class="text-sm font-semibold text-gray-900 dark:text-white mb-4">Navegación</h3>
          <ul class="space-y-2">
            <li>
              <RouterLink to="/forum" class="text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 text-sm transition-colors">
                Foro principal
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/forum" class="text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 text-sm transition-colors">
                Categorías
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/create-thread" class="text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 text-sm transition-colors">
                Crear hilo
              </RouterLink>
            </li>
          </ul>
        </div>

        <!-- Legal -->
        <div>
          <h3 class="text-sm font-semibold text-gray-900 dark:text-white mb-4">Legal</h3>
          <ul class="space-y-2">
            <li>
              <RouterLink to="/privacy" class="text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 text-sm transition-colors">
                Política de privacidad
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/terms" class="text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 text-sm transition-colors">
                Términos de servicio
            </RouterLink>
            </li>
            <li>
              <RouterLink to="/cookies" class="text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 text-sm transition-colors">
                Política de cookies
              </RouterLink>
            </li>
          </ul>
        </div>

        <!-- Social -->
        <div>
          <h3 class="text-sm font-semibold text-gray-900 dark:text-white mb-4">Conectar</h3>
          <div class="flex space-x-4">
            <a href="https://github.com/Vasak-OS" target="_blank" rel="noopener noreferrer" class="text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              <svg class="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.305-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/>
              </svg>
            </a>
            <a href="https://twitter.com/VasakOS" target="_blank" rel="noopener noreferrer" class="text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              <svg class="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M23 3a10.9 10.9 0 01-3.14 1.53 4.48 4.48 0 00-7.86 3v1A10.66 10.66 0 013 4s-4 9 5 13a11.64 11.64 0 01-7 2c9 5 20 0 20-12.5 0-.64-.13-1.26-.38-1.86a5.3 5.3 0 002.58-3.52 4.8 4.8 0 00-1.06 1.78 4.4 4.4 0 00-1.54-.11v.05a12.34 12.34 0 007.82 3.52 10.7 10.7 0 01-2.19-.88c.26.06.53.09.8.09 1.07 0 2.05-.14 3.03-.41a6.23 6.23 0 002.5-3.5 10.7 10.7 0 01-5.37 2.5 5.27 5.27 0 01-1.6-.04z"/>
              </svg>
            </a>
            <a href="https://discord.gg/VasakOS" target="_blank" rel="noopener noreferrer" class="text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              <svg class="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M20.317 4.37a19.791 19.791 0 00-4.885-1.515.074.074 0 00-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 00-5.487 0 12.64 12.64 0 01-.617-1.25.077.077 0 00-.079-.037A19.736 19.736 0 003.675 4.37a.07.07 0 00-.032.027C.533 9.046-.32 13.58.099 18.337a.083.083 0 00.031.055 20.2 20.2 0 004.92 1.485c1.984-.47 4.13-.436 6.14 0 2.003.43 4.279.466 6.213 0 2.003.43 4.279.466 6.213 0 2.12-1.255 3.305-3.077 3.868-4.87a.077.077 0 00-.078 0c-.602 1.198-1.76 2.144-3.613 2.43a.077.077 0 00-.031.055c.42 4.75 4.956 9.107 9.898 9.41a.077.077 0 00.078 0 .074.074 0 00.032-.027c.86-3.07 1.275-6.688 1.514-5.064a.077.077 0 00.031-.055 19.6 19.6 0 001.41-5.714.074.074 0 00-.031-.055zM8.228 15.31c-1.134-.695-1.593-1.584-1.727-2.582a.077.077 0 01.034-.12 13.756 13.756 0 002.561-.644.077.077 0 01.076.038c1.37.974 2.866 1.55 4.522 1.787a.077.077 0 01.032.127 12.634 12.634 0 01-.684 3.038.074.074 0 01-.106.018 13.28 13.28 0 01-3.807-1.202.077.077 0 01-.04-.122zM11.383 7.54a.078.078 0 01-.082.082 11.26 11.26 0 01-.742 1.997.077.077 0 01-.077.039 9.12 9.12 0 01-2.167-.646.077.077 0 01-.032-.122c.714-2.37 2.584-4.027 4.807-3.856a.077.077 0 01.082-.037 9.401 9.401 0 012.454 2.128.077.077 0 01-.033.125z"/>
              </svg>
            </a>
          </div>
        </div>
      </div>
      <div class="mt-8 border-t border-gray-200 dark:border-gray-700 pt-8">
        <p class="text-center text-gray-500 dark:text-gray-400 text-sm">
          &copy; {{ new Date().getFullYear() }} VasakOS Forum. Todos los derechos reservados.
        </p>
      </div>
    </div>
  </footer>
</template>

<style scoped>
/* Footer styles */
</style>
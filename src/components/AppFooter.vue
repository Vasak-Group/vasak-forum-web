<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <footer class="border-t border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
    <div class="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
      <div>
        <p class="text-sm font-semibold text-gray-900 dark:text-white">VasakOS <span class="text-indigo-600 dark:text-indigo-400">Forum</span></p>
        <p class="mt-1 max-w-md text-sm text-gray-500 dark:text-gray-400">
          Comunidad oficial de VasakOS. Compartí conocimiento, resolvé dudas y colaborá con otros usuarios.
        </p>
      </div>

      <nav class="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-gray-600 dark:text-gray-400" aria-label="Pie de página">
        <RouterLink to="/forum" class="transition-colors hover:text-indigo-600 dark:hover:text-indigo-400">Foro</RouterLink>
        <RouterLink to="/search" class="transition-colors hover:text-indigo-600 dark:hover:text-indigo-400">Buscar</RouterLink>
        <RouterLink to="/create-thread" class="transition-colors hover:text-indigo-600 dark:hover:text-indigo-400">Crear hilo</RouterLink>
        <RouterLink to="/profile" class="transition-colors hover:text-indigo-600 dark:hover:text-indigo-400">Mi perfil</RouterLink>
        <a href="https://github.com/Vasak-OS" target="_blank" rel="noopener noreferrer" class="transition-colors hover:text-indigo-600 dark:hover:text-indigo-400">GitHub</a>
      </nav>
    </div>

    <div class="border-t border-gray-200 py-4 dark:border-gray-800">
      <p class="text-center text-xs text-gray-500 dark:text-gray-400">
        &copy; {{ new Date().getFullYear() }} VasakOS Forum. Todos los derechos reservados.
      </p>
    </div>
  </footer>
</template>

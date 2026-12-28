<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <footer class="border-t border-line bg-bg">
    <div class="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
      <div>
        <p class="text-sm font-semibold text-tx">VasakOS <span class="text-primary">Forum</span></p>
        <p class="mt-1 max-w-md text-sm text-tx-muted">
          Comunidad oficial de VasakOS. Compartí conocimiento, resolvé dudas y colaborá con otros usuarios.
        </p>
      </div>

      <nav class="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-tx-muted" aria-label="Pie de página">
        <RouterLink to="/forum" class="transition-colors hover:text-primary">Foro</RouterLink>
        <RouterLink to="/resources" class="transition-colors hover:text-primary">Recursos</RouterLink>
        <RouterLink to="/search" class="transition-colors hover:text-primary">Buscar</RouterLink>
        <RouterLink to="/create-thread" class="transition-colors hover:text-primary">Crear hilo</RouterLink>
        <RouterLink to="/profile" class="transition-colors hover:text-primary">Mi perfil</RouterLink>
        <a href="https://github.com/Vasak-OS" target="_blank" rel="noopener noreferrer" class="transition-colors hover:text-primary">GitHub</a>
      </nav>
    </div>

    <div class="border-t border-line py-4">
      <p class="text-center text-xs text-tx-muted">
        &copy; {{ new Date().getFullYear() }} VasakOS Forum. Todos los derechos reservados.
      </p>
    </div>
  </footer>
</template>

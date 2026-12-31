<script setup lang="ts">
// Wrapper unico de iconos. Uso: <Icon name="eye" class="w-4 h-4 text-tx-muted" />
// El tamanio y el color se controlan con clases Tailwind (Lucide hereda color
// via currentColor). `size` es opcional para casos puntuales sin clase.
import { icons, type IconName } from '@/lib/icons'

defineProps<{
  name: IconName
  size?: number | string
}>()
</script>

<template>
  <component :is="icons[name]" :size="size" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import Icon from '@/components/Icon.vue'
import type { IconName } from '@/lib/icons'

const props = defineProps<{ name?: string | null }>()

// Mapea el string de categoria que manda el backend (category.icon / forum.icon)
// a un icono del mapa central. Lo desconocido cae en message-circle.
const categoryIcons: Record<string, IconName> = {
  megaphone: 'megaphone',
  chat: 'message-circle',
  'help-circle': 'help-circle',
  code: 'code',
  coffee: 'coffee',
}

const iconName = computed<IconName>(() => categoryIcons[props.name ?? ''] ?? 'message-circle')
</script>

<template>
  <Icon :name="iconName" class="h-5 w-5" />
</template>

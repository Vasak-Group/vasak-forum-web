<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { userApi } from '@/api/endpoints'
import type { User } from '@/types'

interface Props {
  modelValue: string
  disabled?: boolean
  placeholder?: string
}

const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'mention', user: User): void
}>()

const textareaRef = ref<HTMLTextAreaElement | null>(null)
const suggestions = ref<User[]>([])
const selectedIndex = ref(-1)
const showSuggestions = ref(false)
const mentionQuery = ref('')
const mentionStart = ref(-1)
const isComposing = ref(false)

function updateValue(value: string) {
  emit('update:modelValue', value)
}

function handleInput(e: Event) {
  const target = e.target as HTMLTextAreaElement
  const value = target.value
  const cursorPos = target.selectionStart

  updateValue(value)

  // Check for @ mention trigger
  const beforeCursor = value.slice(0, cursorPos)
  const lastAtIndex = beforeCursor.lastIndexOf('@')

  if (lastAtIndex !== -1) {
    const afterAt = beforeCursor.slice(lastAtIndex + 1)
    // Only trigger if there's no space after @ and we're not in the middle of a word
    if (!/\s/.test(afterAt) && (lastAtIndex === 0 || /\s/.test(beforeCursor.slice(lastAtIndex - 1, lastAtIndex)))) {
      mentionStart.value = lastAtIndex
      mentionQuery.value = afterAt
      showSuggestions.value = true
      searchUsers(afterAt)
      return
    }
  }

  // Close suggestions
  showSuggestions.value = false
  mentionStart.value = -1
  mentionQuery.value = ''
}

async function searchUsers(query: string) {
  if (query.length < 1) {
    suggestions.value = []
    return
  }
  try {
    const response = await userApi.list({ page: 1, per_page: 10 })
    const allUsers = response.data
    suggestions.value = allUsers.filter((u: User) =>
      u.username.toLowerCase().includes(query.toLowerCase()) ||
      (u.display_name && u.display_name.toLowerCase().includes(query.toLowerCase()))
    ).slice(0, 8)
    selectedIndex.value = 0
  } catch (err) {
    console.error('Error searching users:', err)
    suggestions.value = []
  }
}

function handleKeydown(e: KeyboardEvent) {
  if (!showSuggestions.value || suggestions.value.length === 0) return

  switch (e.key) {
    case 'ArrowDown':
      e.preventDefault()
      selectedIndex.value = Math.min(selectedIndex.value + 1, suggestions.value.length - 1)
      break
    case 'ArrowUp':
      e.preventDefault()
      selectedIndex.value = Math.max(selectedIndex.value - 1, 0)
      break
    case 'Enter':
    case 'Tab':
      e.preventDefault()
      if (selectedIndex.value >= 0 && selectedIndex.value < suggestions.value.length) {
        insertMention(suggestions.value[selectedIndex.value])
      }
      break
    case 'Escape':
      closeSuggestions()
      break
  }
}

function insertMention(user: User) {
  const textarea = textareaRef.value
  if (!textarea) return

  const value = textarea.value
  const cursorPos = textarea.selectionStart
  const beforeCursor = value.slice(0, cursorPos)
  const afterCursor = value.slice(cursorPos)

  // Find the @ position
  const atIndex = beforeCursor.lastIndexOf('@')
  if (atIndex === -1) return

  const mentionText = `@${user.username} `
  const newValue = beforeCursor.slice(0, atIndex) + mentionText + afterCursor
  const newCursorPos = atIndex + mentionText.length

  updateValue(newValue)

  // Update textarea value and cursor position
  nextTick(() => {
    textarea.value = newValue
    textarea.selectionStart = newCursorPos
    textarea.selectionEnd = newCursorPos
    textarea.focus()
  })

  closeSuggestions()
  emit('mention', user)
}

function closeSuggestions() {
  showSuggestions.value = false
  mentionStart.value = -1
  mentionQuery.value = ''
  selectedIndex.value = -1
}

function handleFocus() {
  if (mentionQuery.value && suggestions.value.length > 0) {
    showSuggestions.value = true
  }
}

function handleBlur() {
  // Delay to allow click on suggestion
  setTimeout(() => {
    closeSuggestions()
  }, 200)
}

function handleCompositionStart() {
  isComposing.value = true
}

function handleCompositionEnd(e: CompositionEvent) {
  isComposing.value = false
  // Handle the composed text as input
  handleInput({ target: e.target } as unknown as Event)
}

onMounted(() => {
  document.addEventListener('click', handleDocumentClick)
})

onUnmounted(() => {
  document.removeEventListener('click', handleDocumentClick)
})

function handleDocumentClick(e: MouseEvent) {
  const target = e.target as HTMLElement
  if (textareaRef.value && !textareaRef.value.contains(target) && !target.closest('.mentions-suggestions')) {
    closeSuggestions()
  }
}
</script>

<template>
  <div class="mentions-autocomplete relative">
    <textarea
      ref="textareaRef"
      :value="modelValue"
      @input="handleInput"
      :disabled="disabled"
      :placeholder="placeholder"
      class="input resize-y font-mono text-sm w-full"
      @keydown="handleKeydown"
      @focus="handleFocus"
      @blur="handleBlur"
      @compositionstart="handleCompositionStart"
      @compositionend="handleCompositionEnd"
      :aria-expanded="showSuggestions && suggestions.length > 0"
      :aria-controls="showSuggestions ? 'mentions-suggestions' : undefined"
      :aria-activedescendant="selectedIndex >= 0 ? `mention-option-${selectedIndex}` : undefined"
    ></textarea>

    <div
      v-if="showSuggestions && suggestions.length > 0"
      id="mentions-suggestions"
      class="mentions-suggestions absolute z-50 mt-1 w-full max-h-48 overflow-y-auto bg-surface border border-line rounded-lg shadow-lg"
      role="listbox"
    >
      <div
        v-for="(user, index) in suggestions"
        :key="user.id"
        :id="`mention-option-${index}`"
        class="px-3 py-2 hover:bg-veil cursor-pointer flex items-center gap-2"
        :class="{ 'bg-veil-strong': index === selectedIndex }"
        role="option"
        :aria-selected="index === selectedIndex"
        @mousedown.prevent="insertMention(user)"
      >
        <img
          v-if="user.avatar_url"
          :src="user.avatar_url"
          :alt="user.username"
          class="h-6 w-6 rounded-full object-cover"
        />
        <span v-else class="grid h-6 w-6 place-items-center rounded-full bg-primary-soft text-xs font-medium text-primary">
          {{ user.username.charAt(0).toUpperCase() }}
        </span>
        <div class="flex-1 min-w-0">
          <p class="text-sm font-medium text-tx truncate">@{{ user.username }}</p>
          <p v-if="user.display_name" class="text-xs text-tx-muted truncate">{{ user.display_name }}</p>
        </div>
      </div>
      <div v-if="suggestions.length === 0 && mentionQuery" class="px-3 py-2 text-center text-xs text-tx-muted">
        No se encontraron usuarios para "@{{ mentionQuery }}"
      </div>
    </div>
  </div>
</template>

<style scoped>
.mentions-suggestions {
  animation: fadeIn 0.1s ease-out;
}
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(-4px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
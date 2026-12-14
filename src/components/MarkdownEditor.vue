<script setup lang="ts">
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { 
  faBold, faItalic, faStrikethrough, faCode, 
  faHeading, faListUl, faListOl, faQuoteLeft,
  faLink, faImage, faTable, faUndo, faRedo,
  faEye, faCodeBranch, faColumns, faXmark
} from '@fortawesome/free-solid-svg-icons'
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'

interface Props {
  modelValue: string
  placeholder?: string
  mentionsEnabled?: boolean
  rows?: number
}

interface Emits {
  (e: 'update:modelValue', value: string): void
  (e: 'mention', query: string): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

const textareaRef = ref<HTMLTextAreaElement | null>(null)
const previewRef = ref<HTMLDivElement | null>(null)
const showPreview = ref(false)
const showHelp = ref(false)
const mentionQuery = ref('')
const showMentions = ref(false)
const mentionIndex = ref(-1)

const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0
const modifierKey = isMac ? 'metaKey' : 'ctrlKey'

interface ToolbarButton {
  icon?: IconDefinition
  shortcut?: string
  title?: string
  tag?: string
  sample?: string
  type?: 'separator'
  action?: 'undo' | 'redo'
}

const toolbarButtons: ToolbarButton[] = [
  { icon: faBold, shortcut: 'B', title: 'Negrita (Ctrl+B)', tag: '**', sample: 'texto en negrita' },
  { icon: faItalic, shortcut: 'I', title: 'Cursiva (Ctrl+I)', tag: '*', sample: 'texto en cursiva' },
  { icon: faStrikethrough, shortcut: 'S', title: 'Tachado (Ctrl+Shift+S)', tag: '~~', sample: 'texto tachado' },
  { icon: faCode, shortcut: 'K', title: 'Código en línea (Ctrl+K)', tag: '`', sample: 'código' },
  { type: 'separator' },
  { icon: faHeading, shortcut: '1', title: 'Encabezado 1 (Ctrl+1)', tag: '# ', sample: 'Encabezado' },
  { icon: faListUl, shortcut: '2', title: 'Lista (Ctrl+2)', tag: '- ', sample: 'elemento' },
  { icon: faListOl, shortcut: '3', title: 'Lista numerada (Ctrl+3)', tag: '1. ', sample: 'elemento' },
  { icon: faQuoteLeft, shortcut: 'Q', title: 'Cita (Ctrl+Q)', tag: '> ', sample: 'cita' },
  { type: 'separator' },
  { icon: faLink, shortcut: 'L', title: 'Enlace (Ctrl+L)', tag: '[]()', sample: 'enlace' },
  { icon: faImage, shortcut: 'P', title: 'Imagen (Ctrl+P)', tag: '![]()', sample: 'imagen' },
  { icon: faTable, shortcut: 'T', title: 'Tabla (Ctrl+T)', tag: '\n| Encabezado 1 | Encabezado 2 |\n| --- | --- |\n| Celda 1 | Celda 2 |\n', sample: '' },
  { type: 'separator' },
  { icon: faUndo, shortcut: 'Z', title: 'Deshacer (Ctrl+Z)', action: 'undo' },
  { icon: faRedo, shortcut: 'Y', title: 'Rehacer (Ctrl+Y)', action: 'redo' },
]

const history = ref<string[]>([])
const historyIndex = ref(-1)

const saveToHistory = () => {
  const value = props.modelValue
  if (historyIndex.value < history.value.length - 1) {
    history.value = history.value.slice(0, historyIndex.value + 1)
  }
  if (history.value.length === 0 || history.value[history.value.length - 1] !== value) {
    history.value.push(value)
    if (history.value.length > 50) history.value.shift()
    else historyIndex.value++
  }
}

const handleInput = (e: Event) => {
  const target = e.target as HTMLTextAreaElement
  saveToHistory()
  emit('update:modelValue', target.value)
}

const insertAtCursor = (text: string, sample?: string) => {
  const textarea = textareaRef.value
  if (!textarea) return
  
  const start = textarea.selectionStart
  const end = textarea.selectionEnd
  const selected = textarea.value.substring(start, end)
  const replacement = sample && !selected ? sample : selected
  const newText = textarea.value.substring(0, start) + text.replace('sample', replacement) + textarea.value.substring(end)
  
  textarea.value = newText
  saveToHistory()
  
  // Move cursor
  const newPos = start + text.indexOf('sample') + (selected ? selected.length : (sample?.length || 0))
  textarea.setSelectionRange(newPos, newPos)
  textarea.focus()
  
  emit('update:modelValue', newText)
}

const wrapSelection = (before: string, after: string = '') => {
  const textarea = textareaRef.value
  if (!textarea) return
  
  const start = textarea.selectionStart
  const end = textarea.selectionEnd
  const selected = textarea.value.substring(start, end)
  
  const newText = textarea.value.substring(0, start) + before + selected + after + textarea.value.substring(end)
  textarea.value = newText
  saveToHistory()
  
  if (selected) {
    textarea.setSelectionRange(start + before.length, start + before.length + selected.length)
  } else {
    textarea.setSelectionRange(start + before.length, start + before.length)
  }
  textarea.focus()
  emit('update:modelValue', newText)
}

const handleKeydown = (e: KeyboardEvent) => {
  if (!e[modifierKey]) return
  
  const shortcuts: Record<string, () => void> = {
    'b': () => wrapSelection('**', '**'),
    'i': () => wrapSelection('*', '*'),
    's': () => e.shiftKey && wrapSelection('~~', '~~'),
    'k': () => wrapSelection('`', '`'),
    'q': () => insertAtCursor('> '),
    'l': () => insertAtCursor('[]()', 'enlace'),
    'p': () => insertAtCursor('![]()', 'imagen'),
    'z': () => { e.preventDefault(); undo() },
    'y': () => { e.preventDefault(); redo() },
  }
  
  const handler = shortcuts[e.key.toLowerCase()]
  if (handler) {
    e.preventDefault()
    handler()
  }
  
  // Number shortcuts for headings
  if (['1', '2', '3', '4', '5', '6'].includes(e.key)) {
    e.preventDefault()
    insertAtCursor('# '.repeat(parseInt(e.key)) + ' ', 'Encabezado')
  }
}

const undo = () => {
  if (historyIndex.value > 0) {
    historyIndex.value--
    const value = history.value[historyIndex.value]
    emit('update:modelValue', value)
    nextTick(() => {
      if (textareaRef.value) {
        textareaRef.value.setSelectionRange(value.length, value.length)
      }
    })
  }
}

const redo = () => {
  if (historyIndex.value < history.value.length - 1) {
    historyIndex.value++
    const value = history.value[historyIndex.value]
    emit('update:modelValue', value)
    nextTick(() => {
      if (textareaRef.value) {
        textareaRef.value.setSelectionRange(value.length, value.length)
      }
    })
  }
}

watch(() => props.modelValue, (val) => {
  if (historyIndex.value === history.value.length - 1) {
    saveToHistory()
  }
})

onMounted(() => {
  if (props.modelValue && history.value.length === 0) {
    history.value = [props.modelValue]
    historyIndex.value = 0
  }
})

const renderMarkdown = (text: string): string => {
  return text
    .replace(/^### (.*$)/gim, '<h3>$1</h3>')
    .replace(/^## (.*$)/gim, '<h2>$1</h2>')
    .replace(/^# (.*$)/gim, '<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/gim, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/gim, '<em>$1</em>')
    .replace(/~~(.+?)~~/gim, '<del>$1</del>')
    .replace(/`(.+?)`/gim, '<code>$1</code>')
    .replace(/> (.+)/gim, '<blockquote>$1</blockquote>')
    .replace(/!\[(.*?)\]\((.*?)\)/gim, '<img src="$2" alt="$1" class="max-w-full h-auto rounded" />')
    .replace(/\[(.*?)\]\((.*?)\)/gim, '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-primary hover:underline">$1</a>')
    .replace(/\n/gim, '<br>')
    .replace(/\| (.*?) \| (.*?) \|/gim, '<table class="w-full border-collapse"><thead><tr><th class="border p-2">$1</th><th class="border p-2">$2</th></tr></thead><tbody></tbody></table>')
}

const previewHTML = computed(() => renderMarkdown(props.modelValue))

const togglePreview = () => {
  showPreview.value = !showPreview.value
}

const insertMention = (username: string) => {
  const textarea = textareaRef.value
  if (!textarea) return
  
  const start = textarea.selectionStart
  const end = textarea.selectionEnd
  const before = textarea.value.substring(0, start)
  const after = textarea.value.substring(end)
  
  // Remove the @query part
  const atIndex = before.lastIndexOf('@')
  const newBefore = atIndex >= 0 ? before.substring(0, atIndex) : before
  
  const newText = newBefore + '@' + username + ' ' + after
  textarea.value = newText
  saveToHistory()
  
  const newPos = newBefore.length + username.length + 2
  textarea.setSelectionRange(newPos, newPos)
  textarea.focus()
  emit('update:modelValue', newText)
  showMentions.value = false
  mentionQuery.value = ''
}

const handleMentionKeydown = (e: KeyboardEvent) => {
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    mentionIndex.value = Math.min(mentionIndex.value + 1, 4)
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    mentionIndex.value = Math.max(mentionIndex.value - 1, -1)
  } else if (e.key === 'Enter' || e.key === 'Tab') {
    e.preventDefault()
    // In a real implementation, this would use the actual mentions list
    insertMention('usuario')
  } else if (e.key === 'Escape') {
    showMentions.value = false
  }
}

const checkMentions = (value: string, cursorPos: number) => {
  const beforeCursor = value.substring(0, cursorPos)
  const atMatch = beforeCursor.match(/@(\w*)$/)
  if (atMatch) {
    mentionQuery.value = atMatch[1]
    showMentions.value = true
    mentionIndex.value = -1
  } else {
    showMentions.value = false
  }
}

const canUndo = computed(() => historyIndex.value > 0)
const canRedo = computed(() => historyIndex.value < history.value.length - 1)
</script>

<template>
  <div class="markdown-editor">
    <!-- Toolbar -->
    <div class="editor-toolbar flex flex-wrap items-center gap-2 p-2 border-b border-line rounded-t-xl" style="background-color: var(--color-bg);">
      <div v-for="(btn, i) in toolbarButtons" :key="i" class="flex items-center gap-2">
        <template v-if="btn.type === 'separator'">
          <div class="w-px h-6 mx-1 bg-line"></div>
        </template>
        <template v-else-if="btn.action">
          <button
            type="button"
            :class="['toolbar-btn p-1.5 rounded transition-colors']"
            @click="btn.action === 'undo' ? undo : redo"
            :title="btn.title"
            :disabled="btn.action === 'undo' ? !canUndo : !canRedo"
          >
            <FontAwesomeIcon :icon="btn.icon!" class="h-4 w-4" />
            <kbd class="hidden xs:inline ml-1 text-[10px] px-1 py-0.5 bg-veil rounded">{{ btn.shortcut }}</kbd>
          </button>
        </template>
        <template v-else>
          <button
            type="button"
            class="toolbar-btn p-1.5 rounded transition-colors"
            @click="insertAtCursor(btn.tag || '', btn.sample)"
            :title="btn.title"
          >
            <FontAwesomeIcon :icon="btn.icon!" class="h-4 w-4" />
            <kbd class="hidden xs:inline ml-1 text-[10px] px-1 py-0.5 bg-veil rounded">{{ btn.shortcut }}</kbd>
          </button>
        </template>
      </div>
      
      <div class="flex-1"></div>
      
      <!-- View toggle -->
      <div class="flex items-center gap-2">
        <button
          type="button"
          class="toolbar-btn p-1.5 rounded transition-colors"
          @click="togglePreview"
          :class="{ 'bg-primary/10 text-primary': showPreview }"
          title="Vista previa"
        >
          <FontAwesomeIcon :icon="showPreview ? faCodeBranch : faEye" class="h-4 w-4" />
        </button>
        <button
          type="button"
          class="toolbar-btn p-1.5 rounded transition-colors"
          @click="showHelp = !showHelp"
          title="Ayuda Markdown"
        >
          <FontAwesomeIcon :icon="faColumns" class="h-4 w-4" />
        </button>
      </div>
    </div>

    <!-- Editor area -->
    <div class="relative" :class="{ 'split-view': showPreview }">
      <!-- Editor -->
      <div class="editor-pane" :class="{ 'half': showPreview }">
        <div class="editor-container border border-line rounded-b-xl" style="background-color: var(--color-bg);">
          <textarea
            ref="textareaRef"
            v-model="props.modelValue"
            @input="handleInput"
            @keydown="handleKeydown"
            @keyup="checkMentions(props.modelValue, ($event.target as HTMLTextAreaElement).selectionStart)"
            :placeholder="props.placeholder"
            :rows="props.rows || 15"
            class="editor-textarea w-full h-full resize-none border-none bg-transparent text-tx placeholder:text-tx-muted focus:outline-none font-mono text-sm leading-relaxed"
            spellcheck="false"
          ></textarea>
        
        <!-- Mentions dropdown -->
        <div v-if="showMentions" class="mentions-dropdown absolute z-20 w-48 bg-surface border border-line rounded-lg shadow-lg mt-1">
          <div 
            v-for="(user, idx) in ['usuario1', 'usuario2', 'usuario3', 'usuario4', 'usuario5']" 
            :key="user"
            class="px-3 py-2 hover:bg-veil cursor-pointer text-sm"
            :class="{ 'bg-veil': idx === mentionIndex }"
            @click="insertMention(user)"
          >
            <span class="text-primary">@</span>{{ user }}
          </div>
        </div>
      </div>
    </div>

      <!-- Preview -->
      <div v-if="showPreview" class="preview-pane half border-l border-line" style="background-color: var(--color-bg);">
        <div class="p-4 overflow-auto h-full markdown-preview">
          <div v-html="previewHTML"></div>
        </div>
      </div>
    </div>

    <!-- Help modal -->
    <Transition>
      <div v-if="showHelp" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
        <div class="bg-surface rounded-xl shadow-xl max-w-2xl w-full max-h-[80vh] overflow-auto">
          <div class="p-4 border-b border-line flex items-center justify-between">
            <h3 class="text-lg font-semibold text-tx">Guía rápida de Markdown</h3>
            <button @click="showHelp = false" class="text-tx-muted hover:text-tx">
              <FontAwesomeIcon icon="xmark" class="h-5 w-5" />
            </button>
          </div>
          <div class="p-4 space-y-4 text-sm">
            <div class="grid grid-cols-2 gap-2">
              <div><kbd class="bg-veil px-2 py-1 rounded">**texto**</kbd> <span class="text-tx-muted">Negrita</span></div>
              <div><kbd class="bg-veil px-2 py-1 rounded">*texto*</kbd> <span class="text-tx-muted">Cursiva</span></div>
              <div><kbd class="bg-veil px-2 py-1 rounded">~~texto~~</kbd> <span class="text-tx-muted">Tachado</span></div>
              <div><kbd class="bg-veil px-2 py-1 rounded">`codigo`</kbd> <span class="text-tx-muted">Código inline</span></div>
              <div><kbd class="bg-veil px-2 py-1 rounded"># Encabezado</kbd> <span class="text-tx-muted">Encabezado</span></div>
              <div><kbd class="bg-veil px-2 py-1 rounded">- Item</kbd> <span class="text-tx-muted">Lista</span></div>
              <div><kbd class="bg-veil px-2 py-1 rounded">1. Item</kbd> <span class="text-tx-muted">Lista numerada</span></div>
              <div><kbd class="bg-veil px-2 py-1 rounded">> Cita</kbd> <span class="text-tx-muted">Blockquote</span></div>
              <div><kbd class="bg-veil px-2 py-1 rounded">[texto](url)</kbd> <span class="text-tx-muted">Enlace</span></div>
              <div><kbd class="bg-veil px-2 py-1 rounded">![alt](url)</kbd> <span class="text-tx-muted">Imagen</span></div>
              <div><kbd class="bg-veil px-2 py-1 rounded">`codigo`</kbd> <span class="text-tx-muted">Código bloque</span></div>
            </div>
            <p class="text-xs text-tx-muted">Atajos: <kbd class="bg-veil px-1.5 py-0.5 rounded">Ctrl+B</kbd> Negrita, <kbd class="bg-veil px-1.5 py-0.5 rounded">Ctrl+I</kbd> Cursiva, <kbd class="bg-veil px-1.5 py-0.5 rounded">Ctrl+K</kbd> Código, <kbd class="bg-veil px-1.5 py-0.5 rounded">Ctrl+1-6</kbd> Encabezados</p>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.editor-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem;
  border-bottom: 1px solid var(--border-line);
  background-color: var(--bg-veil-50);
  border-top-left-radius: 0.75rem;
  border-top-right-radius: 0.75rem;
}

.toolbar-btn {
  padding: 0.375rem;
  border-radius: 0.375rem;
  transition: color 0.2s, background-color 0.2s;
  color: var(--text-muted);
  background-color: var(--color-bg);
}

.toolbar-btn:hover {
  color: var(--text);
  background-color: var(--color-veil);
}

.editor-pane {
  position: relative;
  flex: 1;
  min-height: 200px;
}

.half {
  width: 50%;
}

.split-view {
  display: flex;
}

.editor-textarea {
  width: 100%;
  height: 100%;
  resize: none;
  border: none;
  background: transparent;
  color: var(--text);
  font-family: monospace;
  font-size: 0.875rem;
  line-height: 1.6;
}

.editor-textarea::placeholder {
  color: var(--text-muted);
}

.editor-textarea:focus {
  outline: none;
}

.markdown-preview {
  /* prose prose-sm max-w-none text-tx - custom prose styles below */
}

.markdown-preview h1 { font-size: 1.25rem; font-weight: 700; margin-bottom: 0.5rem; }
.markdown-preview h2 { font-size: 1.125rem; font-weight: 600; margin-bottom: 0.5rem; margin-top: 1rem; }
.markdown-preview h3 { font-size: 1rem; font-weight: 600; margin-bottom: 0.25rem; margin-top: 0.75rem; }
.markdown-preview p { margin-bottom: 0.5rem; }
.markdown-preview ul { list-style: disc; padding-left: 1.5rem; margin-bottom: 0.5rem; }
.markdown-preview ol { list-style: decimal; padding-left: 1.5rem; margin-bottom: 0.5rem; }
.markdown-preview ul li, .markdown-preview ol li { margin-bottom: 0.25rem; }
.markdown-preview blockquote { border-left: 4px solid var(--primary); padding-left: 1rem; font-style: italic; color: var(--text-muted); margin: 0.5rem 0; }
.markdown-preview code { background-color: var(--bg-veil); padding: 0.25rem 0.375rem; border-radius: 0.25rem; font-size: 0.875rem; font-family: monospace; }
.markdown-preview pre { background-color: var(--bg-veil); padding: 0.75rem; border-radius: 0.375rem; overflow-x: auto; margin: 0.5rem 0; }
.markdown-preview pre code { background: transparent; padding: 0; font-size: 0.875rem; }
.markdown-preview a { color: var(--primary); }
.markdown-preview a:hover { text-decoration: underline; }
.markdown-preview img { max-width: 100%; height: auto; border-radius: 0.375rem; margin: 0.5rem 0; }
.markdown-preview table { width: 100%; border-collapse: collapse; margin: 0.5rem 0; }
.markdown-preview th, .markdown-preview td { border: 1px solid var(--border-line); padding: 0.5rem; }
.markdown-preview th { background-color: var(--bg-veil); font-weight: 600; }

.mentions-dropdown {
  position: absolute;
  z-index: 20;
  width: 12rem;
  background-color: var(--surface);
  border: 1px solid var(--border-line);
  border-radius: 0.5rem;
  box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
  margin-top: 0.25rem;
}

.mentions-dropdown div {
  padding: 0.5rem 0.75rem;
  cursor: pointer;
  font-size: 0.875rem;
}

.mentions-dropdown div:hover {
  background-color: var(--bg-veil);
}

.mentions-dropdown div.active {
  background-color: var(--bg-veil);
}

@media (max-width: 640px) {
  .split-view {
    @apply flex-col;
  }
  .half {
    @apply w-full;
  }
}
</style>
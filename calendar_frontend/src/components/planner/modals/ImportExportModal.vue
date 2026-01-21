<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ModalShell from './ModalShell.vue'
import { useCalendarStore } from '@/stores/calendar'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ (e: 'close'): void }>()

const store = useCalendarStore()

const text = ref('')
const message = ref<string | null>(null)
const isError = ref(false)

watch(
  () => props.open,
  (open) => {
    if (!open) return
    text.value = store.exportJSON()
    message.value = null
    isError.value = false
  },
)

const downloadHref = computed(() => {
  const blob = new Blob([text.value], { type: 'application/json' })
  return URL.createObjectURL(blob)
})

function doImport() {
  const res = store.importJSON(text.value)
  if (res.ok) {
    isError.value = false
    message.value = 'Imported successfully.'
    return
  }
  isError.value = true
  message.value = res.error
}

function doExportCopy() {
  navigator.clipboard?.writeText(text.value)
  isError.value = false
  message.value = 'Copied to clipboard.'
}
</script>

<template>
  <ModalShell :open="props.open" title="Import / Export" @close="emit('close')">
    <div class="space-y-3">
      <div class="text-xs text-skyParty-muted">
        Export your schedule, import it later, or reset to defaults. Stored locally in your browser.
      </div>

      <textarea
        v-model="text"
        rows="10"
        class="w-full rounded-xl bg-white/5 p-3 font-mono text-xs text-white ring-1 ring-white/10 focus:ring-2 focus:ring-primary/60"
      />

      <div v-if="message" class="rounded-xl p-3 ring-1" :class="isError ? 'bg-error/15 ring-error/30' : 'bg-success/15 ring-success/30'">
        <div class="text-sm font-semibold" :class="isError ? 'text-error' : 'text-success'">
          {{ message }}
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <a
          class="rounded-xl bg-white/5 px-3 py-2 text-sm font-semibold text-white ring-1 ring-white/10 hover:bg-white/10"
          :href="downloadHref"
          download="smart-calendar-export.json"
        >
          Download JSON
        </a>
        <button
          class="rounded-xl bg-white/5 px-3 py-2 text-sm font-semibold text-white ring-1 ring-white/10 hover:bg-white/10"
          @click="doExportCopy"
        >
          Copy
        </button>
        <button
          class="rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-white shadow-glow hover:bg-primary/90"
          @click="doImport"
        >
          Import
        </button>
        <button
          class="rounded-xl bg-error px-3 py-2 text-sm font-semibold text-white hover:bg-error/90"
          @click="store.resetToDefaults()"
        >
          Reset to defaults
        </button>
      </div>
    </div>
  </ModalShell>
</template>

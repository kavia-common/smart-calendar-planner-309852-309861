<script setup lang="ts">
const props = defineProps<{
  open: boolean
  title: string
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

function onBackdrop(e: MouseEvent) {
  if (e.target === e.currentTarget) emit('close')
}
</script>

<template>
  <teleport to="body">
    <div v-if="props.open" class="fixed inset-0 z-50">
      <div class="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div class="absolute inset-0 overflow-auto p-3 sm:p-6" @mousedown="onBackdrop">
        <div
          class="mx-auto w-full max-w-xl rounded-2xl bg-skyParty-surface shadow-pop ring-1 ring-white/10"
        >
          <div class="flex items-start justify-between gap-3 border-b border-white/10 p-4">
            <div>
              <div class="text-sm font-semibold text-white">{{ props.title }}</div>
              <div class="mt-0.5 text-xs text-skyParty-muted">
                Playful scheduling, serious productivity.
              </div>
            </div>

            <button
              class="rounded-xl bg-white/5 px-3 py-2 text-xs font-semibold text-white ring-1 ring-white/10 hover:bg-white/10"
              @click="emit('close')"
            >
              Close
            </button>
          </div>

          <div class="p-4">
            <slot />
          </div>
        </div>
      </div>
    </div>
  </teleport>
</template>

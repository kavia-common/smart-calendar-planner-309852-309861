<script setup lang="ts">
import { computed } from 'vue'
import dayjs from 'dayjs'
import { useCalendarStore } from '@/stores/calendar'
import type { CalendarEvent } from '@/types/calendar'

const props = defineProps<{
  event: CalendarEvent
  startMin: number
  endMin: number
  conflict: boolean
}>()

const emit = defineEmits<{
  (e: 'edit', id: string): void
  (e: 'startMove', ev: PointerEvent, event: CalendarEvent): void
  (e: 'startResize', ev: PointerEvent, event: CalendarEvent): void
}>()

const store = useCalendarStore()
const cat = computed(() => store.categoryById.get(props.event.categoryId))

const topPct = computed(() => (props.startMin / (24 * 60)) * 100)
const heightPct = computed(() => (Math.max(15, props.endMin - props.startMin) / (24 * 60)) * 100)

const timeLabel = computed(() => {
  const s = dayjs(props.event.start)
  const e = dayjs(props.event.end)
  return `${s.format('HH:mm')}–${e.format('HH:mm')}`
})

function onClick() {
  emit('edit', props.event.id)
}
</script>

<template>
  <div
    class="absolute left-1 right-1 rounded-2xl p-2 text-xs shadow-pop ring-1"
    :class="props.conflict ? 'bg-error/15 ring-error/30' : 'bg-white/10 ring-white/10'"
    :style="{ top: `${topPct}%`, height: `${heightPct}%` }"
  >
    <div
      class="absolute inset-0 cursor-grab rounded-2xl"
      @pointerdown="emit('startMove', $event, props.event)"
      @click.stop="onClick"
    />
    <div class="relative flex min-h-full flex-col justify-between gap-1">
      <div class="min-w-0">
        <div class="flex items-center gap-2">
          <span class="h-2 w-2 rounded-full" :style="{ backgroundColor: cat?.color ?? '#94A3B8' }" />
          <span class="truncate font-semibold text-white">{{ props.event.title }}</span>
          <span v-if="props.event.reminder !== 'none'" class="text-secondary">
            {{ props.event.reminder === 'bell' ? '🔔' : '•' }}
          </span>
        </div>
        <div class="mt-0.5 text-[10px] text-skyParty-muted">{{ timeLabel }}</div>
      </div>

      <div class="flex items-center justify-between">
        <div v-if="props.conflict" class="text-[10px] font-semibold text-error">Conflict</div>
        <div v-else class="text-[10px] font-semibold text-success">OK</div>

        <!-- resize handle -->
        <div
          class="relative z-10 h-4 w-10 cursor-ns-resize rounded-lg bg-white/10 ring-1 ring-white/10 hover:bg-white/20"
          @pointerdown.stop="emit('startResize', $event, props.event)"
          title="Resize"
        />
      </div>
    </div>
  </div>
</template>

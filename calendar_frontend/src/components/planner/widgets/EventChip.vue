<script setup lang="ts">
import { computed } from 'vue'
import dayjs from 'dayjs'
import { useCalendarStore } from '@/stores/calendar'
import type { CalendarEvent } from '@/types/calendar'

const props = defineProps<{ event: CalendarEvent }>()
const store = useCalendarStore()

const cat = computed(() => store.categoryById.get(props.event.categoryId))
const conflicts = computed(() => store.getConflicts(props.event).length > 0)

const timeLabel = computed(() => {
  const s = dayjs(props.event.start)
  const e = dayjs(props.event.end)
  return `${s.format('HH:mm')}–${e.format('HH:mm')}`
})
</script>

<template>
  <div
    class="flex cursor-pointer items-center justify-between gap-2 rounded-xl px-2 py-1 text-xs ring-1 hover:brightness-110"
    :class="conflicts ? 'bg-error/15 ring-error/30' : 'bg-white/5 ring-white/10'"
  >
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

    <div v-if="conflicts" class="text-[10px] font-semibold text-error">!</div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import dayjs from 'dayjs'
import { useCalendarStore } from '@/stores/calendar'
import { clampToDayMinutes } from '@/utils/datetime'
import type { CalendarEvent } from '@/types/calendar'
import EventBlock from '@/components/planner/widgets/EventBlock.vue'

const props = defineProps<{ anchor: dayjs.Dayjs }>()
const emit = defineEmits<{
  (e: 'create', startISO?: string): void
  (e: 'edit', id: string): void
}>()

const store = useCalendarStore()

const day = computed(() => props.anchor.startOf('day'))
const dayEnd = computed(() => props.anchor.endOf('day'))

const eventsInDay = computed(() => {
  return store.filteredEvents.filter((e) => {
    const s = dayjs(e.start)
    const en = dayjs(e.end)
    return s.isBefore(dayEnd.value) && en.isAfter(day.value)
  })
})

function minutesSinceStart(iso: string) {
  return clampToDayMinutes(dayjs(iso).diff(day.value, 'minute'))
}

const blocks = computed(() =>
  eventsInDay.value.map((e) => ({
    e,
    startMin: minutesSinceStart(e.start),
    endMin: minutesSinceStart(e.end),
  })),
)

const gridRef = ref<HTMLElement | null>(null)

const drag = ref<null | {
  id: string
  mode: 'move' | 'resize'
  startMin: number
  endMin: number
}>(null)

function getMinutesFromY(clientY: number) {
  const el = gridRef.value
  if (!el) return 0
  const rect = el.getBoundingClientRect()
  const y = clientY - rect.top
  const mins = (y / rect.height) * (24 * 60)
  return clampToDayMinutes(Math.round(mins / 15) * 15)
}

function onStartMove(e: PointerEvent, ev: CalendarEvent) {
  drag.value = { id: ev.id, mode: 'move', startMin: minutesSinceStart(ev.start), endMin: minutesSinceStart(ev.end) }
  ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
}

function onStartResize(e: PointerEvent, ev: CalendarEvent) {
  drag.value = { id: ev.id, mode: 'resize', startMin: minutesSinceStart(ev.start), endMin: minutesSinceStart(ev.end) }
  ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
}

function onPointerMove(e: PointerEvent) {
  if (!drag.value) return
  const curMin = getMinutesFromY(e.clientY)
  if (drag.value.mode === 'move') {
    const dur = Math.max(15, drag.value.endMin - drag.value.startMin)
    const newStart = curMin
    const newEnd = clampToDayMinutes(newStart + dur)
    drag.value = { ...drag.value, startMin: newStart, endMin: newEnd }
  } else {
    const newEnd = clampToDayMinutes(Math.max(drag.value.startMin + 15, curMin))
    drag.value = { ...drag.value, endMin: newEnd }
  }
}

function onPointerUp() {
  if (!drag.value) return
  const d = drag.value
  const startISO = day.value.add(d.startMin, 'minute').toISOString()
  const endISO = day.value.add(d.endMin, 'minute').toISOString()
  store.updateEvent(d.id, { start: startISO, end: endISO })
  drag.value = null
}

function onGridDblClick(e: MouseEvent) {
  const min = getMinutesFromY(e.clientY)
  emit('create', day.value.add(min, 'minute').toISOString())
}

function isConflicting(ev: CalendarEvent) {
  return store.getConflicts(ev).length > 0
}
</script>

<template>
  <div class="space-y-3">
    <div class="rounded-xl bg-white/5 px-3 py-2 text-xs font-semibold text-white ring-1 ring-white/10">
      {{ day.format('dddd • MMM D, YYYY') }}
    </div>

    <div
      ref="gridRef"
      class="relative h-[32rem] select-none rounded-2xl bg-white/5 ring-1 ring-white/10"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @dblclick="onGridDblClick"
    >
      <div class="absolute inset-0">
        <div v-for="h in 24" :key="h" class="h-[calc(32rem/24)] border-b border-white/5" />
      </div>

      <div class="absolute inset-0 p-2">
        <EventBlock
          v-for="b in blocks"
          :key="b.e.id"
          :event="b.e"
          :startMin="drag?.id === b.e.id ? drag.startMin : b.startMin"
          :endMin="drag?.id === b.e.id ? drag.endMin : b.endMin"
          :conflict="isConflicting(b.e)"
          @edit="emit('edit', b.e.id)"
          @startMove="onStartMove"
          @startResize="onStartResize"
        />
      </div>
    </div>

    <div class="text-xs text-skyParty-muted">
      Drag to move. Resize from the bottom handle. Double-click empty grid to create an event.
    </div>
  </div>
</template>

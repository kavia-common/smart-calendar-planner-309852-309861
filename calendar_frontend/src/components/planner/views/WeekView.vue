<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import dayjs from 'dayjs'
import { useCalendarStore } from '@/stores/calendar'
import { clampToDayMinutes, getWeekDays, minutesToLabel, overlaps } from '@/utils/datetime'
import type { CalendarEvent } from '@/types/calendar'
import EventBlock from '@/components/planner/widgets/EventBlock.vue'

const props = defineProps<{ anchor: dayjs.Dayjs }>()
const emit = defineEmits<{
  (e: 'create', startISO?: string): void
  (e: 'edit', id: string): void
}>()

const store = useCalendarStore()

const days = computed(() => getWeekDays(props.anchor))
const hours = Array.from({ length: 24 }, (_, i) => i)

const dayStart = computed(() => days.value[0].startOf('day'))
const weekStart = computed(() => days.value[0].startOf('day'))
const weekEnd = computed(() => days.value[6].endOf('day'))

const eventsInWeek = computed(() => {
  return store.filteredEvents.filter((e) => {
    const s = dayjs(e.start)
    const en = dayjs(e.end)
    return s.isBefore(weekEnd.value) && en.isAfter(weekStart.value)
  })
})

function minutesSinceDayStart(iso: string, day: dayjs.Dayjs) {
  const d0 = day.startOf('day')
  return clampToDayMinutes(dayjs(iso).diff(d0, 'minute'))
}

function eventBlocksByDay(day: dayjs.Dayjs) {
  const d0 = day.startOf('day')
  const d1 = day.endOf('day')
  return eventsInWeek.value
    .filter((e) => dayjs(e.start).isBefore(d1) && dayjs(e.end).isAfter(d0))
    .map((e) => {
      const startMin = minutesSinceDayStart(e.start, day)
      const endMin = minutesSinceDayStart(e.end, day)
      return { e, startMin, endMin }
    })
}

const drag = ref<null | {
  id: string
  mode: 'move' | 'resize'
  dayIndex: number
  startMin: number
  endMin: number
  pointerStartY: number
  pointerStartX: number
}>(null)

const gridRef = ref<HTMLElement | null>(null)

function getDayIndexFromX(clientX: number) {
  const el = gridRef.value
  if (!el) return 0
  const rect = el.getBoundingClientRect()
  const x = clientX - rect.left
  const colW = rect.width / 7
  return Math.max(0, Math.min(6, Math.floor(x / colW)))
}

function getMinutesFromY(clientY: number) {
  const el = gridRef.value
  if (!el) return 0
  const rect = el.getBoundingClientRect()
  const y = clientY - rect.top
  const mins = (y / rect.height) * (24 * 60)
  // snap to 15 min
  return clampToDayMinutes(Math.round(mins / 15) * 15)
}

function onStartMove(e: PointerEvent, ev: CalendarEvent) {
  const dayIdx = getDayIndexFromX(e.clientX)
  const day = days.value[dayIdx]
  drag.value = {
    id: ev.id,
    mode: 'move',
    dayIndex: dayIdx,
    startMin: minutesSinceDayStart(ev.start, day),
    endMin: minutesSinceDayStart(ev.end, day),
    pointerStartY: e.clientY,
    pointerStartX: e.clientX,
  }
  ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
}

function onStartResize(e: PointerEvent, ev: CalendarEvent) {
  const dayIdx = getDayIndexFromX(e.clientX)
  const day = days.value[dayIdx]
  drag.value = {
    id: ev.id,
    mode: 'resize',
    dayIndex: dayIdx,
    startMin: minutesSinceDayStart(ev.start, day),
    endMin: minutesSinceDayStart(ev.end, day),
    pointerStartY: e.clientY,
    pointerStartX: e.clientX,
  }
  ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
}

function onPointerMove(e: PointerEvent) {
  if (!drag.value) return
  const curDayIdx = getDayIndexFromX(e.clientX)
  const curMin = getMinutesFromY(e.clientY)

  const d = drag.value
  if (d.mode === 'move') {
    const dur = Math.max(15, d.endMin - d.startMin)
    const newStart = clampToDayMinutes(curMin)
    const newEnd = clampToDayMinutes(newStart + dur)

    drag.value = { ...d, dayIndex: curDayIdx, startMin: newStart, endMin: newEnd }
  } else {
    const newEnd = clampToDayMinutes(Math.max(d.startMin + 15, curMin))
    drag.value = { ...d, dayIndex: curDayIdx, endMin: newEnd }
  }
}

function onPointerUp() {
  if (!drag.value) return

  const d = drag.value
  const day = days.value[d.dayIndex].startOf('day')
  const startISO = day.add(d.startMin, 'minute').toISOString()
  const endISO = day.add(d.endMin, 'minute').toISOString()

  store.updateEvent(d.id, { start: startISO, end: endISO })
  drag.value = null
}

function onGridDblClick(e: MouseEvent) {
  const dayIdx = getDayIndexFromX(e.clientX)
  const min = getMinutesFromY(e.clientY)
  const day = days.value[dayIdx].startOf('day').add(min, 'minute')
  emit('create', day.toISOString())
}

function isConflicting(ev: CalendarEvent) {
  return store.getConflicts(ev).length > 0
}

onBeforeUnmount(() => {
  drag.value = null
})
</script>

<template>
  <div class="space-y-3">
    <div class="grid grid-cols-[64px_1fr] gap-2">
      <div class="text-xs font-semibold text-skyParty-muted">Time</div>
      <div class="grid grid-cols-7 gap-2">
        <div
          v-for="d in days"
          :key="d.toISOString()"
          class="rounded-xl bg-white/5 px-2 py-2 text-xs font-semibold text-white ring-1 ring-white/10"
        >
          <div class="flex items-center justify-between">
            <div>{{ d.format('ddd') }}</div>
            <div class="text-skyParty-muted">{{ d.format('MMM D') }}</div>
          </div>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-[64px_1fr] gap-2">
      <div class="space-y-2">
        <div
          v-for="h in hours"
          :key="h"
          class="h-16 text-right text-[10px] font-semibold text-skyParty-muted"
        >
          {{ String(h).padStart(2, '0') }}:00
        </div>
      </div>

      <div
        ref="gridRef"
        class="relative grid h-[24rem] grid-cols-7 gap-2 select-none"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
        @dblclick="onGridDblClick"
      >
        <div v-for="d in days" :key="d.toISOString()" class="relative rounded-2xl bg-white/5 ring-1 ring-white/10">
          <!-- hour lines -->
          <div class="absolute inset-0">
            <div v-for="h in 24" :key="h" class="h-[calc(24rem/24)] border-b border-white/5" />
          </div>

          <!-- events -->
          <div class="absolute inset-0 p-1">
            <EventBlock
              v-for="b in eventBlocksByDay(d)"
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
      </div>
    </div>

    <div class="text-xs text-skyParty-muted">
      Drag to move. Drag the bottom handle to resize. Double-click empty grid to create an event.
    </div>
  </div>
</template>

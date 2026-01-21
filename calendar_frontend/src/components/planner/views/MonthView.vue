<script setup lang="ts">
import { computed } from 'vue'
import dayjs from 'dayjs'
import { useCalendarStore } from '@/stores/calendar'
import { getMonthGridDays, toISODate, withinDay } from '@/utils/datetime'
import EventChip from '@/components/planner/widgets/EventChip.vue'

const props = defineProps<{ anchor: dayjs.Dayjs }>()
const emit = defineEmits<{
  (e: 'create', startISO?: string): void
  (e: 'edit', id: string): void
}>()

const store = useCalendarStore()

const days = computed(() => getMonthGridDays(props.anchor))
const monthKey = computed(() => props.anchor.format('YYYY-MM'))

const dayEvents = computed(() => {
  const map = new Map<string, ReturnType<typeof store.filteredEvents.value.filter>>()
  for (const d of days.value) {
    const key = toISODate(d)
    map.set(
      key,
      store.filteredEvents.filter((e) => withinDay(e.start, e.end, d)),
    )
  }
  return map
})

const weekdayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function onDayCellClick(d: dayjs.Dayjs) {
  // Prefill start time at 09:00 on that day for month quick create
  emit('create', d.startOf('day').add(9, 'hour').toISOString())
}
</script>

<template>
  <div>
    <div class="grid grid-cols-7 gap-2">
      <div v-for="w in weekdayLabels" :key="w" class="px-2 py-1 text-xs font-semibold text-skyParty-muted">
        {{ w }}
      </div>
    </div>

    <div class="mt-2 grid grid-cols-7 gap-2">
      <button
        v-for="d in days"
        :key="`${monthKey}-${d.format('YYYY-MM-DD')}`"
        type="button"
        class="group min-h-[110px] rounded-2xl bg-white/5 p-2 text-left ring-1 ring-white/10 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-primary/60"
        @click="onDayCellClick(d)"
      >
        <div class="flex items-center justify-between">
          <div class="text-xs font-semibold" :class="d.month() === props.anchor.month() ? 'text-white' : 'text-skyParty-muted'">
            {{ d.date() }}
          </div>
          <div v-if="d.isSame(dayjs(), 'day')" class="rounded-full bg-primary/20 px-2 py-0.5 text-[10px] font-semibold text-primary">
            Today
          </div>
        </div>

        <div class="mt-2 space-y-1">
          <EventChip
            v-for="e in (dayEvents.get(d.format('YYYY-MM-DD')) ?? []).slice(0, 3)"
            :key="e.id"
            :event="e"
            @click.stop="emit('edit', e.id)"
          />
          <div
            v-if="(dayEvents.get(d.format('YYYY-MM-DD')) ?? []).length > 3"
            class="text-[10px] font-semibold text-skyParty-muted"
          >
            +{{ (dayEvents.get(d.format('YYYY-MM-DD')) ?? []).length - 3 }} more
          </div>
        </div>
      </button>
    </div>
  </div>
</template>

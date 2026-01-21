<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import dayjs from 'dayjs'
import ModalShell from './ModalShell.vue'
import { useCalendarStore } from '@/stores/calendar'
import type { CategoryId, ReminderKind } from '@/types/calendar'
import { labelToMinutes, minutesToLabel } from '@/utils/datetime'

const props = defineProps<{
  open: boolean
  editingEventId: string | null
  prefillStartISO: string | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const store = useCalendarStore()

const editingEvent = computed(() =>
  props.editingEventId ? store.events.find((e) => e.id === props.editingEventId) ?? null : null,
)

const state = reactive({
  title: '',
  description: '',
  location: '',
  categoryId: 'work' as CategoryId,
  date: dayjs().format('YYYY-MM-DD'),
  startTime: '09:00',
  endTime: '10:00',
  reminder: 'dot' as ReminderKind,
  errors: [] as string[],
  conflicts: [] as { id: string; title: string }[],
})

function setFromISO(startISO: string, endISO?: string) {
  const start = dayjs(startISO)
  const end = endISO ? dayjs(endISO) : start.add(60, 'minute')
  state.date = start.format('YYYY-MM-DD')
  state.startTime = start.format('HH:mm')
  state.endTime = end.format('HH:mm')
}

watch(
  () => props.open,
  (open) => {
    if (!open) return
    state.errors = []
    state.conflicts = []

    if (editingEvent.value) {
      const e = editingEvent.value
      state.title = e.title
      state.description = e.description ?? ''
      state.location = e.location ?? ''
      state.categoryId = e.categoryId
      state.reminder = e.reminder
      setFromISO(e.start, e.end)
    } else {
      state.title = ''
      state.description = ''
      state.location = ''
      state.categoryId = 'work'
      state.reminder = 'dot'
      if (props.prefillStartISO) setFromISO(props.prefillStartISO)
      else setFromISO(dayjs().startOf('hour').toISOString())
    }
  },
)

const startISO = computed(() => dayjs(`${state.date}T${state.startTime}:00`).toISOString())
const endISO = computed(() => dayjs(`${state.date}T${state.endTime}:00`).toISOString())

function quickDuration(minutes: number) {
  const sM = labelToMinutes(state.startTime)
  if (sM == null) return
  const eM = sM + minutes
  state.endTime = minutesToLabel(eM)
}

function save() {
  state.errors = []
  state.conflicts = []

  if (editingEvent.value) {
    const res = store.updateEvent(editingEvent.value.id, {
      title: state.title,
      description: state.description,
      location: state.location,
      categoryId: state.categoryId,
      start: startISO.value,
      end: endISO.value,
      reminder: state.reminder,
    })
    if (!res.ok) {
      state.errors = res.errors
      return
    }
    state.conflicts = res.conflicts.map((c) => ({ id: c.id, title: c.title }))
    emit('close')
    return
  }

  const res = store.createEvent({
    title: state.title,
    description: state.description,
    location: state.location,
    categoryId: state.categoryId,
    start: startISO.value,
    end: endISO.value,
    reminder: state.reminder,
  })
  if (!res.ok) {
    state.errors = res.errors
    return
  }
  state.conflicts = res.conflicts.map((c) => ({ id: c.id, title: c.title }))
  emit('close')
}

function remove() {
  if (!editingEvent.value) return
  store.deleteEvent(editingEvent.value.id)
  emit('close')
}
</script>

<template>
  <ModalShell
    :open="props.open"
    :title="editingEvent ? 'Edit event' : 'New event'"
    @close="emit('close')"
  >
    <div class="space-y-4">
      <div v-if="state.errors.length" class="rounded-xl bg-error/15 p-3 ring-1 ring-error/30">
        <div class="text-sm font-semibold text-error">Fix these:</div>
        <ul class="mt-1 list-disc space-y-1 pl-5 text-sm text-white/90">
          <li v-for="e in state.errors" :key="e">{{ e }}</li>
        </ul>
      </div>

      <div
        v-if="state.conflicts.length"
        class="rounded-xl bg-amber-500/15 p-3 ring-1 ring-amber-400/30"
      >
        <div class="text-sm font-semibold text-amber-300">Heads up: conflicts detected</div>
        <div class="mt-1 text-xs text-skyParty-muted">
          These overlap the time range (saved anyway, shown with red indicator).
        </div>
        <ul class="mt-2 list-disc space-y-1 pl-5 text-sm text-white/90">
          <li v-for="c in state.conflicts" :key="c.id">{{ c.title }}</li>
        </ul>
      </div>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div class="sm:col-span-2">
          <label class="text-xs font-semibold text-skyParty-muted">Title</label>
          <input
            v-model="state.title"
            class="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white ring-1 ring-white/10 focus:ring-2 focus:ring-primary/60"
            placeholder="e.g. Brainstorm: Sky Party!"
          />
        </div>

        <div>
          <label class="text-xs font-semibold text-skyParty-muted">Date</label>
          <input
            v-model="state.date"
            type="date"
            class="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white ring-1 ring-white/10 focus:ring-2 focus:ring-primary/60"
          />
        </div>

        <div>
          <label class="text-xs font-semibold text-skyParty-muted">Category</label>
          <select
            v-model="state.categoryId"
            class="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white ring-1 ring-white/10 focus:ring-2 focus:ring-primary/60"
          >
            <option v-for="c in store.categories" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </div>

        <div>
          <label class="text-xs font-semibold text-skyParty-muted">Start</label>
          <input
            v-model="state.startTime"
            type="time"
            class="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white ring-1 ring-white/10 focus:ring-2 focus:ring-primary/60"
          />
        </div>

        <div>
          <label class="text-xs font-semibold text-skyParty-muted">End</label>
          <input
            v-model="state.endTime"
            type="time"
            class="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white ring-1 ring-white/10 focus:ring-2 focus:ring-primary/60"
          />
        </div>

        <div class="sm:col-span-2 flex flex-wrap gap-2">
          <button
            class="rounded-xl bg-white/5 px-3 py-2 text-xs font-semibold text-white ring-1 ring-white/10 hover:bg-white/10"
            @click="quickDuration(30)"
          >
            +30m
          </button>
          <button
            class="rounded-xl bg-white/5 px-3 py-2 text-xs font-semibold text-white ring-1 ring-white/10 hover:bg-white/10"
            @click="quickDuration(60)"
          >
            +1h
          </button>
          <button
            class="rounded-xl bg-white/5 px-3 py-2 text-xs font-semibold text-white ring-1 ring-white/10 hover:bg-white/10"
            @click="quickDuration(90)"
          >
            +90m
          </button>
        </div>

        <div class="sm:col-span-2">
          <label class="text-xs font-semibold text-skyParty-muted">Location (optional)</label>
          <input
            v-model="state.location"
            class="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white ring-1 ring-white/10 focus:ring-2 focus:ring-primary/60"
            placeholder="e.g. Rooftop / Zoom"
          />
        </div>

        <div class="sm:col-span-2">
          <label class="text-xs font-semibold text-skyParty-muted">Description (optional)</label>
          <textarea
            v-model="state.description"
            rows="3"
            class="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white ring-1 ring-white/10 focus:ring-2 focus:ring-primary/60"
            placeholder="Notes…"
          />
        </div>

        <div class="sm:col-span-2">
          <label class="text-xs font-semibold text-skyParty-muted">Reminder (UI only)</label>
          <div class="mt-1 flex flex-wrap gap-2">
            <label class="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white/5 px-3 py-2 ring-1 ring-white/10">
              <input v-model="state.reminder" type="radio" value="none" class="text-primary" />
              <span class="text-sm text-white">None</span>
            </label>
            <label class="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white/5 px-3 py-2 ring-1 ring-white/10">
              <input v-model="state.reminder" type="radio" value="dot" class="text-primary" />
              <span class="text-sm text-white">Dot</span>
            </label>
            <label class="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white/5 px-3 py-2 ring-1 ring-white/10">
              <input v-model="state.reminder" type="radio" value="bell" class="text-primary" />
              <span class="text-sm text-white">Bell</span>
            </label>
          </div>
        </div>
      </div>

      <div class="flex items-center justify-between gap-3 pt-2">
        <button
          v-if="editingEvent"
          class="rounded-xl bg-error px-3 py-2 text-sm font-semibold text-white hover:bg-error/90"
          @click="remove"
        >
          Delete
        </button>
        <div v-else />

        <div class="flex items-center gap-2">
          <button
            class="rounded-xl bg-white/5 px-3 py-2 text-sm font-semibold text-white ring-1 ring-white/10 hover:bg-white/10"
            @click="emit('close')"
          >
            Cancel
          </button>
          <button
            class="rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-white shadow-glow hover:bg-primary/90"
            @click="save"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  </ModalShell>
</template>

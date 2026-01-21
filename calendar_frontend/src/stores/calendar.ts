import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import dayjs from 'dayjs'
import { v4 as uuidv4 } from 'uuid'
import type { CalendarEvent, Category, CategoryId, ReminderKind } from '@/types/calendar'
import { overlaps } from '@/utils/datetime'

const STORAGE_KEY = 'smart-calendar-planner:v1'

type PersistedState = {
  events: CalendarEvent[]
  categories: Category[]
}

const defaultCategories: Category[] = [
  { id: 'work', name: 'Work', color: '#3B82F6' },
  { id: 'personal', name: 'Personal', color: '#A855F7' },
  { id: 'health', name: 'Health', color: '#22C55E' },
  { id: 'social', name: 'Social', color: '#F59E0B' },
  { id: 'focus', name: 'Focus', color: '#06B6D4' },
]

function seedEvents(now = dayjs()): CalendarEvent[] {
  const baseDay = now.startOf('day')
  const mk = (
    title: string,
    cat: CategoryId,
    startHour: number,
    durMins: number,
    reminder: ReminderKind = 'dot',
  ): CalendarEvent => {
    const start = baseDay.add(startHour, 'hour')
    const end = start.add(durMins, 'minute')
    const ts = now.toISOString()
    return {
      id: uuidv4(),
      title,
      categoryId: cat,
      start: start.toISOString(),
      end: end.toISOString(),
      reminder,
      description: '',
      location: '',
      createdAt: ts,
      updatedAt: ts,
    }
  }

  return [
    mk('Sky Standup', 'work', 9, 30, 'dot'),
    mk('Gym', 'health', 18, 60, 'bell'),
    {
      ...mk('Dinner w/ friends', 'social', 20, 90, 'dot'),
      start: baseDay.add(1, 'day').add(20, 'hour').toISOString(),
      end: baseDay.add(1, 'day').add(21, 'hour').add(30, 'minute').toISOString(),
    },
  ]
}

function safeParse(raw: string | null): PersistedState | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as PersistedState
    if (!parsed || !Array.isArray(parsed.events) || !Array.isArray(parsed.categories)) return null
    return parsed
  } catch {
    return null
  }
}

// PUBLIC_INTERFACE
export const useCalendarStore = defineStore('calendar', () => {
  /** Calendar store managing events, filtering, and persistence. */
  const categories = ref<Category[]>([...defaultCategories])
  const events = ref<CalendarEvent[]>(seedEvents())

  const selectedCategoryIds = ref<Set<CategoryId>>(new Set(categories.value.map((c) => c.id)))
  const searchQuery = ref<string>('')

  const activeEventId = ref<string | null>(null)

  const persisted = safeParse(localStorage.getItem(STORAGE_KEY))
  if (persisted) {
    categories.value = persisted.categories?.length ? persisted.categories : [...defaultCategories]
    events.value = persisted.events ?? []
    selectedCategoryIds.value = new Set(categories.value.map((c) => c.id))
  }

  watch(
    () => ({ categories: categories.value, events: events.value }),
    (v) => {
      const state: PersistedState = { categories: v.categories, events: v.events }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    },
    { deep: true },
  )

  const categoryById = computed(() => {
    const map = new Map<CategoryId, Category>()
    for (const c of categories.value) map.set(c.id, c)
    return map
  })

  const filteredEvents = computed(() => {
    const q = searchQuery.value.trim().toLowerCase()
    const activeCats = selectedCategoryIds.value

    return events.value
      .filter((e) => activeCats.has(e.categoryId))
      .filter((e) => {
        if (!q) return true
        return (
          e.title.toLowerCase().includes(q) ||
          (e.description ?? '').toLowerCase().includes(q) ||
          (e.location ?? '').toLowerCase().includes(q)
        )
      })
      .slice()
      .sort((a, b) => dayjs(a.start).valueOf() - dayjs(b.start).valueOf())
  })

  function validateEventInput(input: {
    title: string
    categoryId: CategoryId
    start: string
    end: string
  }): string[] {
    const errors: string[] = []
    if (!input.title.trim()) errors.push('Title is required.')
    if (!categoryById.value.get(input.categoryId)) errors.push('Category is invalid.')
    const s = dayjs(input.start)
    const e = dayjs(input.end)
    if (!s.isValid()) errors.push('Start date/time is invalid.')
    if (!e.isValid()) errors.push('End date/time is invalid.')
    if (s.isValid() && e.isValid() && !s.isBefore(e)) errors.push('End must be after start.')
    return errors
  }

  function getConflicts(candidate: { id?: string; start: string; end: string }): CalendarEvent[] {
    return events.value.filter((e) => {
      if (candidate.id && e.id === candidate.id) return false
      return overlaps(e.start, e.end, candidate.start, candidate.end)
    })
  }

  // PUBLIC_INTERFACE
  function createEvent(payload: {
    title: string
    description?: string
    location?: string
    categoryId: CategoryId
    start: string
    end: string
    reminder: ReminderKind
  }): { ok: true; event: CalendarEvent; conflicts: CalendarEvent[] } | { ok: false; errors: string[] } {
    /** Create an event and return conflicts for UI. */
    const errors = validateEventInput(payload)
    if (errors.length) return { ok: false, errors }

    const ts = new Date().toISOString()
    const ev: CalendarEvent = {
      id: uuidv4(),
      title: payload.title.trim(),
      description: payload.description?.trim() ?? '',
      location: payload.location?.trim() ?? '',
      categoryId: payload.categoryId,
      start: dayjs(payload.start).toISOString(),
      end: dayjs(payload.end).toISOString(),
      reminder: payload.reminder,
      createdAt: ts,
      updatedAt: ts,
    }

    const conflicts = getConflicts(ev)
    events.value.push(ev)
    return { ok: true, event: ev, conflicts }
  }

  // PUBLIC_INTERFACE
  function updateEvent(
    id: string,
    patch: Partial<Omit<CalendarEvent, 'id' | 'createdAt'>> & { start?: string; end?: string },
  ):
    | { ok: true; event: CalendarEvent; conflicts: CalendarEvent[] }
    | { ok: false; errors: string[] } {
    /** Update an existing event and return conflicts for UI. */
    const idx = events.value.findIndex((e) => e.id === id)
    if (idx < 0) return { ok: false, errors: ['Event not found.'] }

    const current = events.value[idx]
    const updated: CalendarEvent = {
      ...current,
      ...patch,
      title: (patch.title ?? current.title).trim(),
      description: (patch.description ?? current.description ?? '').trim(),
      location: (patch.location ?? current.location ?? '').trim(),
      start: dayjs(patch.start ?? current.start).toISOString(),
      end: dayjs(patch.end ?? current.end).toISOString(),
      updatedAt: new Date().toISOString(),
    }

    const errors = validateEventInput({
      title: updated.title,
      categoryId: updated.categoryId,
      start: updated.start,
      end: updated.end,
    })
    if (errors.length) return { ok: false, errors }

    const conflicts = getConflicts(updated)
    events.value.splice(idx, 1, updated)
    return { ok: true, event: updated, conflicts }
  }

  // PUBLIC_INTERFACE
  function deleteEvent(id: string): void {
    /** Delete an event by id. */
    events.value = events.value.filter((e) => e.id !== id)
    if (activeEventId.value === id) activeEventId.value = null
  }

  // PUBLIC_INTERFACE
  function toggleCategory(id: CategoryId): void {
    /** Toggle category filter on/off. */
    const next = new Set(selectedCategoryIds.value)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    selectedCategoryIds.value = next
  }

  // PUBLIC_INTERFACE
  function setAllCategories(enabled: boolean): void {
    /** Enable or disable all categories in the filter. */
    selectedCategoryIds.value = enabled ? new Set(categories.value.map((c) => c.id)) : new Set()
  }

  // PUBLIC_INTERFACE
  function exportJSON(): string {
    /** Export persisted state to JSON string. */
    const state: PersistedState = { categories: categories.value, events: events.value }
    return JSON.stringify(state, null, 2)
  }

  // PUBLIC_INTERFACE
  function importJSON(json: string): { ok: true } | { ok: false; error: string } {
    /** Import state from JSON string, validating minimal structure. */
    try {
      const parsed = JSON.parse(json) as PersistedState
      if (!parsed || !Array.isArray(parsed.events) || !Array.isArray(parsed.categories)) {
        return { ok: false, error: 'Invalid file format.' }
      }
      categories.value = parsed.categories.length ? parsed.categories : [...defaultCategories]
      events.value = parsed.events ?? []
      selectedCategoryIds.value = new Set(categories.value.map((c) => c.id))
      return { ok: true }
    } catch {
      return { ok: false, error: 'Could not parse JSON.' }
    }
  }

  // PUBLIC_INTERFACE
  function resetToDefaults(): void {
    /** Reset categories + events to sensible defaults. */
    categories.value = [...defaultCategories]
    events.value = seedEvents()
    selectedCategoryIds.value = new Set(categories.value.map((c) => c.id))
    searchQuery.value = ''
    activeEventId.value = null
    localStorage.removeItem(STORAGE_KEY)
  }

  // PUBLIC_INTERFACE
  function setActiveEvent(id: string | null): void {
    /** Set active/selected event id for UI. */
    activeEventId.value = id
  }

  const activeEvent = computed(() => {
    if (!activeEventId.value) return null
    return events.value.find((e) => e.id === activeEventId.value) ?? null
  })

  return {
    categories,
    events,
    selectedCategoryIds,
    searchQuery,
    filteredEvents,

    activeEventId,
    activeEvent,

    categoryById,

    createEvent,
    updateEvent,
    deleteEvent,

    toggleCategory,
    setAllCategories,

    exportJSON,
    importJSON,
    resetToDefaults,
    setActiveEvent,

    getConflicts,
  }
})

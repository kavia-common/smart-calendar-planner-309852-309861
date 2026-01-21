<script setup lang="ts">
import { computed, ref } from 'vue'
import dayjs from 'dayjs'
import type { ViewMode } from '@/utils/datetime'
import { useCalendarStore } from '@/stores/calendar'
import TopNav from '@/components/planner/TopNav.vue'
import SidebarFilters from '@/components/planner/SidebarFilters.vue'
import MonthView from '@/components/planner/views/MonthView.vue'
import WeekView from '@/components/planner/views/WeekView.vue'
import DayView from '@/components/planner/views/DayView.vue'
import EventModal from '@/components/planner/modals/EventModal.vue'
import ImportExportModal from '@/components/planner/modals/ImportExportModal.vue'

const store = useCalendarStore()

const viewMode = ref<ViewMode>('month')
const anchor = ref(dayjs())

const isEventModalOpen = ref(false)
const isImportExportOpen = ref(false)

const editingEventId = ref<string | null>(null)
const prefillStartISO = ref<string | null>(null)

const headerLabel = computed(() => {
  if (viewMode.value === 'month') return anchor.value.format('MMMM YYYY')
  if (viewMode.value === 'week') {
    const start = anchor.value.startOf('isoWeek')
    const end = anchor.value.endOf('isoWeek')
    return `${start.format('MMM D')} – ${end.format('MMM D, YYYY')}`
  }
  return anchor.value.format('dddd, MMM D, YYYY')
})

function goToday() {
  anchor.value = dayjs()
}

function goPrev() {
  if (viewMode.value === 'month') anchor.value = anchor.value.subtract(1, 'month')
  else if (viewMode.value === 'week') anchor.value = anchor.value.subtract(1, 'week')
  else anchor.value = anchor.value.subtract(1, 'day')
}

function goNext() {
  if (viewMode.value === 'month') anchor.value = anchor.value.add(1, 'month')
  else if (viewMode.value === 'week') anchor.value = anchor.value.add(1, 'week')
  else anchor.value = anchor.value.add(1, 'day')
}

function openCreateModal(startISO?: string) {
  editingEventId.value = null
  prefillStartISO.value = startISO ?? null
  isEventModalOpen.value = true
}

function openEditModal(id: string) {
  editingEventId.value = id
  prefillStartISO.value = null
  isEventModalOpen.value = true
}

function closeEventModal() {
  isEventModalOpen.value = false
  editingEventId.value = null
  prefillStartISO.value = null
}

function openImportExport() {
  isImportExportOpen.value = true
}

function closeImportExport() {
  isImportExportOpen.value = false
}
</script>

<template>
  <div class="min-h-full">
    <div class="mx-auto flex min-h-full max-w-[1440px] flex-col px-3 py-3 sm:px-4 sm:py-4">
      <TopNav
        v-model:viewMode="viewMode"
        :title="headerLabel"
        :search="store.searchQuery"
        @update:search="store.searchQuery = $event"
        @prev="goPrev"
        @next="goNext"
        @today="goToday"
        @new="openCreateModal()"
        @importExport="openImportExport"
      />

      <div class="mt-3 grid flex-1 grid-cols-1 gap-3 lg:grid-cols-[320px_1fr]">
        <aside class="rounded-2xl bg-skyParty-surface/80 shadow-pop ring-1 ring-white/10 backdrop-blur">
          <SidebarFilters />
        </aside>

        <main class="rounded-2xl bg-skyParty-surface/80 shadow-pop ring-1 ring-white/10 backdrop-blur">
          <div class="p-3 sm:p-4">
            <MonthView
              v-if="viewMode === 'month'"
              :anchor="anchor"
              @create="openCreateModal"
              @edit="openEditModal"
            />
            <WeekView
              v-else-if="viewMode === 'week'"
              :anchor="anchor"
              @create="openCreateModal"
              @edit="openEditModal"
            />
            <DayView v-else :anchor="anchor" @create="openCreateModal" @edit="openEditModal" />
          </div>
        </main>
      </div>
    </div>

    <EventModal
      :open="isEventModalOpen"
      :editingEventId="editingEventId"
      :prefillStartISO="prefillStartISO"
      @close="closeEventModal"
    />

    <ImportExportModal :open="isImportExportOpen" @close="closeImportExport" />
  </div>
</template>

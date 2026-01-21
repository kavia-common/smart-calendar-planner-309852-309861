<script setup lang="ts">
import type { ViewMode } from '@/utils/datetime'

const props = defineProps<{
  viewMode: ViewMode
  title: string
  search: string
}>()

const emit = defineEmits<{
  (e: 'update:viewMode', v: ViewMode): void
  (e: 'update:search', v: string): void
  (e: 'prev'): void
  (e: 'next'): void
  (e: 'today'): void
  (e: 'new'): void
  (e: 'importExport'): void
}>()

function setMode(v: ViewMode) {
  emit('update:viewMode', v)
}
</script>

<template>
  <header
    class="rounded-2xl bg-skyParty-surface/80 p-3 shadow-pop ring-1 ring-white/10 backdrop-blur sm:p-4"
  >
    <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div class="flex items-center justify-between gap-3">
        <div>
          <div class="flex items-center gap-2">
            <div
              class="h-9 w-9 rounded-2xl bg-gradient-to-br from-primary/30 to-secondary/30 ring-1 ring-white/10"
            />
            <div>
              <div class="text-sm font-semibold text-white">Smart Calendar Planner</div>
              <div class="text-xs text-skyParty-muted">Sky Party edition</div>
            </div>
          </div>
        </div>

        <button
          class="inline-flex items-center rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-white shadow-glow hover:bg-primary/90"
          @click="emit('new')"
        >
          + New
        </button>
      </div>

      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:flex-1">
        <div class="flex items-center gap-2">
          <button
            class="rounded-xl bg-white/5 px-3 py-2 text-sm text-white ring-1 ring-white/10 hover:bg-white/10"
            @click="emit('prev')"
          >
            ‹
          </button>
          <button
            class="rounded-xl bg-white/5 px-3 py-2 text-sm text-white ring-1 ring-white/10 hover:bg-white/10"
            @click="emit('today')"
          >
            Today
          </button>
          <button
            class="rounded-xl bg-white/5 px-3 py-2 text-sm text-white ring-1 ring-white/10 hover:bg-white/10"
            @click="emit('next')"
          >
            ›
          </button>

          <div class="ml-2 text-sm font-semibold text-white">{{ props.title }}</div>
        </div>

        <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
          <div class="inline-flex rounded-xl bg-white/5 p-1 ring-1 ring-white/10">
            <button
              class="rounded-lg px-3 py-1.5 text-sm font-semibold"
              :class="
                viewMode === 'month'
                  ? 'bg-primary text-white shadow-glow'
                  : 'text-skyParty-muted hover:text-white'
              "
              @click="setMode('month')"
            >
              Month
            </button>
            <button
              class="rounded-lg px-3 py-1.5 text-sm font-semibold"
              :class="
                viewMode === 'week'
                  ? 'bg-primary text-white shadow-glow'
                  : 'text-skyParty-muted hover:text-white'
              "
              @click="setMode('week')"
            >
              Week
            </button>
            <button
              class="rounded-lg px-3 py-1.5 text-sm font-semibold"
              :class="
                viewMode === 'day'
                  ? 'bg-primary text-white shadow-glow'
                  : 'text-skyParty-muted hover:text-white'
              "
              @click="setMode('day')"
            >
              Day
            </button>
          </div>

          <input
            :value="search"
            class="w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white placeholder:text-skyParty-muted ring-1 ring-white/10 focus:outline-none focus:ring-2 focus:ring-primary/60 sm:w-72"
            placeholder="Search events…"
            @input="emit('update:search', ($event.target as HTMLInputElement).value)"
          />

          <button
            class="rounded-xl bg-white/5 px-3 py-2 text-sm text-white ring-1 ring-white/10 hover:bg-white/10"
            @click="emit('importExport')"
          >
            Import/Export
          </button>
        </div>
      </div>
    </div>
  </header>
</template>

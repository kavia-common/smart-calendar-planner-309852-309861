<script setup lang="ts">
import { computed } from 'vue'
import { useCalendarStore } from '@/stores/calendar'
import type { CategoryId } from '@/types/calendar'

const store = useCalendarStore()

const allEnabled = computed(() => store.selectedCategoryIds.size === store.categories.length)

function toggle(id: CategoryId) {
  store.toggleCategory(id)
}
</script>

<template>
  <div class="p-4">
    <div class="flex items-start justify-between gap-3">
      <div>
        <div class="text-sm font-semibold text-white">Filters</div>
        <div class="mt-0.5 text-xs text-skyParty-muted">Categories + quick actions</div>
      </div>

      <button
        class="rounded-xl bg-white/5 px-3 py-2 text-xs font-semibold text-white ring-1 ring-white/10 hover:bg-white/10"
        @click="store.resetToDefaults()"
      >
        Reset
      </button>
    </div>

    <div class="mt-4 rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
      <div class="flex items-center justify-between">
        <div class="text-xs font-semibold text-skyParty-muted">Categories</div>

        <button
          class="text-xs font-semibold"
          :class="allEnabled ? 'text-success' : 'text-primary'"
          @click="store.setAllCategories(!allEnabled)"
        >
          {{ allEnabled ? 'Disable all' : 'Enable all' }}
        </button>
      </div>

      <div class="mt-3 space-y-2">
        <label
          v-for="c in store.categories"
          :key="c.id"
          class="flex cursor-pointer items-center justify-between rounded-xl bg-white/5 px-3 py-2 ring-1 ring-white/10 hover:bg-white/10"
        >
          <div class="flex items-center gap-2">
            <span class="h-3 w-3 rounded-full" :style="{ backgroundColor: c.color }" />
            <span class="text-sm font-semibold text-white">{{ c.name }}</span>
          </div>

          <input
            type="checkbox"
            class="rounded border-white/20 bg-white/10 text-primary focus:ring-primary/60"
            :checked="store.selectedCategoryIds.has(c.id)"
            @change="toggle(c.id)"
          />
        </label>
      </div>
    </div>

    <div class="mt-4 rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
      <div class="text-xs font-semibold text-skyParty-muted">Legend</div>
      <div class="mt-2 space-y-1 text-xs text-skyParty-muted">
        <div class="flex items-center gap-2">
          <span class="inline-block h-2 w-2 rounded-full bg-error" />
          Conflicting event (time overlap)
        </div>
        <div class="flex items-center gap-2">
          <span class="inline-block h-2 w-2 rounded-full bg-success" />
          Drag/resize applied
        </div>
        <div class="flex items-center gap-2">
          <span class="inline-block h-2 w-2 rounded-full bg-secondary" />
          Reminder indicator (UI only)
        </div>
      </div>
    </div>

    <div class="mt-4 rounded-2xl bg-gradient-to-br from-primary/10 to-secondary/10 p-3 ring-1 ring-white/10">
      <div class="text-sm font-semibold text-white">Tips</div>
      <ul class="mt-2 list-disc space-y-1 pl-5 text-xs text-skyParty-muted">
        <li>Click empty cells to create events.</li>
        <li>Drag events in Week/Day to move them.</li>
        <li>Resize from bottom edge in Week/Day.</li>
      </ul>
    </div>
  </div>
</template>

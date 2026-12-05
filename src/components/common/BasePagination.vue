<template>
  <nav
    v-if="shouldRender"
    class="pagination-bar"
    :class="{ 'is-embedded': embedded }"
    :aria-label="ariaLabel"
  >
    <div class="pagination-info">
      Showing <strong>{{ startItem }}</strong>–<strong>{{ endItem }}</strong> of <strong>{{ totalItems.toLocaleString() }}</strong> {{ itemLabel }}
    </div>

    <div class="pagination-controls">
      <button
        class="pagination-btn"
        type="button"
        :disabled="loading || currentPage <= 1"
        aria-label="Previous page"
        @click="selectPage(currentPage - 1)"
      >
        <IconChevronLeft :size="15" />
        <span>Previous</span>
      </button>

      <div class="page-numbers">
        <template v-for="(page, index) in displayedPages" :key="`${page}-${index}`">
          <span v-if="page === '...'" class="page-ellipsis">…</span>
          <button
            v-else
            class="page-number-btn"
            :class="{ active: currentPage === page }"
            type="button"
            :disabled="loading"
            :aria-current="currentPage === page ? 'page' : undefined"
            @click="selectPage(page)"
          >
            {{ page }}
          </button>
        </template>
      </div>

      <button
        class="pagination-btn"
        type="button"
        :disabled="loading || currentPage >= normalizedTotalPages"
        aria-label="Next page"
        @click="selectPage(currentPage + 1)"
      >
        <span>Next</span>
        <IconChevronRight :size="15" />
      </button>
    </div>
  </nav>
</template>

<script setup>
import { computed } from 'vue'
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-vue'

const props = defineProps({
  currentPage: { type: Number, required: true },
  totalPages: { type: Number, required: true },
  totalItems: { type: Number, required: true },
  pageSize: { type: Number, default: 10 },
  itemLabel: { type: String, default: 'records' },
  ariaLabel: { type: String, default: 'Pagination' },
  loading: { type: Boolean, default: false },
  embedded: { type: Boolean, default: false },
  showSinglePage: { type: Boolean, default: true },
})

const emit = defineEmits(['update:currentPage', 'change'])

const normalizedTotalPages = computed(() => Math.max(1, Number(props.totalPages) || 1))

const shouldRender = computed(() => {
  if (props.totalItems <= 0) return false
  return props.showSinglePage ? true : normalizedTotalPages.value > 1
})

const startItem = computed(() => (
  props.totalItems > 0 ? ((props.currentPage - 1) * props.pageSize) + 1 : 0
))

const endItem = computed(() => Math.min(props.currentPage * props.pageSize, props.totalItems))

const displayedPages = computed(() => {
  const total = normalizedTotalPages.value
  const current = props.currentPage
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1)

  if (current <= 4) return [1, 2, 3, 4, 5, '...', total]
  if (current >= total - 3) return [1, '...', total - 4, total - 3, total - 2, total - 1, total]
  return [1, '...', current - 1, current, current + 1, '...', total]
})

const selectPage = (page) => {
  const nextPage = Math.min(Math.max(1, Number(page) || 1), normalizedTotalPages.value)
  if (nextPage === props.currentPage || props.loading) return
  emit('update:currentPage', nextPage)
  emit('change', nextPage)
}
</script>

<style scoped>
.pagination-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid #e5e7eb;
  flex-wrap: wrap;
}

.pagination-bar.is-embedded {
  margin-top: 0;
  padding: 14px 20px;
  border-top: 1px solid #e5e7eb;
  background: #fafafa;
}

.pagination-info {
  color: #6b7280;
  font-size: 13px;
}

.pagination-info strong {
  color: #111827;
  font-weight: 600;
}

.pagination-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.pagination-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 32px;
  padding: 0 11px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  color: #374151;
  background: #ffffff;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;
}

.pagination-btn:hover:not(:disabled) {
  border-color: #d1d5db;
  color: #111827;
  background: #f9fafb;
}

.pagination-btn:disabled {
  opacity: 0.45;
  background: #f9fafb;
  cursor: not-allowed;
}

.pagination-btn:focus-visible,
.page-number-btn:focus-visible {
  outline: 2px solid #4f46e5;
  outline-offset: 2px;
}

.page-numbers {
  display: flex;
  align-items: center;
  gap: 4px;
}

.page-number-btn {
  display: grid;
  place-items: center;
  min-width: 32px;
  height: 32px;
  padding: 0 6px;
  border: 1px solid transparent;
  border-radius: 8px;
  color: #4b5563;
  background: transparent;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: color 0.15s ease, background-color 0.15s ease;
}

.page-number-btn:hover:not(.active):not(:disabled) {
  color: #111827;
  background: #e5e7eb;
}

.page-number-btn.active {
  border-color: #111827;
  color: #ffffff;
  background: #111827;
}

.page-number-btn:disabled {
  cursor: not-allowed;
}

.page-ellipsis {
  display: grid;
  place-items: center;
  width: 24px;
  height: 32px;
  color: #9ca3af;
  font-size: 13px;
}

@media (max-width: 720px) {
  .pagination-bar {
    flex-direction: column;
    align-items: stretch;
  }

  .pagination-controls {
    justify-content: space-between;
  }
}
</style>

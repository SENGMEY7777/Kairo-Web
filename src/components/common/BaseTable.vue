<template>
    <div class="table-wrapper" :class="{ 'is-loading': loading }">
        <!-- Smooth Loading Overlay -->
        <transition name="fade-fast">
            <div v-if="loading" class="table-overlay-spinner" aria-live="polite">
                <BaseLoading size="md" text="Loading records..." />
            </div>
        </transition>

        <table class="base-table" :class="{ 'table-dimmed': loading }">
            <caption v-if="caption" class="visually-hidden">{{ caption }}</caption>
            <thead>
                <tr>
                    <th v-for="column in columns" :key="column.key" scope="col" :class="column.headerClass">
                        {{ column.label }}
                    </th>
                </tr>
            </thead>
            <tbody>
                <tr v-if="!rows.length && !loading">
                    <td class="table-message" :colspan="columns.length">{{ emptyMessage }}</td>
                </tr>
                <tr v-for="(row, rowIndex) in rows" :key="getRowKey(row, rowIndex)">
                    <td v-for="column in columns" :key="column.key" :class="column.cellClass">
                        <slot :name="`cell-${column.key}`" :row="row" :value="row[column.key]" :index="rowIndex">
                            {{ row[column.key] }}
                        </slot>
                    </td>
                </tr>
            </tbody>
        </table>
    </div>
</template>

<script setup>
import BaseLoading from '@/components/common/BaseLoading.vue'

const props = defineProps({
    columns: { type: Array, default: () => [] },
    rows: { type: Array, default: () => [] },
    caption: { type: String, default: '' },
    emptyMessage: { type: String, default: 'No records found.' },
    loading: { type: Boolean, default: false },
    rowKey: { type: [String, Function], default: 'id' },
})

const getRowKey = (row, index) => {
    if (typeof props.rowKey === 'function') {
        return props.rowKey(row, index)
    }

    return row[props.rowKey] ?? index
}
</script>

<style scoped>
.table-wrapper {
    position: relative;
    width: 100%;
    min-height: 180px;
    overflow-x: auto;
    border: 1px solid #e5e7eb;
    border-radius: 10px;
    background: #ffffff;
}

.table-overlay-spinner {
    position: absolute;
    inset: 0;
    z-index: 10;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(255, 255, 255, 0.78);
    backdrop-filter: blur(2px);
    border-radius: 10px;
}

.base-table {
    width: 100%;
    min-width: 560px;
    border-collapse: collapse;
    color: #111827;
    font-size: 13.5px;
    transition: opacity 0.2s ease;
}

.base-table.table-dimmed {
    opacity: 0.45;
    pointer-events: none;
}

.base-table th,
.base-table td {
    padding: 12px 16px;
    text-align: left;
    vertical-align: middle;
}

.base-table th {
    color: #6b7280;
    background: #f9fafb;
    border-bottom: 1px solid #e5e7eb;
    font-size: 11.5px;
    font-weight: 650;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    white-space: nowrap;
}

.base-table td {
    border-top: 1px solid #f1f5f9;
}

.base-table tbody tr:first-child td {
    border-top: 0;
}

.base-table tbody tr:hover {
    background: #f9fafb;
}

.table-message {
    padding: 36px 20px;
    color: #6b7280;
    font-size: 13.5px;
    text-align: center !important;
}

.visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
}

.fade-fast-enter-active,
.fade-fast-leave-active {
    transition: opacity 0.2s ease;
}

.fade-fast-enter-from,
.fade-fast-leave-to {
    opacity: 0;
}

@media (max-width: 600px) {
    .base-table th {
        font-size: 14px;
    }
}
</style>

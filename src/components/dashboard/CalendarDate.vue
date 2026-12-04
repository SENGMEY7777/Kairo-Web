<template>
    <article class="calendar-panel" aria-label="Calendar">
        <div class="calendar-header">
            <h2>{{ monthName }} {{ displayedYear }}</h2>
            <div class="calendar-controls">
                <button type="button" class="nav-btn" aria-label="Previous month" @click="changeMonth(-1)">
                    <IconChevronLeft :size="15" stroke-width="2" />
                </button>
                <button type="button" aria-label="Reset to Today" class="today-btn" @click="resetToToday">Today</button>
                <button type="button" class="nav-btn" aria-label="Next month" @click="changeMonth(1)">
                    <IconChevronRight :size="15" stroke-width="2" />
                </button>
            </div>
        </div>
        <div class="weekdays" aria-hidden="true">
            <span v-for="day in weekdays" :key="day">{{ day }}</span>
        </div>
        <div class="calendar-grid">
            <button
                v-for="day in calendarDays"
                :key="day.key"
                type="button"
                class="date-cell"
                :class="{
                    muted: day.muted,
                    selected: isSelected(day),
                    'is-today': isToday(day)
                }"
                :aria-label="day.label"
                :aria-pressed="isSelected(day)"
                @click="selectDate(day)"
            >
                {{ day.date }}
            </button>
        </div>
        <div class="calendar-footer">
            <span class="selected-label">Selected: <strong>{{ selectedDateLabel }}</strong></span>
        </div>
    </article>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-vue'

const props = defineProps({
    modelValue: {
        type: [Date, String],
        default: null
    }
})

const emit = defineEmits(['update:modelValue', 'select-date', 'reset-date'])

const today = new Date()
const displayedMonth = ref(today.getMonth())
const displayedYear = ref(today.getFullYear())
const selectedDate = ref(props.modelValue ? new Date(props.modelValue) : new Date(today.getFullYear(), today.getMonth(), today.getDate()))
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

watch(() => props.modelValue, (val) => {
    if (val) {
        const d = new Date(val)
        if (!isNaN(d.getTime())) {
            selectedDate.value = d
            displayedMonth.value = d.getMonth()
            displayedYear.value = d.getFullYear()
        }
    }
})

const monthName = computed(() => new Intl.DateTimeFormat('en-US', { month: 'long' }).format(new Date(displayedYear.value, displayedMonth.value, 1)))
const selectedDateLabel = computed(() => new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(selectedDate.value))

const calendarDays = computed(() => {
    const firstDay = new Date(displayedYear.value, displayedMonth.value, 1).getDay()
    const daysInMonth = new Date(displayedYear.value, displayedMonth.value + 1, 0).getDate()
    const daysInPreviousMonth = new Date(displayedYear.value, displayedMonth.value, 0).getDate()
    const days = []

    for (let index = firstDay - 1; index >= 0; index -= 1) {
        const date = daysInPreviousMonth - index
        days.push(createDay(date, displayedMonth.value - 1, displayedYear.value, true))
    }

    for (let date = 1; date <= daysInMonth; date += 1) {
        days.push(createDay(date, displayedMonth.value, displayedYear.value, false))
    }

    let nextDate = 1
    while (days.length < 42) {
        days.push(createDay(nextDate, displayedMonth.value + 1, displayedYear.value, true))
        nextDate += 1
    }

    return days
})

const createDay = (date, month, year, muted) => {
    const value = new Date(year, month, date)
    return {
        date,
        key: value.toISOString(),
        value,
        muted,
        label: new Intl.DateTimeFormat('en-US', { dateStyle: 'full' }).format(value),
    }
}

const isSelected = (day) => day.value.toDateString() === selectedDate.value.toDateString()
const isToday = (day) => day.value.toDateString() === today.toDateString()

const selectDate = (day) => {
    selectedDate.value = day.value
    displayedMonth.value = day.value.getMonth()
    displayedYear.value = day.value.getFullYear()
    emit('update:modelValue', day.value)
    emit('select-date', day.value)
}

const resetToToday = () => {
    const now = new Date()
    selectedDate.value = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    displayedMonth.value = now.getMonth()
    displayedYear.value = now.getFullYear()
    emit('update:modelValue', selectedDate.value)
    emit('select-date', selectedDate.value)
    emit('reset-date')
}

const changeMonth = (offset) => {
    const nextMonth = new Date(displayedYear.value, displayedMonth.value + offset, 1)
    displayedMonth.value = nextMonth.getMonth()
    displayedYear.value = nextMonth.getFullYear()
}
</script>

<style scoped>
.calendar-panel {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 20px;
    border: 1px solid #e5e7eb;
    border-radius: 12px;
    background: #ffffff;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
}

.calendar-header,
.calendar-controls {
    display: flex;
    align-items: center;
}

.calendar-header {
    justify-content: space-between;
    gap: 10px;
}

.calendar-header h2 {
    margin: 0;
    color: #111827;
    font-size: 16px;
    font-weight: 650;
    letter-spacing: -0.015em;
}

.calendar-controls {
    gap: 6px;
}

.calendar-controls .nav-btn {
    display: inline-grid;
    place-items: center;
    width: 28px;
    height: 28px;
    padding: 0;
    border: 1px solid #e5e7eb;
    border-radius: 8px;
    color: #4b5563;
    background: #ffffff;
    cursor: pointer;
    transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.calendar-controls .nav-btn:hover {
    border-color: #cbd5e1;
    background: #f8fafc;
    color: #111827;
}

.calendar-controls button:focus-visible {
    outline: 2px solid #4f46e5;
    outline-offset: 2px;
}

.weekdays,
.calendar-grid {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    text-align: center;
}

.weekdays {
    margin-top: 16px;
    color: #6b7280;
    font-size: 11px;
    font-weight: 600;
}

.calendar-grid {
    gap: 3px;
    margin-top: 8px;
}

.date-cell {
    display: grid;
    place-items: center;
    aspect-ratio: 1;
    max-width: 36px;
    width: 100%;
    margin: 0 auto;
    padding: 0;
    border: 1px solid transparent;
    border-radius: 50%;
    color: #111827;
    background: transparent;
    font-size: 12.5px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
    transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.date-cell:hover {
    background: #f3f4f6;
}

.date-cell:focus-visible {
    outline: 2px solid #4f46e5;
    outline-offset: 1px;
}

.calendar-controls button.today-btn {
    height: 28px;
    padding: 0 10px;
    border: 1px solid #e5e7eb;
    border-radius: 8px;
    font-size: 12px;
    font-weight: 600;
    color: #374151;
    background: #ffffff;
    cursor: pointer;
    transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.calendar-controls button.today-btn:hover {
    border-color: #cbd5e1;
    background: #f8fafc;
    color: #111827;
}

.date-cell.selected {
    color: #ffffff;
    background: #111827;
    font-weight: 650;
}

.date-cell.is-today:not(.selected) {
    border-color: #4f46e5;
    color: #4f46e5;
    font-weight: 700;
    background: #eef2ff;
}

.date-cell.muted {
    color: #9ca3af;
}

.calendar-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 14px;
    padding-top: 12px;
    border-top: 1px solid #f1f5f9;
}

.selected-label {
    font-size: 12px;
    color: #6b7280;
}

.selected-label strong {
    color: #111827;
    font-weight: 600;
}
</style>

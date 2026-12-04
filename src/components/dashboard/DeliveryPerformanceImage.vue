<template>
  <div class="performance-chart-card">
    <div class="chart-meta-bar">
      <div class="meta-summary">
        <div class="meta-metric">
          <span class="meta-label">Completion rate</span>
          <strong class="meta-value">{{ averageRate }}%</strong>
        </div>
        <span class="meta-divider" aria-hidden="true"></span>
        <div class="meta-metric">
          <span class="meta-label">Runs</span>
          <strong class="meta-value">{{ totalPeriodRuns.toLocaleString() }}</strong>
        </div>
        <span class="meta-divider" aria-hidden="true"></span>
        <div class="meta-metric">
          <span class="meta-label">Completed</span>
          <strong class="meta-value">{{ totalPeriodCompleted.toLocaleString() }}</strong>
        </div>
      </div>

      <div class="meta-right">
        <span class="active-summary">
          <template v-if="isHovered && currentPoint">
            {{ currentPoint.fullDate }}: <strong>{{ currentPoint.rate }}%</strong> ({{ currentPoint.delivered }}/{{ currentPoint.total }})
          </template>
          <template v-else>
            {{ rangeLabel }}
          </template>
        </span>
      </div>
    </div>

    <div
      class="chart-stage"
      role="img"
      :aria-label="`Workflow execution performance over ${rangeLabel}`"
      @mouseleave="onMouseLeave"
    >
      <div class="chart-body">
        <div class="y-axis-labels" aria-hidden="true">
          <span v-for="val in [100, 75, 50, 25, 0]" :key="val">{{ val }}%</span>
        </div>

        <div class="plot-area">
          <svg class="plot-svg" viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="kairo-area-gradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#4f46e5" stop-opacity="0.16" />
                <stop offset="100%" stop-color="#4f46e5" stop-opacity="0.0" />
              </linearGradient>
            </defs>

            <g class="grid-lines">
              <line v-for="val in [100, 75, 50, 25, 0]" :key="val" x1="0" :y1="ySvg(val)" x2="1000" :y2="ySvg(val)" />
            </g>

            <path v-if="hasData && areaPath" class="chart-area-path" :d="areaPath" />
            <path
              v-if="hasData && linePath"
              class="chart-line-path"
              vector-effect="non-scaling-stroke"
              :d="linePath"
            />
          </svg>

          <!-- Volume bars (subtle context even when completion rate is 0%) -->
          <div class="plot-columns">
            <div
              v-for="(pt, index) in chartPoints"
              :key="pt.key"
              class="plot-column"
              :class="{ 'is-active': shouldShowPopup && activeIndex === index }"
              @mouseenter="onHoverPoint(index)"
              @focusin="onHoverPoint(index)"
            >
              <div
                v-if="pt.total > 0"
                class="volume-bar"
                :style="{ height: `${pt.volumeHeight}%` }"
              ></div>
              <div
                v-if="shouldShowPopup && activeIndex === index"
                class="guide-line"
              ></div>
            </div>
          </div>

          <!-- Non-distorted HTML data points -->
          <div
            v-for="(pt, index) in chartPoints"
            v-show="hasData || pt.total > 0"
            :key="`dot-${pt.key}`"
            class="chart-dot"
            :class="{
              'is-active': shouldShowPopup && activeIndex === index,
              'is-today': isTodayBucket(pt),
            }"
            :style="{ left: `${xPercent(index)}%`, top: `${yPercent(pt.rate)}%` }"
          ></div>

          <div v-if="!hasData" class="chart-empty-state">
            No workflow activity recorded for this period.
          </div>

          <transition name="pop-fade">
            <div
              v-if="shouldShowPopup && currentPoint"
              class="chart-tooltip"
              :style="tooltipStyle"
            >
              <div class="tooltip-header">
                <span class="tooltip-date">{{ currentPoint.fullDate }}</span>
                <span class="tooltip-rate" :class="currentPoint.rate >= 80 ? 'is-good' : currentPoint.total > 0 ? 'is-neutral' : ''">
                  {{ currentPoint.rate }}%
                </span>
              </div>
              <div class="tooltip-metrics">
                <div class="tooltip-row">
                  <span>Total runs</span>
                  <strong>{{ currentPoint.total }}</strong>
                </div>
                <div class="tooltip-row">
                  <span>Completed</span>
                  <strong class="text-emerald">{{ currentPoint.delivered }}</strong>
                </div>
                <div class="tooltip-row">
                  <span>Active / Failed</span>
                  <strong>{{ currentPoint.pending }} / <span :class="{ 'text-red': currentPoint.failed > 0 }">{{ currentPoint.failed }}</span></strong>
                </div>
              </div>
            </div>
          </transition>
        </div>
      </div>

      <div class="x-axis-labels">
        <button
          v-for="(pt, index) in chartPoints"
          :key="`x-${pt.key}`"
          type="button"
          class="x-axis-btn"
          :class="{ 'is-active': (shouldShowPopup ? activeIndex === index : isTodayBucket(pt)) }"
          @mouseenter="onHoverPoint(index)"
          @focus="onHoverPoint(index)"
        >
          {{ pt.label }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({
  activity: {
    type: Array,
    default: () => [],
  },
  selectedDate: {
    type: [Date, String],
    default: null,
  },
  isDateFiltered: {
    type: Boolean,
    default: false,
  },
  days: {
    type: Number,
    default: 7,
  },
})

const activeIndex = ref(0)
const isHovered = ref(false)

const toLocalKey = (date) => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const formatShortDate = (date) => new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(date)
const formatWeekday = (date) => new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(date)
const formatFullDate = (date) => new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).format(date)

const activityByDate = computed(() => {
  const map = new Map()
  ;(props.activity || []).forEach((item) => {
    if (!item?.date) return
    const key = String(item.date).slice(0, 10)
    const prev = map.get(key) || { total: 0, delivered: 0, pending: 0, failed: 0 }
    map.set(key, {
      total: prev.total + Number(item.total || 0),
      delivered: prev.delivered + Number(item.delivered || 0),
      pending: prev.pending + Number(item.pending || 0),
      failed: prev.failed + Number(item.failed || 0),
    })
  })
  return map
})

const rawBuckets = computed(() => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  if (props.isDateFiltered && props.selectedDate) {
    const anchor = new Date(props.selectedDate)
    anchor.setHours(0, 0, 0, 0)
    const dayOffset = (anchor.getDay() + 6) % 7
    const monday = new Date(anchor)
    monday.setDate(anchor.getDate() - dayOffset)

    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday)
      d.setDate(monday.getDate() + i)
      const key = toLocalKey(d)
      const stats = activityByDate.value.get(key) || { total: 0, delivered: 0, pending: 0, failed: 0 }
      return {
        key,
        label: formatWeekday(d),
        fullDate: formatFullDate(d),
        dates: [key],
        ...stats,
      }
    })
  }

  const windowDays = Math.max(7, Number(props.days) || 7)
  if (windowDays <= 7) {
    return Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(today)
      d.setDate(today.getDate() - (6 - idx))
      const key = toLocalKey(d)
      const stats = activityByDate.value.get(key) || { total: 0, delivered: 0, pending: 0, failed: 0 }
      return {
        key,
        label: formatWeekday(d),
        fullDate: formatFullDate(d),
        dates: [key],
        ...stats,
      }
    })
  }

  const bucketCount = windowDays <= 30 ? 10 : 9
  const span = Math.ceil(windowDays / bucketCount)
  const startDate = new Date(today)
  startDate.setDate(today.getDate() - (windowDays - 1))

  return Array.from({ length: bucketCount }, (_, i) => {
    const bucketStart = new Date(startDate)
    bucketStart.setDate(startDate.getDate() + i * span)
    const bucketEnd = new Date(bucketStart)
    bucketEnd.setDate(bucketStart.getDate() + span - 1)
    if (i === bucketCount - 1 || bucketEnd > today) {
      bucketEnd.setTime(today.getTime())
    }

    let total = 0
    let delivered = 0
    let pending = 0
    let failed = 0
    const dates = []

    const cursor = new Date(bucketStart)
    while (cursor <= bucketEnd && cursor <= today) {
      const key = toLocalKey(cursor)
      dates.push(key)
      const item = activityByDate.value.get(key)
      if (item) {
        total += item.total
        delivered += item.delivered
        pending += item.pending
        failed += item.failed
      }
      cursor.setDate(cursor.getDate() + 1)
    }

    return {
      key: `${toLocalKey(bucketStart)}-${i}`,
      label: formatShortDate(bucketEnd),
      fullDate: dates.length > 1 ? `${formatShortDate(bucketStart)} – ${formatShortDate(bucketEnd)}` : formatShortDate(bucketEnd),
      dates,
      total,
      delivered,
      pending,
      failed,
    }
  })
})

const chartPoints = computed(() => {
  const maxTotal = Math.max(1, ...rawBuckets.value.map((b) => b.total))
  return rawBuckets.value.map((b) => {
    const rate = b.total > 0 ? Math.round((b.delivered / b.total) * 100) : 0
    const volumeHeight = b.total > 0 ? Math.max(8, Math.round((b.total / maxTotal) * 68)) : 0
    return {
      ...b,
      rate,
      volumeHeight,
    }
  })
})

const todayKey = computed(() => toLocalKey(new Date()))
const isTodayBucket = (pt) => pt.dates?.includes(todayKey.value)

const hasData = computed(() => chartPoints.value.some((pt) => pt.total > 0))
const totalPeriodRuns = computed(() => chartPoints.value.reduce((sum, pt) => sum + pt.total, 0))
const totalPeriodCompleted = computed(() => chartPoints.value.reduce((sum, pt) => sum + pt.delivered, 0))
const averageRate = computed(() => {
  if (!totalPeriodRuns.value) return '0.0'
  return ((totalPeriodCompleted.value / totalPeriodRuns.value) * 100).toFixed(1)
})

const rangeLabel = computed(() => {
  if (props.isDateFiltered && props.selectedDate) {
    return `Week of ${formatShortDate(new Date(props.selectedDate))}`
  }
  return `Last ${props.days} days`
})

const shouldShowPopup = computed(() => isHovered.value || (props.isDateFiltered && hasData.value))

watch(
  () => [props.selectedDate, props.isDateFiltered, chartPoints.value.length],
  ([selDate, isFiltered]) => {
    if (isFiltered && selDate) {
      const targetKey = toLocalKey(new Date(selDate))
      const found = chartPoints.value.findIndex((pt) => pt.dates?.includes(targetKey))
      if (found >= 0) {
        activeIndex.value = found
        return
      }
    }
    const todayIdx = chartPoints.value.findIndex((pt) => isTodayBucket(pt))
    activeIndex.value = todayIdx >= 0 ? todayIdx : Math.max(0, chartPoints.value.length - 1)
  },
  { immediate: true },
)

const onHoverPoint = (index) => {
  activeIndex.value = index
  isHovered.value = true
}

const onMouseLeave = () => {
  isHovered.value = false
}

const xPercent = (index) => {
  const n = chartPoints.value.length
  if (n <= 1) return 50
  return ((index + 0.5) / n) * 100
}

const yPercent = (rate) => {
  const clamped = Math.min(100, Math.max(0, Number(rate) || 0))
  return 100 - clamped
}

const xSvg = (index) => (xPercent(index) / 100) * 1000
const ySvg = (val) => {
  const clamped = Math.min(100, Math.max(0, Number(val) || 0))
  return 200 - (clamped / 100) * 200
}

function getMonotoneSpline(points) {
  const n = points.length
  if (n === 0) return ''
  if (n === 1) return `M ${points[0].x},${points[0].y}`
  if (n === 2) return `M ${points[0].x},${points[0].y} L ${points[1].x},${points[1].y}`

  const dx = []
  const dy = []
  const m = []
  for (let i = 0; i < n - 1; i++) {
    const dX = points[i + 1].x - points[i].x
    const dY = points[i + 1].y - points[i].y
    dx.push(dX)
    dy.push(dY)
    m.push(dX !== 0 ? dY / dX : 0)
  }

  const tangents = [m[0]]
  for (let i = 1; i < n - 1; i++) {
    if (m[i - 1] * m[i] <= 0) {
      tangents.push(0)
    } else {
      const common = dx[i - 1] + dx[i]
      tangents.push((3 * common) / ((common + dx[i]) / m[i - 1] + (common + dx[i - 1]) / m[i]))
    }
  }
  tangents.push(m[n - 2])

  let path = `M ${points[0].x.toFixed(2)},${points[0].y.toFixed(2)}`
  for (let i = 0; i < n - 1; i++) {
    const p1 = points[i]
    const p2 = points[i + 1]
    const h = dx[i] / 3
    const cp1x = p1.x + h
    const cp1y = Math.min(200, Math.max(0, p1.y + tangents[i] * h))
    const cp2x = p2.x - h
    const cp2y = Math.min(200, Math.max(0, p2.y - tangents[i + 1] * h))
    path += ` C ${cp1x.toFixed(2)},${cp1y.toFixed(2)} ${cp2x.toFixed(2)},${cp2y.toFixed(2)} ${p2.x.toFixed(2)},${p2.y.toFixed(2)}`
  }
  return path
}

const rawSvgPoints = computed(() =>
  chartPoints.value.map((pt, idx) => ({ x: xSvg(idx), y: ySvg(pt.rate) })),
)

const linePath = computed(() => getMonotoneSpline(rawSvgPoints.value))

const areaPath = computed(() => {
  if (!rawSvgPoints.value.length) return ''
  const spline = getMonotoneSpline(rawSvgPoints.value)
  const lastX = rawSvgPoints.value[rawSvgPoints.value.length - 1].x
  const firstX = rawSvgPoints.value[0].x
  return `${spline} L ${lastX},200 L ${firstX},200 Z`
})

const currentPoint = computed(() => chartPoints.value[activeIndex.value] || null)

const tooltipStyle = computed(() => {
  const pt = currentPoint.value
  if (!pt) return {}
  const pctX = Math.min(82, Math.max(18, xPercent(activeIndex.value)))
  const pctY = yPercent(pt.rate)
  if (pctY > 45) {
    return {
      left: `${pctX}%`,
      top: `${pctY}%`,
      transform: 'translate(-50%, -100%) translateY(-12px)',
    }
  }
  return {
    left: `${pctX}%`,
    top: `${pctY}%`,
    transform: 'translate(-50%, 0) translateY(14px)',
  }
})
</script>

<style scoped>
.performance-chart-card {
  width: 100%;
  margin-top: 14px;
}

.chart-meta-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding-bottom: 12px;
  border-bottom: 1px solid #f1f5f9;
}

.meta-summary {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
}

.meta-metric {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  font-size: 12.5px;
}

.meta-label {
  color: #6b7280;
  font-weight: 500;
}

.meta-value {
  color: #111827;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}

.meta-divider {
  width: 1px;
  height: 12px;
  background: #e5e7eb;
}

.active-summary {
  padding: 4px 10px;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  background: #f9fafb;
  color: #4b5563;
  font-size: 12px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.active-summary strong {
  color: #111827;
  font-weight: 650;
}

.chart-stage {
  margin-top: 16px;
}

.chart-body {
  display: flex;
  align-items: stretch;
  gap: 10px;
}

.y-axis-labels {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  width: 34px;
  flex-shrink: 0;
  color: #9ca3af;
  font-size: 11px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  text-align: right;
  line-height: 1;
  user-select: none;
}

.plot-area {
  position: relative;
  flex: 1;
  min-width: 0;
  height: 210px;
}

.plot-svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.grid-lines line {
  stroke: #e5e7eb;
  stroke-width: 1;
  stroke-dasharray: 3 3;
}

.chart-area-path {
  fill: url(#kairo-area-gradient);
  pointer-events: none;
}

.chart-line-path {
  fill: none;
  stroke: #4f46e5;
  stroke-width: 2.25;
  stroke-linecap: round;
  stroke-linejoin: round;
  pointer-events: none;
}

.plot-columns {
  position: absolute;
  inset: 0;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
}

.plot-column {
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  height: 100%;
  cursor: pointer;
}

.plot-column.is-active {
  background: rgba(79, 70, 229, 0.025);
}

.volume-bar {
  width: min(26px, 52%);
  border-radius: 4px 4px 0 0;
  background: rgba(15, 23, 42, 0.06);
  transition: background-color 0.15s ease;
  pointer-events: none;
}

.plot-column.is-active .volume-bar {
  background: rgba(79, 70, 229, 0.14);
}

.guide-line {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 1px;
  background: #cbd5e1;
  pointer-events: none;
}

.chart-dot {
  position: absolute;
  width: 8px;
  height: 8px;
  border: 2px solid #4f46e5;
  border-radius: 50%;
  background: #ffffff;
  transform: translate(-50%, -50%);
  pointer-events: none;
  transition: transform 0.15s ease, background-color 0.15s ease;
}

.chart-dot.is-active {
  background: #4f46e5;
  border-color: #ffffff;
  box-shadow: 0 0 0 2px #4f46e5;
  transform: translate(-50%, -50%) scale(1.15);
}

.chart-empty-state {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #9ca3af;
  font-size: 13px;
  font-weight: 500;
  pointer-events: none;
}

.x-axis-labels {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  margin-left: 44px;
  margin-top: 8px;
}

.x-axis-btn {
  padding: 4px 2px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: #6b7280;
  font-size: 11.5px;
  font-weight: 500;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
  transition: color 0.15s ease, background-color 0.15s ease;
}

.x-axis-btn:hover,
.x-axis-btn.is-active {
  color: #111827;
  font-weight: 650;
}

.chart-tooltip {
  position: absolute;
  z-index: 20;
  min-width: 196px;
  padding: 10px 12px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.98);
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.1);
  pointer-events: none;
  transition: left 0.18s ease, top 0.18s ease;
}

.tooltip-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 7px;
  margin-bottom: 7px;
  border-bottom: 1px solid #f1f5f9;
}

.tooltip-date {
  font-size: 12.5px;
  font-weight: 650;
  color: #111827;
}

.tooltip-rate {
  padding: 2px 7px;
  border-radius: 999px;
  background: #f1f5f9;
  color: #475569;
  font-size: 11px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}

.tooltip-rate.is-good {
  background: #ecfdf5;
  color: #059669;
}

.tooltip-rate.is-neutral {
  background: #eef2ff;
  color: #4f46e5;
}

.tooltip-metrics {
  display: grid;
  gap: 5px;
}

.tooltip-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 12px;
  color: #6b7280;
}

.tooltip-row strong {
  color: #111827;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}

.text-emerald {
  color: #059669 !important;
}

.text-red {
  color: #dc2626;
}

.pop-fade-enter-active,
.pop-fade-leave-active {
  transition: opacity 0.15s ease;
}

.pop-fade-enter-from,
.pop-fade-leave-to {
  opacity: 0;
}

@media (max-width: 600px) {
  .chart-meta-bar {
    flex-direction: column;
    align-items: flex-start;
  }

  .plot-area {
    height: 180px;
  }
}
</style>

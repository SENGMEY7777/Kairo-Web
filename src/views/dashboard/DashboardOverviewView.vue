<template>
  <DashboardLayout :recent-items="runs">
    <!-- 1. ADMIN DASHBOARD -->
    <section v-if="isAdmin" class="section-page admin-dashboard">
      <header class="section-head overview-head">
        <div>
          <div class="eyebrow">Overview</div>
          <h1>Dashboard Overview</h1>
          <p class="intro">Monitor autonomous tasks, execution performance, and your agent workspace.</p>
        </div>
        <div class="head-actions">
          <div class="live-pill" title="Real-time WebSocket and background polling active">
            <span class="live-dot" aria-hidden="true"></span>
            <span>Live</span>
          </div>
          <button class="secondary-btn" type="button" :disabled="isRefreshing" :aria-busy="isRefreshing ? 'true' : undefined" @click="manualRefresh">
            <span v-if="isRefreshing" class="btn-loading-spinner" aria-hidden="true"></span>
            <IconRefresh v-else :size="14" />
            <span>{{ isRefreshing ? 'Refreshing…' : 'Refresh' }}</span>
          </button>
        </div>
      </header>

      <p v-if="errorMessage" class="alert alert-danger">{{ errorMessage }}</p>

      <!-- Top Stats Cards -->
      <BaseStateCard :stats="stats" />

      <!-- Performance Grid: Chart + Calendar -->
      <section class="dashboard-grid">
        <article class="panel delivery-panel">
          <div class="panel-heading">
            <div>
              <h2>Execution performance</h2>
              <p v-if="isDateFiltered">Filtered for week of <strong>{{ filterDateLabel }}</strong></p>
              <p v-else>Workflow completion rate and volume over the last {{ days }} days</p>
            </div>
            <div class="period-filter-controls">
              <button
                v-if="isDateFiltered"
                type="button"
                class="clear-filter-btn"
                @click="handleResetDate"
              >
                Reset filter
              </button>
              <select
                v-model="days"
                class="period-button"
                aria-label="Dashboard period"
                @change="isDateFiltered = false"
              >
                <option :value="7">Last 7 days</option>
                <option :value="30">Last 30 days</option>
                <option :value="90">Last 90 days</option>
              </select>
            </div>
          </div>
          <DeliveryPerformanceImage
            :activity="activityData"
            :selected-date="selectedCalendarDate"
            :is-date-filtered="isDateFiltered"
            :days="days"
          />
        </article>

        <CalendarDate
          class="card-panel-col"
          :model-value="selectedCalendarDate"
          @select-date="handleDateSelect"
          @reset-date="handleResetDate"
        />
      </section>

      <!-- Bottom Grid: Recent Activities Table + Execution Channels Donut -->
      <div class="recent-activities-container">
        <div class="dashboard-bottom-grid">
          <div class="recent-activities-col">
            <div class="card card-recent-activities">
              <div class="header-titles">
                <div class="desc">
                  <h2 class="header-title">Recent Activities</h2>
                  <span class="sub-header-title">Latest autonomous execution records</span>
                </div>
                <div class="btn-see-more">
                  <RouterLink class="see-more-btn" to="/workflows">See more</RouterLink>
                </div>
              </div>

              <div
                class="table-container"
                :class="{ 'is-fill-body': activityRows.length === 0 || (activityRows.length >= 4 && activityRows.length <= 10) }"
              >
                <BaseTable
                  caption="Recent autonomous execution activity"
                  :columns="activityColumns"
                  :rows="activityRows"
                  :loading="loading"
                >
                  <template #cell-event="{ row, value }">
                    <RouterLink :to="`/runs/${row.id}`" class="event-title-link" :title="value">
                      {{ value }}
                    </RouterLink>
                  </template>
                  <template #cell-channel="{ value }">
                    <span class="channel-badge" :class="value ? value.toLowerCase().replace(/[^a-z0-9]/g, '_') : ''">
                      {{ value }}
                    </span>
                  </template>
                  <template #cell-priority="{ value }">
                    <span class="priority-badge" :class="value ? value.toLowerCase() : ''">
                      {{ value }}
                    </span>
                  </template>
                  <template #cell-status="{ row, value }">
                    <RouterLink :to="`/runs/${row.id}`" class="status-badge-btn" title="View workflow canvas">
                      <span class="status-badge" :class="value ? value.toLowerCase() : ''">
                        <span class="status-dot"></span>
                        {{ value }}
                      </span>
                    </RouterLink>
                  </template>
                  <template #cell-timestamp="{ value }">
                    <span class="timestamp-text">{{ value }}</span>
                  </template>
                </BaseTable>
              </div>
            </div>
          </div>

          <div class="channels-col">
            <div class="card card-channels">
              <div class="delivery-channel">
                <h2 class="delivery-title">Execution Channels</h2>
                <span class="delivery-subtitle">Tools and runtime distribution</span>
              </div>
              <DeliveryChannelChart :channels="channels" />
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 2. DEVELOPER DASHBOARD -->
    <section v-else class="section-page">
      <div class="section-head">
        <div>
          <div class="eyebrow">Overview</div>
          <h1>Dashboard &amp; Metrics</h1>
          <p>Overall system performance, active autonomous tasks, and operational costs.</p>
        </div>
        <div class="head-actions">
          <div class="live-pill" title="Real-time WebSocket and background polling active">
            <span class="live-dot" aria-hidden="true"></span>
            <span>Live</span>
          </div>
          <button class="secondary-btn" type="button" :disabled="isRefreshing" :aria-busy="isRefreshing ? 'true' : undefined" @click="manualRefresh">
            <span v-if="isRefreshing" class="btn-loading-spinner" aria-hidden="true"></span>
            <IconRefresh v-else :size="14" />
            <span>{{ isRefreshing ? 'Refreshing…' : 'Refresh' }}</span>
          </button>
        </div>
      </div>

      <div v-if="errorMessage" class="inline-error">{{ errorMessage }}</div>

      <DashboardMetricsGrid :metrics="metrics" />
      <DashboardQuickActions :metrics="metrics" :chat-sessions-count="chatSessionsCount" />
      <DashboardRunsTable :runs="runs" :loading="loading" />
    </section>
  </DashboardLayout>
</template>

<script setup>
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import DashboardLayout from '@/components/layout/DashboardLayout.vue'
import { useAuthStore } from '@/stores/auth'
import { useDashboardOverview } from '@/composables/useDashboardOverview'
import { getWorkflowRunId } from '@/utils/workflow'
import { IconRefresh } from '@tabler/icons-vue'

// Admin Components (OmniNotify style)
import BaseStateCard from '@/components/common/BaseStateCard.vue'
import BaseTable from '@/components/common/BaseTable.vue'
import DeliveryPerformanceImage from '@/components/dashboard/DeliveryPerformanceImage.vue'
import CalendarDate from '@/components/dashboard/CalendarDate.vue'
import DeliveryChannelChart from '@/components/dashboard/DeliveryChannelChart.vue'

// Developer Components (Classic Kairo style)
import DashboardMetricsGrid from '@/components/dashboard/DashboardMetricsGrid.vue'
import DashboardQuickActions from '@/components/dashboard/DashboardQuickActions.vue'
import DashboardRunsTable from '@/components/dashboard/DashboardRunsTable.vue'

const auth = useAuthStore()

// Role-based view: Only Admin & Operators see OmniNotify style; Developers keep classic Kairo style
const isAdmin = computed(() => {
  const currentRole = String(auth.role || auth.user?.role || '').toUpperCase()
  return currentRole === 'ADMIN' || auth.isPrivileged
})

const {
  runs,
  loading,
  isRefreshing,
  errorMessage,
  chatSessionsCount,
  metrics,
  manualRefresh,
} = useDashboardOverview()

const days = ref(7)
const selectedCalendarDate = ref(new Date())
const isDateFiltered = ref(false)
const filterDateLabel = ref('')

const formatNumber = (value) => Number(value || 0).toLocaleString()

// Filter runs by selected window or calendar week
const periodRuns = computed(() => {
  const list = runs.value || []
  if (isDateFiltered.value && selectedCalendarDate.value) {
    const anchor = new Date(selectedCalendarDate.value)
    anchor.setHours(0, 0, 0, 0)
    const offset = (anchor.getDay() + 6) % 7
    const monday = new Date(anchor)
    monday.setDate(anchor.getDate() - offset)
    const sunday = new Date(monday)
    sunday.setDate(monday.getDate() + 6)
    sunday.setHours(23, 59, 59, 999)

    return list.filter((run) => {
      const rawDate = run.created_at || run.started_at || run.createdAt
      if (!rawDate) return false
      const d = new Date(rawDate)
      return !isNaN(d.getTime()) && d >= monday && d <= sunday
    })
  }

  const windowEnd = new Date()
  windowEnd.setHours(23, 59, 59, 999)
  const windowStart = new Date()
  windowStart.setHours(0, 0, 0, 0)
  windowStart.setDate(windowStart.getDate() - (Math.max(1, Number(days.value) || 7) - 1))

  return list.filter((run) => {
    const rawDate = run.created_at || run.started_at || run.createdAt
    if (!rawDate) return true
    const d = new Date(rawDate)
    return isNaN(d.getTime()) || (d >= windowStart && d <= windowEnd)
  })
})

const periodLabel = computed(() => {
  if (isDateFiltered.value && filterDateLabel.value) {
    return `Week of ${filterDateLabel.value}`
  }
  return `Last ${days.value} days`
})

// Admin Top 4 Stat Cards
const stats = computed(() => {
  const list = periodRuns.value
  const totalRuns = list.length
  const completed = list.filter((run) => ['COMPLETED', 'SUCCESS'].includes(String(run.status || '').toUpperCase())).length
  const failed = list.filter((run) => ['FAILED', 'CANCELLED'].includes(String(run.status || '').toUpperCase())).length
  const activeTasks = list.filter((run) => ['RUNNING', 'PENDING', 'AWAITING_APPROVAL', 'QUEUED'].includes(String(run.status || '').toUpperCase())).length
  const completionRate = totalRuns > 0 ? ((completed / totalRuns) * 100).toFixed(1) : '0.0'
  const failureRate = totalRuns > 0 ? ((failed / totalRuns) * 100).toFixed(1) : '0.0'
  const pendingApprovals = metrics.value?.pendingApprovals || 0

  return [
    {
      label: 'Total workflows',
      value: formatNumber(totalRuns),
      change: periodLabel.value,
      changeTone: 'neutral',
      subtitle: 'All runs',
      icon: 'arrow',
      tone: 'purple',
    },
    {
      label: 'Completed',
      value: formatNumber(completed),
      change: `${completionRate}%`,
      changeTone: completed > 0 ? 'positive' : 'neutral',
      subtitle: 'Success rate',
      icon: 'check',
      tone: 'green',
    },
    {
      label: 'Active tasks',
      value: formatNumber(activeTasks),
      change: pendingApprovals > 0 ? `${pendingApprovals} awaiting approval` : 'In progress',
      changeTone: 'neutral',
      subtitle: 'Running or queued',
      icon: 'users',
      tone: 'blue',
    },
    {
      label: 'Failed runs',
      value: formatNumber(failed),
      change: `${failureRate}%`,
      changeTone: failed > 0 ? 'negative' : 'neutral',
      subtitle: 'Failure rate',
      icon: 'alert',
      tone: 'red',
    },
  ]
})

// Performance Activity Data (grouped by day across runs for DeliveryPerformanceImage)
const activityData = computed(() => {
  const dailyMap = new Map()

  ;(runs.value || []).forEach((run) => {
    const rawDate = run.created_at || run.started_at || run.createdAt
    if (!rawDate) return
    const d = new Date(rawDate)
    if (isNaN(d.getTime())) return

    const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

    if (!dailyMap.has(dateKey)) {
      dailyMap.set(dateKey, {
        date: dateKey,
        total: 0,
        delivered: 0,
        pending: 0,
        failed: 0,
      })
    }

    const item = dailyMap.get(dateKey)
    item.total += 1

    const status = String(run.status || '').toUpperCase()
    if (['COMPLETED', 'SUCCESS'].includes(status)) {
      item.delivered += 1
    } else if (['FAILED', 'CANCELLED'].includes(status)) {
      item.failed += 1
    } else {
      item.pending += 1
    }
  })

  return Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date))
})

// Channel / Tool Distribution for Donut Chart
const channels = computed(() => {
  const list = periodRuns.value
  const counts = {
    terminal: 0,
    file_manager: 0,
    http_requester: 0,
    database: 0,
    autonomous: 0,
  }

  list.forEach((run) => {
    const prompt = String(run.goal_prompt || '').toLowerCase()
    if (/terminal|exec|command|bash|sh|npm|run|build/.test(prompt)) {
      counts.terminal += 1
    } else if (/file|write|create|read|delete|dir|path/.test(prompt)) {
      counts.file_manager += 1
    } else if (/http|api|request|fetch|webhook|curl|get|post/.test(prompt)) {
      counts.http_requester += 1
    } else if (/database|sql|table|mysql|query|db/.test(prompt)) {
      counts.database += 1
    } else {
      counts.autonomous += 1
    }
  })

  const total = Object.values(counts).reduce((s, v) => s + v, 0) || 1

  return [
    {
      name: 'TERMINAL',
      count: counts.terminal,
      value: counts.terminal,
      percentage: Math.round((counts.terminal / total) * 100),
      tone: 'terminal',
      color: '#4f46e5',
    },
    {
      name: 'FILE SYSTEM',
      count: counts.file_manager,
      value: counts.file_manager,
      percentage: Math.round((counts.file_manager / total) * 100),
      tone: 'file',
      color: '#0ea5e9',
    },
    {
      name: 'API / HTTP',
      count: counts.http_requester,
      value: counts.http_requester,
      percentage: Math.round((counts.http_requester / total) * 100),
      tone: 'http',
      color: '#10b981',
    },
    {
      name: 'DATABASE',
      count: counts.database,
      value: counts.database,
      percentage: Math.round((counts.database / total) * 100),
      tone: 'database',
      color: '#f59e0b',
    },
    {
      name: 'AUTONOMOUS',
      count: counts.autonomous,
      value: counts.autonomous,
      percentage: Math.round((counts.autonomous / total) * 100),
      tone: 'in-app',
      color: '#64748b',
    },
  ]
})

// Activity Columns & Rows
const activityColumns = [
  { key: 'event', label: 'Event & Title' },
  { key: 'channel', label: 'Channel' },
  { key: 'priority', label: 'Priority' },
  { key: 'status', label: 'Status' },
  { key: 'timestamp', label: 'Timestamp' },
]

const inferChannel = (prompt = '') => {
  const p = prompt.toLowerCase()
  if (/api|http|webhook|request|url/.test(p)) return 'HTTP'
  if (/file|folder|code|audit|edit|dir/.test(p)) return 'FILE_SYSTEM'
  if (/db|sql|database|table|migrate/.test(p)) return 'DATABASE'
  if (/terminal|command|script|shell|npm/.test(p)) return 'TERMINAL'
  return 'IN_APP'
}

const inferPriority = (run) => {
  const status = String(run.status || '').toUpperCase()
  if (status === 'FAILED') return 'HIGH'
  if (status === 'AWAITING_APPROVAL') return 'CRITICAL'
  return 'NORMAL'
}

const normalizeDisplayStatus = (status = '') => {
  const s = String(status).toUpperCase()
  if (['COMPLETED', 'SUCCESS'].includes(s)) return 'COMPLETED'
  if (['FAILED', 'CANCELLED'].includes(s)) return 'FAILED'
  if (['RUNNING'].includes(s)) return 'RUNNING'
  if (['AWAITING_APPROVAL', 'WAITING_APPROVAL'].includes(s)) return 'PENDING'
  return s || 'PENDING'
}

const activityRows = computed(() => {
  // Recent Activities is a latest-records view, so it must not inherit the
  // chart's selected date / last-N-days filter. The chart and stat cards keep
  // using periodRuns; this table always shows the newest seven server records.
  return (runs.value || []).slice(0, 7).map((run) => {
    const runId = getWorkflowRunId(run) || run.id
    const rawDate = run.created_at || run.started_at || run.createdAt
    const timeStr = rawDate ? new Date(rawDate).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }) : '—'

    return {
      id: runId,
      event: run.goal_prompt || 'Autonomous Task Execution',
      channel: inferChannel(run.goal_prompt),
      priority: inferPriority(run),
      status: normalizeDisplayStatus(run.status),
      timestamp: timeStr,
    }
  })
})

function handleDateSelect(date) {
  selectedCalendarDate.value = date
  isDateFiltered.value = true
  filterDateLabel.value = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

function handleResetDate() {
  selectedCalendarDate.value = new Date()
  isDateFiltered.value = false
  filterDateLabel.value = ''
}
</script>

<style scoped>
/* Header & Shared Status Controls */
.overview-head {
  align-items: flex-start;
  margin-bottom: 0;
}

.head-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.live-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 11px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  background: #f9fafb;
  color: #374151;
  font-size: 12px;
  font-weight: 600;
  user-select: none;
}

.live-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #10b981;
}

.alert-danger,
.inline-error {
  padding: 12px 16px;
  border-radius: 8px;
  background: #fef2f2;
  color: #b91c1c;
  border: 1px solid #fecaca;
  margin-top: 16px;
  font-size: 13.5px;
}

/* ========================================================
   ADMIN DASHBOARD STYLES
======================================================== */
.admin-dashboard {
  max-width: 1280px;
  color: #111827;
}

.dashboard-grid,
.dashboard-bottom-grid {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(290px, 1fr);
  gap: 18px;
  align-items: stretch;
  margin-top: 18px;
}

.delivery-panel,
.card {
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  background: #ffffff;
  padding: 20px 22px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
}

.panel-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.panel-heading h2,
.header-title,
.delivery-title {
  margin: 0;
  color: #111827;
  font-size: 16px;
  font-weight: 650;
  letter-spacing: -0.015em;
}

.panel-heading p,
.sub-header-title,
.delivery-subtitle {
  display: block;
  margin: 3px 0 0;
  color: #6b7280;
  font-size: 13px;
}

.period-filter-controls {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.clear-filter-btn {
  height: 32px;
  padding: 0 10px;
  border-radius: 8px;
  border: 1px solid #c7d2fe;
  background: #eef2ff;
  color: #4f46e5;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.clear-filter-btn:hover {
  background: #e0e7ff;
  color: #4338ca;
}

.period-button {
  height: 32px;
  padding: 0 10px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  color: #374151;
  background: #ffffff;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  outline: none;
  transition: border-color 0.15s ease;
}

.period-button:hover,
.period-button:focus-visible {
  border-color: #cbd5e1;
}

.recent-activities-container {
  margin-top: 0;
}

.recent-activities-col,
.channels-col {
  min-width: 0;
}

.card-recent-activities,
.card-channels {
  height: 100%;
}

.card-recent-activities {
  display: flex;
  flex-direction: column;
}

.table-container {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.table-container :deep(.table-wrapper) {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  min-height: 220px;
  max-height: 410px;
  overflow-x: auto;
  overflow-y: auto;
}

.table-container :deep(.base-table) {
  min-width: 0;
  width: 100%;
}

.table-container.is-fill-body :deep(.base-table) {
  flex: 1 1 auto;
  height: 100%;
}

.table-container :deep(.base-table thead th) {
  position: sticky;
  top: 0;
  z-index: 2;
}

.table-container :deep(.base-table th),
.table-container :deep(.base-table td) {
  padding: 12px 10px;
}

.table-container :deep(.base-table th:first-child),
.table-container :deep(.base-table td:first-child) {
  width: 100%;
  max-width: 0;
  padding-left: 16px;
}

.table-container :deep(.base-table th:not(:first-child)),
.table-container :deep(.base-table td:not(:first-child)) {
  width: 1%;
  white-space: nowrap;
}

.table-container :deep(.base-table th:last-child),
.table-container :deep(.base-table td:last-child) {
  padding-right: 16px;
}

.header-titles {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.see-more-btn {
  display: inline-flex;
  align-items: center;
  height: 32px;
  padding: 0 12px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  background: #ffffff;
  color: #374151;
  font-size: 12.5px;
  font-weight: 600;
  text-decoration: none;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.see-more-btn:hover {
  background: #f9fafb;
  border-color: #cbd5e1;
  color: #111827;
}

.event-title-link {
  font-weight: 600;
  color: #111827;
  font-size: 13.5px;
  text-decoration: none;
  display: block;
  width: 100%;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color 0.15s ease;
}

.event-title-link:hover {
  color: #4f46e5;
  text-decoration: underline;
}

.timestamp-text {
  font-size: 12.5px;
  color: #6b7280;
  white-space: nowrap;
}

.channel-badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 650;
  letter-spacing: 0.03em;
  background: #f1f5f9;
  color: #475569;
}

.channel-badge.terminal {
  color: #4338ca;
  background: #eef2ff;
}

.channel-badge.file_system {
  color: #0369a1;
  background: #e0f2fe;
}

.channel-badge.http {
  color: #047857;
  background: #ecfdf5;
}

.channel-badge.database {
  color: #b45309;
  background: #fef3c7;
}

.channel-badge.in_app {
  color: #334155;
  background: #f1f5f9;
}

.priority-badge {
  display: inline-flex;
  align-items: center;
  min-height: 22px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 650;
  letter-spacing: 0.03em;
  text-transform: uppercase;
}

.priority-badge.normal {
  color: #475569;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
}

.priority-badge.high {
  color: #dc2626;
  background: #fef2f2;
  border: 1px solid #fecaca;
}

.priority-badge.critical {
  color: #991b1b;
  background: #fee2e2;
  border: 1px solid #fca5a5;
}

.status-badge-btn {
  border: none;
  background: transparent;
  padding: 0;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  text-decoration: none;
  transition: opacity 0.15s ease;
}

.status-badge-btn:hover {
  opacity: 0.82;
}

.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 24px;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 650;
  letter-spacing: 0.03em;
  text-transform: uppercase;
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: currentColor;
}

.status-badge.delivered,
.status-badge.read,
.status-badge.completed,
.status-badge.success {
  color: #059669;
  background: #ecfdf5;
  border: 1px solid #a7f3d0;
}

.status-badge.pending,
.status-badge.running,
.status-badge.queued {
  color: #2563eb;
  background: #eff6ff;
  border: 1px solid #bfdbfe;
}

.status-badge.failed {
  color: #dc2626;
  background: #fef2f2;
  border: 1px solid #fecaca;
}

.delivery-channel {
  margin-bottom: 8px;
}

@media (max-width: 1120px) {
  .dashboard-bottom-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 1080px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 680px) {
  .table-container :deep(.base-table) {
    min-width: 540px;
  }

  .table-container :deep(.base-table th:first-child),
  .table-container :deep(.base-table td:first-child) {
    width: auto;
    max-width: 240px;
  }
}

@media (max-width: 720px) {
  .overview-head,
  .panel-heading {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>

<template>
  <DashboardLayout :recent-items="runs">
    <!-- 1. ADMIN DASHBOARD (OmniNotify Real-Time Notification & Performance Style) -->
    <div v-if="isAdmin" class="admin-dashboard">
      <header class="page-heading">
        <div>
          <div class="eyebrow">Overview</div>
          <h1>Dashboard Overview</h1>
          <p class="intro">Monitor autonomous tasks, execution performance, and your agent workspace.</p>
        </div>
        <div class="head-actions">
          <div class="live-pill" title="Real-time WebSocket &amp; background polling active">
            <span class="live-pulse"></span>
            <span>Live Data</span>
          </div>
          <button class="secondary-btn" type="button" :disabled="isRefreshing" :aria-busy="isRefreshing ? 'true' : undefined" @click="manualRefresh">
            <span v-if="isRefreshing" class="btn-loading-spinner" aria-hidden="true"></span>
            <IconRefresh v-else :size="14" />
            <span>{{ isRefreshing ? 'Refreshing…' : 'Refresh' }}</span>
          </button>
        </div>
      </header>

      <p v-if="errorMessage" class="alert alert-danger">{{ errorMessage }}</p>

      <!-- Top Stats Cards (BaseStateCard) -->
      <BaseStateCard :stats="stats" />

      <!-- Performance Grid: SVG Wave Performance Chart (col-8) + Calendar (col-4) -->
      <section class="dashboard-grid">
        <article class="panel delivery-panel">
          <div class="panel-heading">
            <div>
              <h2>Execution performance</h2>
              <p v-if="isDateFiltered">Filtered for week of <strong>{{ filterDateLabel }}</strong></p>
              <p v-else>Task execution delivery over the last {{ days }} days</p>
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
          />
        </article>

        <CalendarDate
          class="card-panel-col"
          :model-value="selectedCalendarDate"
          @select-date="handleDateSelect"
          @reset-date="handleResetDate"
        />
      </section>

      <!-- Bottom Grid: Recent Activities Table (col-8) + Execution Channels Donut (col-4) -->
      <div class="recent-activities-container">
        <div class="dashboard-bottom-grid">
          <div class="recent-activities-col">
            <div class="card card-recent-activities">
              <div class="header-titles">
                <div class="desc">
                  <h4 class="header-title">Recent Activities</h4>
                  <span class="sub-header-title">Latest autonomous execution records</span>
                </div>
                <div class="btn-see-more">
                  <RouterLink class="btn see-more-btn" to="/workflows">See more</RouterLink>
                </div>
              </div>

              <div class="table-container">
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
                <h3 class="delivery-title">Execution Channels</h3>
                <span class="delivery-subtitle">Tools and runtime distribution</span>
              </div>
              <DeliveryChannelChart :channels="channels" />
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 2. DEVELOPER DASHBOARD (Classic Kairo Style) -->
    <section v-else class="section-page">
      <div class="section-head">
        <div>
          <div class="eyebrow">Overview</div>
          <h1>Dashboard &amp; Metrics</h1>
          <p>Overall system performance, active autonomous tasks, and operational costs.</p>
        </div>
        <div class="head-actions">
          <div class="live-pill" title="Real-time WebSocket &amp; background polling active">
            <span class="live-pulse"></span>
            <span>Live Data</span>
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

// Admin Top 4 Stat Cards
const stats = computed(() => {
  const totalRuns = metrics.value?.totalRuns || 0
  const completed = metrics.value?.completed || 0
  const failed = metrics.value?.failed || 0
  const activeTasks = metrics.value?.activeTasks || 0
  const successRate = metrics.value?.successRate || 100

  return [
    {
      label: 'Total workflows',
      value: formatNumber(totalRuns),
      change: 'Selected period',
      changeTone: 'neutral',
      icon: 'arrow',
      tone: 'purple',
    },
    {
      label: 'Delivered successfully',
      value: formatNumber(completed),
      change: `${successRate}% of total`,
      changeTone: 'positive',
      icon: 'check',
      tone: 'green',
    },
    {
      label: 'Active tasks & agents',
      value: formatNumber(activeTasks),
      change: 'In flight',
      changeTone: 'neutral',
      icon: 'users',
      tone: 'blue',
    },
    {
      label: 'Failed deliveries',
      value: formatNumber(failed),
      change: totalRuns > 0 ? `${((failed / totalRuns) * 100).toFixed(1)}% of total` : '0.0%',
      changeTone: 'negative',
      icon: 'alert',
      tone: 'red',
    },
  ]
})

// Performance Activity Data (grouped by day for DeliveryPerformanceImage SVG chart)
const activityData = computed(() => {
  const dailyMap = new Map()

  const list = runs.value || []
  list.forEach((run) => {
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

  // Ensure current week days have at least a baseline so SVG line connects cleanly
  const now = new Date()
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    if (!dailyMap.has(key)) {
      dailyMap.set(key, { date: key, total: 0, delivered: 0, pending: 0, failed: 0 })
    }
  }

  return Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date))
})

// Channel / Tool Distribution for Donut Chart
const channels = computed(() => {
  const list = runs.value || []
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
      color: '#8751ff',
    },
    {
      name: 'FILE SYSTEM',
      count: counts.file_manager,
      value: counts.file_manager,
      percentage: Math.round((counts.file_manager / total) * 100),
      tone: 'file',
      color: '#54249b',
    },
    {
      name: 'API / HTTP',
      count: counts.http_requester,
      value: counts.http_requester,
      percentage: Math.round((counts.http_requester / total) * 100),
      tone: 'http',
      color: '#351276',
    },
    {
      name: 'DATABASE',
      count: counts.database,
      value: counts.database,
      percentage: Math.round((counts.database / total) * 100),
      tone: 'database',
      color: '#c1b2fa',
    },
    {
      name: 'AUTONOMOUS',
      count: counts.autonomous,
      value: counts.autonomous,
      percentage: Math.round((counts.autonomous / total) * 100),
      tone: 'in-app',
      color: '#a58bef',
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
  if (['COMPLETED', 'SUCCESS'].includes(s)) return 'DELIVERED'
  if (['FAILED', 'CANCELLED'].includes(s)) return 'FAILED'
  if (['RUNNING'].includes(s)) return 'PENDING'
  if (['AWAITING_APPROVAL', 'WAITING_APPROVAL'].includes(s)) return 'QUEUED'
  return s || 'PENDING'
}

const activityRows = computed(() => {
  return (runs.value || []).slice(0, 8).map((run) => {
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
/* Common Header Elements */
.page-heading,
.section-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 8px;
}

.eyebrow {
  margin-bottom: 6px;
  color: #8751ff;
  font-size: 13px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

h1 {
  font-size: 32px;
  font-weight: 800;
  line-height: 1.1;
  color: #111827;
  letter-spacing: -0.02em;
}

.intro,
.section-head p {
  margin-top: 8px;
  color: #697489;
  font-size: 15px;
}

.head-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.live-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  font-weight: 600;
  color: #15803d;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  padding: 5px 12px;
  border-radius: 999px;
  user-select: none;
}

.live-pulse {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #16a34a;
  box-shadow: 0 0 0 2px rgba(34, 197, 94, 0.25);
  animation: pulse-dot 2s infinite ease-in-out;
}

@keyframes pulse-dot {
  0%, 100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.4;
    transform: scale(0.85);
  }
}

.secondary-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #ffffff;
  color: #334155;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.secondary-btn:hover:not(:disabled) {
  background: #f8fafc;
  border-color: #cbd5e1;
}

.alert-danger,
.inline-error {
  padding: 12px 16px;
  border-radius: 8px;
  background: #fef2f2;
  color: #b91c1c;
  border: 1px solid #fecaca;
  margin-top: 14px;
  font-size: 13.5px;
}

/* ========================================================
   ADMIN DASHBOARD STYLES (OmniNotify style)
======================================================== */
.admin-dashboard {
  color: #152033;
  width: 100%;
}

.dashboard-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  margin-top: 20px;
}

.dashboard-grid .delivery-panel {
  flex: 0 0 calc(66.666667% - 9px);
  min-width: 0;
  border: 1px solid #e3e5e9;
  border-radius: 14px;
  background: #fff;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.02);
}

.dashboard-grid .card-panel-col {
  flex: 0 0 calc(33.333333% - 9px);
  min-width: 0;
}

.panel-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 8px;
}

.panel-heading h2 {
  font-size: 20px;
  font-weight: 700;
  color: #152033;
  margin: 0;
}

.panel-heading p {
  margin-top: 4px;
  color: #697489;
  font-size: 14px;
}

.period-filter-controls {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.clear-filter-btn {
  padding: 7px 12px;
  border-radius: 7px;
  border: 1px solid #ddd6fe;
  background: #f5f3ff;
  color: #8751ff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.clear-filter-btn:hover {
  background: #ede9fe;
  color: #7c3aed;
}

.period-button {
  padding: 7px 12px;
  border: 1px solid #e3e5e9;
  border-radius: 7px;
  color: #697489;
  background: #fff;
  font-size: 13px;
  cursor: pointer;
  outline: none;
}

.recent-activities-container {
  margin-top: 20px;
}

.dashboard-bottom-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
}

.recent-activities-col {
  flex: 0 0 calc(66.666667% - 9px);
  min-width: 0;
}

.channels-col {
  flex: 0 0 calc(33.333333% - 9px);
  min-width: 0;
}

.card {
  border: 1px solid #e3e5e9;
  border-radius: 14px;
  background: #fff;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.02);
}

.card-recent-activities {
  border-radius: 14px;
}

.header-titles {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.header-title {
  font-size: 20px;
  font-weight: 700;
  color: #152033;
  margin: 0;
}

.sub-header-title {
  font-size: 14px;
  color: #697489;
  display: block;
  margin-top: 4px;
}

.see-more-btn {
  background-color: #fff;
  color: #111827;
  border: 1px solid #e3e5e9;
  font-size: 13px;
  font-weight: 600;
  padding: 6px 14px;
  border-radius: 8px;
  text-decoration: none;
  display: inline-block;
  transition: all 0.2s ease;
}

.see-more-btn:hover {
  background: #f8fafc;
  border-color: #cbd5e1;
}

.event-title-link {
  font-weight: 600;
  color: #152033;
  font-size: 14px;
  text-decoration: none;
  display: block;
  max-width: 300px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color 0.15s ease;
}

.event-title-link:hover {
  color: #8751ff;
  text-decoration: underline;
}

.timestamp-text {
  font-size: 13px;
  color: #697489;
  white-space: nowrap;
}

.channel-badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 9px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.03em;
  background: #f1f5f9;
  color: #475569;
}

.channel-badge.terminal {
  color: #0284c7;
  background: #e0f2fe;
}

.channel-badge.file_system {
  color: #7c3aed;
  background: #f3e8ff;
}

.channel-badge.http {
  color: #4338ca;
  background: #e0e7ff;
}

.channel-badge.database {
  color: #d97706;
  background: #fef3c7;
}

.channel-badge.in_app {
  color: #0d9488;
  background: #ccfbf1;
}

.priority-badge {
  display: inline-flex;
  align-items: center;
  min-height: 22px;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.03em;
  text-transform: uppercase;
}

.priority-badge.normal {
  color: #475569;
  background: #f1f5f9;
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
  transition: transform 0.15s ease;
}

.status-badge-btn:hover {
  transform: scale(1.05);
}

.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 24px;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 700;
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

.delivery-title {
  font-size: 20px;
  font-weight: 700;
  color: #152033;
  margin: 0;
}

.delivery-subtitle {
  font-size: 14px;
  color: #697489;
  display: block;
  margin-top: 4px;
}

@media (max-width: 1024px) {
  .dashboard-grid .delivery-panel,
  .dashboard-grid .card-panel-col,
  .recent-activities-col,
  .channels-col {
    flex: 0 0 100%;
  }

  .page-heading {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>

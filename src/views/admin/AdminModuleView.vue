<template>
  <DashboardLayout>
    <section class="section-page admin-module-page">
      <div class="section-head">
        <div>
          <div class="eyebrow">Administration</div>
          <h1>{{ currentModule.title }}</h1>
          <p>{{ currentModule.description }}</p>
        </div>
        <button class="secondary-btn" type="button" :disabled="loading" @click="load">
          <IconRefresh :size="14" :class="{ 'spin-icon': loading }" />
          {{ loading ? 'Refreshing…' : 'Refresh' }}
        </button>
      </div>

      <div v-if="errorMessage" class="inline-error">{{ errorMessage }}</div>

      <div class="stats-grid admin-module-stats">
        <article class="soft-card stat-card">
          <div class="stat-header">
            <span class="stat-label">Module</span>
            <span class="stat-badge purple">Admin</span>
          </div>
          <div class="stat-value">{{ currentModule.shortTitle }}</div>
          <div class="stat-desc">Protected by Admin / Operator access</div>
        </article>
        <article class="soft-card stat-card">
          <div class="stat-header">
            <span class="stat-label">Records loaded</span>
            <span class="stat-badge blue">{{ rows.length }}</span>
          </div>
          <div class="stat-value">{{ rows.length.toLocaleString() }}</div>
          <div class="stat-desc">Returned by the Admin API</div>
        </article>
        <article class="soft-card stat-card">
          <div class="stat-header">
            <span class="stat-label">Connection</span>
            <span class="stat-badge" :class="connectionTone">{{ connectionLabel }}</span>
          </div>
          <div class="stat-value">{{ connectionLabel }}</div>
          <div class="stat-desc">Endpoint: {{ currentModule.endpoint }}</div>
        </article>
      </div>

      <div class="section-subhead admin-module-subhead">
        <div>
          <h2>{{ currentModule.tableTitle }}</h2>
          <span class="subhead-meta">Live data from the protected Admin API</span>
        </div>
        <code class="admin-endpoint">{{ currentModule.endpoint }}</code>
      </div>

      <div v-if="loading" class="empty-state">Loading {{ currentModule.shortTitle.toLowerCase() }}…</div>
      <div v-else-if="rows.length" class="soft-card admin-table-card">
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th v-for="column in currentModule.columns" :key="column.key">{{ column.label }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, index) in rows" :key="row.id || row.uuid || index">
                <td v-for="column in currentModule.columns" :key="column.key">
                  <span :class="{ 'admin-status': column.key === 'status' }">
                    {{ formatCell(row, column) }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <div v-else class="soft-card admin-empty-state">
        <component :is="currentModule.icon" :size="22" />
        <h2>{{ currentModule.emptyTitle }}</h2>
        <p>{{ emptyMessage }}</p>
        <button class="secondary-btn" type="button" @click="load">
          <IconRefresh :size="14" /> Try again
        </button>
      </div>
    </section>
  </DashboardLayout>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import DashboardLayout from '@/components/layout/DashboardLayout.vue'
import {
  IconActivity,
  IconFileText,
  IconRefresh,
  IconShieldCheck,
  IconUsers,
} from '@tabler/icons-vue'
import { api, ApiError } from '@/services/api'

const props = defineProps({
  module: { type: String, default: 'users' },
})

const MODULES = {
  users: {
    title: 'Users',
    shortTitle: 'User management',
    description: 'Review workspace accounts, roles, and account status from one controlled view.',
    tableTitle: 'Workspace users',
    endpoint: '/admin/users',
    icon: IconUsers,
    emptyTitle: 'No user records available',
    columns: [
      { key: 'name', label: 'Name', aliases: ['full_name', 'fullName', 'display_name'] },
      { key: 'email', label: 'Email' },
      { key: 'role', label: 'Role' },
      { key: 'status', label: 'Status' },
      { key: 'created_at', label: 'Created' },
    ],
  },
  roles: {
    title: 'Roles & Permissions',
    shortTitle: 'Access control',
    description: 'Review role definitions and keep privileged workspace access explicit.',
    tableTitle: 'Configured roles',
    endpoint: '/admin/roles',
    icon: IconShieldCheck,
    emptyTitle: 'No role records available',
    columns: [
      { key: 'name', label: 'Role', aliases: ['role', 'label'] },
      { key: 'description', label: 'Description' },
      { key: 'users', label: 'Users', aliases: ['user_count', 'member_count'] },
      { key: 'status', label: 'Status' },
    ],
  },
  'audit-logs': {
    title: 'Audit Logs',
    shortTitle: 'Audit history',
    description: 'Trace sensitive account, workflow, and system actions with accountable records.',
    tableTitle: 'Recent security events',
    endpoint: '/admin/audit-logs',
    icon: IconFileText,
    emptyTitle: 'No audit events available',
    columns: [
      { key: 'action', label: 'Action', aliases: ['event', 'event_type'] },
      { key: 'actor', label: 'Actor', aliases: ['user', 'user_email'] },
      { key: 'resource', label: 'Resource', aliases: ['target'] },
      { key: 'status', label: 'Status' },
      { key: 'created_at', label: 'Time', aliases: ['timestamp'] },
    ],
  },
  health: {
    title: 'System Health',
    shortTitle: 'System health',
    description: 'Monitor the availability of the services that power KAIRO workflows and agents.',
    tableTitle: 'Service checks',
    endpoint: '/admin/health',
    icon: IconActivity,
    emptyTitle: 'No health checks available',
    columns: [
      { key: 'service', label: 'Service', aliases: ['name'] },
      { key: 'status', label: 'Status', aliases: ['state'] },
      { key: 'latency', label: 'Latency', aliases: ['latency_ms'] },
      { key: 'checked_at', label: 'Last checked', aliases: ['timestamp', 'created_at'] },
    ],
  },
}

const rows = ref([])
const loading = ref(false)
const errorMessage = ref('')
const endpointAvailable = ref(null)

const moduleKey = computed(() => MODULES[props.module] ? props.module : 'users')
const currentModule = computed(() => MODULES[moduleKey.value])
const connectionLabel = computed(() => {
  if (endpointAvailable.value === true) return 'Connected'
  if (endpointAvailable.value === false) return 'Not connected'
  return 'Unknown'
})
const connectionTone = computed(() => {
  if (endpointAvailable.value === true) return 'green'
  if (endpointAvailable.value === false) return 'orange'
  return 'blue'
})
const emptyMessage = computed(() => {
  if (endpointAvailable.value === false) {
    return `The frontend is ready, but ${currentModule.value.endpoint} is not available in the current backend yet.`
  }
  return 'The Admin API returned no records for this section.'
})

const getValue = (row, column) => {
  const keys = [column.key, ...(column.aliases || [])]
  return keys.map((key) => row?.[key]).find((value) => value !== undefined && value !== null && value !== '')
}

const formatCell = (row, column) => {
  const value = getValue(row, column)
  if (value === undefined) return '—'
  if (column.key.includes('at') || column.key === 'timestamp' || column.key === 'checked_at') {
    const date = new Date(value)
    if (!Number.isNaN(date.getTime())) return date.toLocaleString()
  }
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

const extractRows = (response) => {
  const data = response?.data ?? response
  if (Array.isArray(data)) return data
  if (!data || typeof data !== 'object') return []

  const candidates = [data.items, data.records, data.users, data.roles, data.logs, data.events, data.checks]
  return candidates.find(Array.isArray) || []
}

const load = async () => {
  loading.value = true
  errorMessage.value = ''
  endpointAvailable.value = null
  try {
    const response = await api.getAdminModule(moduleKey.value)
    rows.value = extractRows(response)
    endpointAvailable.value = true
  } catch (error) {
    rows.value = []
    endpointAvailable.value = error?.status === 404 ? false : null
    if (error?.status !== 404) {
      errorMessage.value = error instanceof ApiError ? error.message : 'Unable to load Admin data.'
    }
  } finally {
    loading.value = false
  }
}

watch(moduleKey, load)
onMounted(load)
</script>

<style scoped>
.admin-module-page { max-width: 1180px; }
.admin-module-stats { margin-top: 22px; }
.admin-module-subhead { align-items: center; margin-top: 28px; }
.admin-module-subhead h2 { margin-bottom: 4px; }
.admin-endpoint {
  padding: 6px 9px;
  border: 1px solid #e7e9ef;
  border-radius: 7px;
  color: #777d8c;
  background: #f8f9fb;
  font-size: 11px;
}
.admin-table-card { overflow: hidden; margin-top: 14px; padding: 0; }
.admin-table-wrap { overflow-x: auto; }
.admin-table { width: 100%; min-width: 680px; border-collapse: collapse; }
.admin-table th,
.admin-table td { padding: 13px 16px; border-bottom: 1px solid #eef0f3; text-align: left; white-space: nowrap; }
.admin-table th { color: #777d8c; background: #fafbfc; font-size: 11px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; }
.admin-table td { color: #2d3340; font-size: 13px; }
.admin-table tbody tr:last-child td { border-bottom: 0; }
.admin-status { color: #4f46e5; font-weight: 650; }
.admin-empty-state { display: grid; justify-items: center; gap: 10px; margin-top: 14px; padding: 48px 24px; color: #8b91a0; text-align: center; }
.admin-empty-state h2 { margin: 0; color: #252b38; font-size: 17px; }
.admin-empty-state p { max-width: 520px; margin: 0 0 6px; color: #8b91a0; font-size: 13px; line-height: 1.6; }
@media (max-width: 720px) {
  .admin-module-subhead { align-items: flex-start; flex-direction: column; gap: 10px; }
}
</style>

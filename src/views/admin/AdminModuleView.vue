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

      <div class="soft-card admin-table-card">
        <BaseTable
          :caption="currentModule.tableTitle"
          :columns="currentModule.columns"
          :rows="tableRows"
          :loading="loading"
          :empty-message="tableEmptyMessage"
          row-key="id"
        >
          <template #cell-profile="{ row }">
            <div class="admin-profile-cell">
              <img
                class="admin-profile-avatar"
                :src="row.avatar_url || defaultAvatar"
                :alt="`${row.full_name || 'Developer'} profile`"
                @error="handleAvatarError"
              >
              <div class="admin-profile-copy">
                <span class="admin-name-cell">{{ row.full_name || 'Unnamed developer' }}</span>
                <span class="admin-profile-email">{{ row.email || '—' }}</span>
              </div>
            </div>
          </template>
          <template #cell-phone_number="{ value }">
            {{ value || '—' }}
          </template>
          <template #cell-gender="{ value }">
            {{ value || '—' }}
          </template>
          <template #cell-status="{ row, value }">
            <span class="admin-status">{{ formatStatus(row, value) }}</span>
          </template>
          <template #cell-created_at="{ value }">
            {{ formatDate(value) }}
          </template>
          <template #cell-checked_at="{ value }">
            {{ formatDate(value) }}
          </template>
          <template #cell-timestamp="{ value }">
            {{ formatDate(value) }}
          </template>
        </BaseTable>
      </div>
    </section>
  </DashboardLayout>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import DashboardLayout from '@/components/layout/DashboardLayout.vue'
import BaseTable from '@/components/common/BaseTable.vue'
import defaultAvatar from '@/assets/default-avatar.jpg'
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
    title: 'Developers',
    shortTitle: 'Developer management',
    description: 'Review developer profiles, contact details, and account status from one controlled view.',
    tableTitle: 'Developer profiles',
    endpoint: '/admin/users',
    icon: IconUsers,
    emptyTitle: 'No developer records available',
    columns: [
      { key: 'profile', label: 'Profile' },
      { key: 'phone_number', label: 'Phone', aliases: ['phoneNumber'] },
      { key: 'gender', label: 'Gender' },
      { key: 'role', label: 'Role' },
      { key: 'status', label: 'Status', aliases: ['is_active', 'account_status'] },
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
const tableEmptyMessage = computed(() => {
  if (endpointAvailable.value === false) return `${currentModule.value.endpoint} is not available.`
  return `No ${currentModule.value.shortTitle.toLowerCase()} records available.`
})

const getValue = (row, column) => {
  const keys = [column.key, ...(column.aliases || [])]
  return keys.map((key) => row?.[key]).find((value) => value !== undefined && value !== null && value !== '')
}

const tableRows = computed(() => rows.value.map((row) => {
  const normalizedRow = { ...row }
  currentModule.value.columns.forEach((column) => {
    if (normalizedRow[column.key] === undefined || normalizedRow[column.key] === null || normalizedRow[column.key] === '') {
      const value = getValue(row, column)
      if (value !== undefined) normalizedRow[column.key] = value
    }
  })
  return normalizedRow
}))

const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString()
}

const formatStatus = (row, value) => {
  if (value === undefined || value === null || value === '') return '—'
  if (value === true || value === 1 || value === '1') return 'Active'
  if (value === false || value === 0 || value === '0') return 'Inactive'
  return String(value)
}

const handleAvatarError = (event) => {
  if (event.target.src !== defaultAvatar) event.target.src = defaultAvatar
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
    const response = moduleKey.value === 'users'
      ? await api.getAllUsers()
      : await api.getAdminModule(moduleKey.value)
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
.admin-table-card { margin-top: 14px; padding: 0; }
.admin-profile-cell { display: flex; align-items: center; gap: 10px; min-width: 190px; }
.admin-profile-avatar { width: 34px; height: 34px; border: 1px solid #e3e5e9; border-radius: 50%; object-fit: cover; }
.admin-profile-copy { display: grid; gap: 2px; min-width: 0; }
.admin-name-cell { color: #152033; font-weight: 650; }
.admin-profile-email { color: #7f899c; font-size: 12px; }
.admin-status { color: #4f46e5; font-weight: 650; }
@media (max-width: 720px) {
  .admin-module-subhead { align-items: flex-start; flex-direction: column; gap: 10px; }
}
</style>

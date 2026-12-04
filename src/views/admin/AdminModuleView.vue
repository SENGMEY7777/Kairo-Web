<template>
  <DashboardLayout>
    <section class="section-page admin-module-page">
      <div class="section-head">
        <div>
          <div class="eyebrow">Administration</div>
          <h1>{{ currentModule.title }}</h1>
          <p>{{ currentModule.description }}</p>
        </div>
        <button class="secondary-btn" type="button" :disabled="loading" :aria-busy="loading ? 'true' : undefined" @click="load">
          <span v-if="loading" class="btn-loading-spinner" aria-hidden="true"></span>
          <IconRefresh v-else :size="14" />
          <span>{{ loading ? 'Refreshing…' : 'Refresh' }}</span>
        </button>
      </div>

      <div v-if="errorMessage" class="inline-error">{{ errorMessage }}</div>

      <BaseStateCard v-if="moduleKey === 'users'" :stats="userStats" />

      <div v-else class="stats-grid admin-module-stats">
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
        <Transition name="table-page" mode="out-in">
          <BaseTable
            :key="tablePageKey"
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
                :alt="`${row.full_name || 'User'} profile`"
                @error="handleAvatarError"
              >
              <div class="admin-profile-copy">
                <span class="admin-name-cell">{{ row.full_name || 'Unnamed user' }}</span>
                <span class="admin-profile-email">{{ row.email || '—' }}</span>
              </div>
            </div>
          </template>
          <template #cell-phone_number="{ value }">
            {{ value || 'Null' }}
          </template>
          <template #cell-gender="{ value }">
            {{ value || 'Null' }}
          </template>
          <template #cell-status="{ row, value }">
            <span class="admin-status" :class="statusClass(value)">{{ formatStatus(row, value) }}</span>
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
        </Transition>
        <nav v-if="moduleKey === 'users' && totalPages > 1" class="pagination-bar" aria-label="Users pagination">
          <div class="pagination-info">
            Showing <strong>{{ paginationStart }}</strong>–<strong>{{ paginationEnd }}</strong> of <strong>{{ totalRecords }}</strong> users
          </div>
          <div class="pagination-controls">
            <button
              class="pagination-btn"
              type="button"
              :disabled="loading || currentPage === 1"
              aria-label="Previous page"
              @click="load(currentPage - 1)"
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
                  @click="load(page)"
                >
                  {{ page }}
                </button>
              </template>
            </div>

            <button
              class="pagination-btn"
              type="button"
              :disabled="loading || currentPage === totalPages"
              aria-label="Next page"
              @click="load(currentPage + 1)"
            >
              <span>Next</span>
              <IconChevronRight :size="15" />
            </button>
          </div>
        </nav>
      </div>
    </section>
  </DashboardLayout>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import DashboardLayout from '@/components/layout/DashboardLayout.vue'
import BaseTable from '@/components/common/BaseTable.vue'
import BaseStateCard from '@/components/common/BaseStateCard.vue'
import defaultAvatar from '@/assets/default-avatar.jpg'
import {
  IconActivity,
  IconChevronLeft,
  IconChevronRight,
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
    description: 'Review user profiles, roles, contact details, and account status from one controlled view.',
    tableTitle: 'Workspace users',
    endpoint: '/admin/users',
    icon: IconUsers,
    emptyTitle: 'No user records available',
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
const currentPage = ref(1)
const pageSize = ref(10)
const totalRecords = ref(0)
const totalPages = ref(1)
const userSummary = ref({ active: 0, verified: 0, incomplete: 0 })
const tablePageKey = ref(0)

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
const paginationStart = computed(() => totalRecords.value ? ((currentPage.value - 1) * pageSize.value) + 1 : 0)
const paginationEnd = computed(() => Math.min(currentPage.value * pageSize.value, totalRecords.value))
const displayedPages = computed(() => {
  const total = totalPages.value
  const current = currentPage.value
  if (total <= 7) return Array.from({length: total}, (_, index) => index + 1)

  if (current <= 4) return [1, 2, 3, 4, 5, '...', total]
  if (current >= total - 3) return [1, '...', total - 4, total - 3, total - 2, total - 1, total]
  return [1, '...', current - 1, current, current + 1, '...', total]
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

const userStats = computed(() => {
  const total = totalRecords.value
  const active = userSummary.value.active
  const verified = userSummary.value.verified
  const incomplete = userSummary.value.incomplete
  const percentage = (value) => total ? `${Math.round((value / total) * 100)}% of total` : '0% of total'

  return [
    {
      label: 'Total users',
      value: total.toLocaleString(),
      change: 'Workspace accounts',
      changeTone: 'positive',
      subtitle: 'Returned by the Admin API',
      icon: 'users',
      tone: 'purple',
    },
    {
      label: 'Active users',
      value: active.toLocaleString(),
      change: percentage(active),
      changeTone: 'positive',
      subtitle: 'Currently active',
      icon: 'check',
      tone: 'green',
    },
    {
      label: 'Verified profiles',
      value: verified.toLocaleString(),
      change: percentage(verified),
      changeTone: 'positive',
      subtitle: 'Email verification complete',
      icon: 'check',
      tone: 'blue',
    },
    {
      label: 'Incomplete profiles',
      value: incomplete.toLocaleString(),
      change: percentage(incomplete),
      changeTone: 'negative',
      subtitle: 'Phone or gender missing',
      icon: 'alert',
      tone: 'red',
    },
  ]
})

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

const statusClass = (value) => {
  if (value === true || value === 1 || value === '1' || String(value).toLowerCase() === 'active') {
    return 'admin-status-active'
  }
  if (value === false || value === 0 || value === '0' || String(value).toLowerCase() === 'inactive') {
    return 'admin-status-inactive'
  }
  return 'admin-status-default'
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

const load = async (page = 1) => {
  loading.value = true
  errorMessage.value = ''
  endpointAvailable.value = null
  if (moduleKey.value === 'users') currentPage.value = Math.max(1, Number(page) || 1)
  try {
    const response = moduleKey.value === 'users'
      ? await api.getAllUsers(currentPage.value)
      : await api.getAdminModule(moduleKey.value)
    rows.value = extractRows(response)
    if (moduleKey.value === 'users') {
      const meta = response?.meta || {}
      pageSize.value = Number(meta.limit) || 10
      totalRecords.value = Number(meta.total) || 0
      totalPages.value = Math.max(1, Number(meta.totalPages) || 1)
      userSummary.value = {
        active: Number(meta.stats?.active) || 0,
        verified: Number(meta.stats?.verified) || 0,
        incomplete: Number(meta.stats?.incomplete) || 0,
      }
    } else {
      totalRecords.value = rows.value.length
      totalPages.value = 1
    }
    tablePageKey.value += 1
    endpointAvailable.value = true
  } catch (error) {
    rows.value = []
    if (moduleKey.value === 'users') {
      totalRecords.value = 0
      totalPages.value = 1
      userSummary.value = { active: 0, verified: 0, incomplete: 0 }
    }
    endpointAvailable.value = error?.status === 404 ? false : null
    if (error?.status !== 404) {
      errorMessage.value = error instanceof ApiError ? error.message : 'Unable to load Admin data.'
    }
  } finally {
    loading.value = false
  }
}

watch(moduleKey, () => {
  currentPage.value = 1
  load(1)
})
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
.admin-status { display: inline-flex; align-items: center; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; line-height: 1.2; }
.admin-status-active { color: #15803d; background: #dcfce7; }
.admin-status-inactive { color: #b91c1c; background: #fee2e2; }
.admin-status-default { color: #4f46e5; background: #eef2ff; }
.pagination-bar { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-top: 24px; padding-top: 16px; border-top: 1px solid #f3f4f6; flex-wrap: wrap; }
.pagination-info { color: #6b7280; font-size: 13px; }
.pagination-info strong { color: #111827; font-weight: 600; }
.pagination-controls { display: flex; align-items: center; gap: 8px; }
.pagination-btn { display: inline-flex; align-items: center; gap: 5px; height: 34px; padding: 0 12px; border: 1px solid #e5e7eb; border-radius: 8px; color: #374151; background: #fff; font-size: 12.5px; font-weight: 500; cursor: pointer; transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease, background 0.18s ease; }
.pagination-btn:hover:not(:disabled) { border-color: #d1d5db; color: #111827; background: #f9fafb; transform: translateY(-2px); box-shadow: 0 6px 14px rgba(15, 23, 42, 0.08); }
.pagination-btn:active:not(:disabled) { transform: translateY(0) scale(0.97); box-shadow: 0 2px 5px rgba(15, 23, 42, 0.08); }
.pagination-btn:disabled { opacity: 0.45; background: #fafafa; cursor: not-allowed; }
.pagination-btn:focus-visible, .page-number-btn:focus-visible { outline: 3px solid rgba(79, 70, 229, 0.22); outline-offset: 2px; }
.page-numbers { display: flex; align-items: center; gap: 4px; }
.page-number-btn { display: grid; place-items: center; min-width: 34px; height: 34px; padding: 0 6px; border: 1px solid transparent; border-radius: 8px; color: #4b5563; background: transparent; font-size: 12.5px; font-weight: 600; cursor: pointer; transition: transform 0.18s ease, color 0.18s ease, background 0.18s ease, box-shadow 0.18s ease; }
.page-number-btn:hover:not(.active):not(:disabled) { color: #111827; background: #f3f4f6; transform: translateY(-2px); }
.page-number-btn.active { border-color: #111827; color: #fff; background: #111827; box-shadow: 0 5px 12px rgba(15, 23, 42, 0.18); }
.page-number-btn:active:not(:disabled) { transform: scale(0.92); }
.page-number-btn:disabled { cursor: not-allowed; }
.page-ellipsis { display: grid; place-items: center; width: 28px; height: 34px; color: #9ca3af; font-size: 13px; }
.table-page-enter-active, .table-page-leave-active { transition: opacity 0.24s ease, transform 0.24s ease; }
.table-page-enter-from { opacity: 0; transform: translateX(14px); }
.table-page-leave-to { opacity: 0; transform: translateX(-14px); }
@media (prefers-reduced-motion: reduce) {
  .pagination-btn, .page-number-btn, .table-page-enter-active, .table-page-leave-active { transition: none; }
  .pagination-btn:hover:not(:disabled), .pagination-btn:active:not(:disabled), .page-number-btn:hover:not(.active):not(:disabled), .page-number-btn:active:not(:disabled) { transform: none; }
}
@media (max-width: 720px) {
  .admin-module-subhead { align-items: flex-start; flex-direction: column; gap: 10px; }
  .pagination-bar { flex-direction: column; align-items: stretch; }
  .pagination-controls { justify-content: space-between; }
}
</style>

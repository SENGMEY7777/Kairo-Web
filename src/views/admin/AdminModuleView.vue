<template>
  <DashboardLayout>
    <section class="section-page admin-module-page">
      <header class="section-head">
        <div>
          <div class="eyebrow">Administration</div>
          <h1>{{ currentModule.title }}</h1>
          <p>{{ currentModule.description }}</p>
        </div>
        <button
          class="secondary-btn admin-refresh-btn"
          type="button"
          :disabled="loading"
          :aria-busy="loading ? 'true' : undefined"
          @click="load(currentPage)"
        >
          <span v-if="loading" class="btn-loading-spinner" aria-hidden="true"></span>
          <IconRefresh v-else :size="15" />
          <span>{{ loading ? 'Refreshing…' : 'Refresh' }}</span>
        </button>
      </header>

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
            <span class="stat-label">Records</span>
            <span class="stat-badge blue">{{ rows.length }}</span>
          </div>
          <div class="stat-value">{{ rows.length.toLocaleString() }}</div>
          <div class="stat-desc">Active entries in this view</div>
        </article>
        <article class="soft-card stat-card">
          <div class="stat-header">
            <span class="stat-label">Connection</span>
            <span class="stat-badge" :class="connectionTone">{{ connectionLabel }}</span>
          </div>
          <div class="stat-value">{{ connectionLabel }}</div>
          <div class="stat-desc">Live service status</div>
        </article>
      </div>

      <div class="soft-card admin-table-card">
        <div class="table-toolbar">
          <div class="table-toolbar-heading">
            <div class="table-title-row">
              <h2>{{ currentModule.tableTitle }}</h2>
              <span v-if="totalRecords > 0" class="table-count-pill">{{ totalRecords.toLocaleString() }}</span>
            </div>
            <p class="table-subtitle">{{ currentModule.tableSubtitle }}</p>
          </div>

          <div class="table-toolbar-actions">
            <label class="table-search">
              <IconSearch class="table-search-icon" :size="15" aria-hidden="true" />
              <input
                v-model.trim="searchQuery"
                type="search"
                :placeholder="currentModule.searchPlaceholder || 'Search records…'"
                aria-label="Search table records"
              >
              <button
                v-if="searchQuery"
                type="button"
                class="table-search-clear"
                aria-label="Clear search"
                @click="searchQuery = ''"
              >
                <IconX :size="13" />
              </button>
            </label>

            <select
              v-if="moduleKey === 'users'"
              v-model="statusFilter"
              class="table-filter-select"
              aria-label="Filter by account status"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        <BaseTable
          :caption="currentModule.tableTitle"
            :columns="currentModule.columns"
            :rows="paginatedTableRows"
            :loading="loading"
            :empty-message="tableEmptyMessage"
            row-key="id"
          >
            <template #cell-profile="{ row }">
              <div class="admin-profile-cell">
                <img
                  v-if="row.avatar_url && !brokenAvatars[rowIdentityKey(row)]"
                  class="admin-profile-avatar"
                  :src="row.avatar_url"
                  :alt="`${row.full_name || row.email || 'User'} avatar`"
                  @error="markAvatarBroken(row)"
                >
                <span
                  v-else
                  class="admin-avatar-fallback"
                  :style="getAvatarStyle(row)"
                  aria-hidden="true"
                >
                  {{ getInitials(row) }}
                </span>
                <div class="admin-profile-copy">
                  <span class="admin-name-cell">{{ row.full_name || 'Unnamed user' }}</span>
                  <span class="admin-profile-email">{{ row.email || '—' }}</span>
                </div>
              </div>
            </template>

            <template #cell-phone_number="{ value }">
              <span v-if="isMissingField(value)" class="cell-empty">Null</span>
              <span v-else class="cell-tabular">{{ String(value).trim() }}</span>
            </template>

            <template #cell-gender="{ value }">
              <span v-if="isMissingField(value)" class="cell-empty">Null</span>
              <span v-else class="cell-text">{{ formatGender(value) }}</span>
            </template>

            <template #cell-role="{ value }">
              <span v-if="isMissingField(value)" class="cell-empty">—</span>
              <span v-else class="admin-role-badge" :class="roleBadgeClass(value)">
                {{ formatRole(value) }}
              </span>
            </template>

            <template #cell-status="{ row, value }">
              <span v-if="isMissingField(value)" class="cell-empty">—</span>
              <span v-else class="admin-status" :class="statusClass(value)">
                <span class="admin-status-dot" aria-hidden="true"></span>
                <span>{{ formatStatus(row, value) }}</span>
              </span>
            </template>

            <template #cell-last_activity_at="{ row, value }">
              <span v-if="!value" class="cell-empty">Never</span>
              <span
                v-else
                class="cell-activity"
                :class="activityClass(row.last_activity_status)"
                :title="formatFullDate(value)"
              >
                <span class="cell-activity-dot" aria-hidden="true"></span>
                <span class="cell-activity-copy">
                  <strong>{{ formatActivityMethod(row.last_activity_method, row.last_activity_status) }}</strong>
                  <small>{{ formatActivityDate(value) }}</small>
                </span>
              </span>
            </template>

            <template #cell-created_at="{ value }">
              <span class="cell-date" :title="formatFullDate(value)">{{ formatDate(value) }}</span>
            </template>

            <template #cell-checked_at="{ value }">
              <span class="cell-date" :title="formatFullDate(value)">{{ formatDate(value) }}</span>
            </template>

            <template #cell-timestamp="{ value }">
              <span class="cell-date" :title="formatFullDate(value)">{{ formatDate(value) }}</span>
            </template>
        </BaseTable>

        <BasePagination
          :current-page="currentPage"
          :total-pages="effectiveTotalPages"
          :total-items="effectiveTotalItems"
          :page-size="pageSize"
          :item-label="currentModule.itemLabel || 'records'"
          :aria-label="`${currentModule.title} pagination`"
          :loading="loading"
          embedded
          @change="handlePageChange"
        />
      </div>
    </section>
  </DashboardLayout>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import DashboardLayout from '@/components/layout/DashboardLayout.vue'
import BaseTable from '@/components/common/BaseTable.vue'
import BaseStateCard from '@/components/common/BaseStateCard.vue'
import BasePagination from '@/components/common/BasePagination.vue'
import {
  IconActivity,
  IconFileText,
  IconRefresh,
  IconSearch,
  IconShieldCheck,
  IconUsers,
  IconX,
} from '@tabler/icons-vue'
import { api, ApiError } from '@/services/api'

const props = defineProps({
  module: { type: String, default: 'users' },
})

const AVATAR_TONES = [
  { bg: '#eef2ff', fg: '#4338ca' },
  { bg: '#ecfdf5', fg: '#047857' },
  { bg: '#eff6ff', fg: '#1d4ed8' },
  { bg: '#fdf2f8', fg: '#be185d' },
  { bg: '#fff7ed', fg: '#c2410c' },
  { bg: '#f1f5f9', fg: '#334155' },
]

const MODULES = {
  users: {
    title: 'Users',
    shortTitle: 'User management',
    description: 'Track daily user access, login activity, roles, and account status.',
    tableTitle: 'Workspace members',
    tableSubtitle: 'Registered accounts and recent access activity',
    itemLabel: 'users',
    searchPlaceholder: 'Search name, email, or role…',
    endpoint: '/admin/users',
    icon: IconUsers,
    emptyTitle: 'No user records available',
    columns: [
      { key: 'profile', label: 'Member' },
      { key: 'phone_number', label: 'Phone', aliases: ['phoneNumber'] },
      { key: 'gender', label: 'Gender' },
      { key: 'role', label: 'Role' },
      { key: 'status', label: 'Status', aliases: ['is_active', 'account_status'] },
      { key: 'last_activity_at', label: 'Recent activity' },
      { key: 'created_at', label: 'Joined' },
    ],
  },
  roles: {
    title: 'Roles & Permissions',
    shortTitle: 'Access control',
    description: 'Review role definitions and keep privileged workspace access explicit.',
    tableTitle: 'Configured roles',
    tableSubtitle: 'Role definitions and assignment counts',
    itemLabel: 'roles',
    searchPlaceholder: 'Search roles…',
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
    tableSubtitle: 'Chronological record of administrative activity',
    itemLabel: 'events',
    searchPlaceholder: 'Search action, actor, or resource…',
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
    tableSubtitle: 'Real-time status and response latency across services',
    itemLabel: 'checks',
    searchPlaceholder: 'Search services…',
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
const userSummary = ref({
  active: 0,
  verified: 0,
  incomplete: 0,
  loggedInToday: 0,
  loginsToday: 0,
  oauthLoginsToday: 0,
  emailLoginsToday: 0,
  newUsersToday: 0,
  failedLoginsToday: 0,
})
const searchQuery = ref('')
const statusFilter = ref('all')
const brokenAvatars = ref({})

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

const hasClientFilters = computed(() => (
  Boolean(searchQuery.value) || (moduleKey.value === 'users' && statusFilter.value !== 'all')
))

const isServerPaginated = computed(() => moduleKey.value === 'users')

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

const isRowActive = (row) => {
  const value = row?.status
  return value === true || value === 1 || value === '1' || String(value || '').trim().toLowerCase() === 'active'
}

const filteredTableRows = computed(() => {
  const query = searchQuery.value.toLowerCase()
  return tableRows.value.filter((row) => {
    if (moduleKey.value === 'users' && statusFilter.value !== 'all') {
      const active = isRowActive(row)
      if (statusFilter.value === 'active' && !active) return false
      if (statusFilter.value === 'inactive' && active) return false
    }

    if (!query) return true

    return Object.values(row).some((val) => {
      if (val === null || val === undefined) return false
      return String(val).toLowerCase().includes(query)
    })
  })
})

const effectiveTotalItems = computed(() => {
  if (isServerPaginated.value && !hasClientFilters.value) {
    return totalRecords.value
  }
  return filteredTableRows.value.length
})

const effectiveTotalPages = computed(() => {
  if (isServerPaginated.value && !hasClientFilters.value) {
    return totalPages.value
  }
  return Math.max(1, Math.ceil(filteredTableRows.value.length / pageSize.value))
})

const paginatedTableRows = computed(() => {
  if (isServerPaginated.value) {
    return filteredTableRows.value
  }
  const start = (currentPage.value - 1) * pageSize.value
  return filteredTableRows.value.slice(start, start + pageSize.value)
})

const handlePageChange = (page) => {
  if (isServerPaginated.value) {
    load(page)
    return
  }
  currentPage.value = page
}

const tableEmptyMessage = computed(() => {
  if (endpointAvailable.value === false) return `${currentModule.value.endpoint} is not available.`
  if (searchQuery.value || (moduleKey.value === 'users' && statusFilter.value !== 'all')) {
    return 'No matching records found on this page.'
  }
  return `No ${currentModule.value.shortTitle.toLowerCase()} records available.`
})

const userStats = computed(() => {
  const total = totalRecords.value
  const {
    loggedInToday,
    loginsToday,
    oauthLoginsToday,
    emailLoginsToday,
    newUsersToday,
    failedLoginsToday,
  } = userSummary.value
  const percentage = (value) => total ? `${Math.round((value / total) * 100)}% of total` : '0% of total'
  const loginBreakdown = oauthLoginsToday > 0
    ? `${oauthLoginsToday} OAuth`
    : `${emailLoginsToday} direct`

  return [
    {
      label: 'Unique users today',
      value: loggedInToday.toLocaleString(),
      change: percentage(loggedInToday),
      changeTone: loggedInToday > 0 ? 'positive' : 'neutral',
      subtitle: 'Distinct accounts with a login',
      description: 'Number of unique user accounts that signed in today.',
      icon: 'users',
      tone: 'purple',
    },
    {
      label: 'Successful logins today',
      value: loginsToday.toLocaleString(),
      change: loginsToday > 0 ? loginBreakdown : 'No successful sessions',
      changeTone: loginsToday > 0 ? 'positive' : 'neutral',
      subtitle: 'Completed sign-ins',
      description: 'Total successful login events recorded today.',
      icon: 'bolt',
      tone: 'blue',
    },
    {
      label: 'New signups today',
      value: newUsersToday.toLocaleString(),
      change: newUsersToday > 0 ? `+${newUsersToday} joined` : '0 joined',
      changeTone: newUsersToday > 0 ? 'positive' : 'neutral',
      subtitle: 'Created today',
      description: 'New user accounts created today.',
      icon: 'check',
      tone: 'green',
    },
    {
      label: 'Failed login attempts today',
      value: failedLoginsToday.toLocaleString(),
      change: failedLoginsToday > 0 ? `${failedLoginsToday} blocked` : 'None detected',
      changeTone: failedLoginsToday > 0 ? 'negative' : 'positive',
      subtitle: 'Rejected sign-in attempts today',
      description: 'Invalid or rejected login attempts recorded today.',
      icon: 'alert',
      tone: 'red',
    },
  ]
})

const isMissingField = (value) => {
  if (value === undefined || value === null) return true
  const normalized = String(value).trim().toLowerCase()
  return normalized === '' || normalized === 'null' || normalized === 'undefined'
}

const rowIdentityKey = (row) => String(row?.id ?? row?.email ?? row?.full_name ?? 'user')

const markAvatarBroken = (row) => {
  brokenAvatars.value = {
    ...brokenAvatars.value,
    [rowIdentityKey(row)]: true,
  }
}

const getInitials = (row) => {
  const name = String(row?.full_name || '').trim()
  if (name) {
    const parts = name.split(/\s+/).filter(Boolean)
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    }
    return name.slice(0, 2).toUpperCase()
  }
  const email = String(row?.email || '').trim()
  return email ? email.slice(0, 2).toUpperCase() : 'U'
}

const getAvatarStyle = (row) => {
  const seed = rowIdentityKey(row)
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) {
    hash = ((hash << 5) - hash) + seed.charCodeAt(i)
    hash |= 0
  }
  const tone = AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length]
  return {
    backgroundColor: tone.bg,
    color: tone.fg,
  }
}

const formatGender = (value) => {
  const clean = String(value).trim().toLowerCase()
  if (clean === 'm' || clean === 'male') return 'Male'
  if (clean === 'f' || clean === 'female') return 'Female'
  if (clean === 'other' || clean === 'non-binary' || clean === 'nonbinary') return 'Other'
  return clean.replace(/\b\w/g, (char) => char.toUpperCase())
}

const formatRole = (value) => {
  const clean = String(value).trim().toLowerCase()
  return clean.replace(/[_-]+/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase())
}

const roleBadgeClass = (value) => {
  const clean = String(value || '').trim().toLowerCase()
  if (clean.includes('admin') || clean.includes('super')) return 'admin-role-admin'
  if (clean.includes('operator')) return 'admin-role-operator'
  return 'admin-role-default'
}

const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

const isToday = (value) => {
  if (!value) return false
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return false
  const now = new Date()
  return date.getFullYear() === now.getFullYear()
    && date.getMonth() === now.getMonth()
    && date.getDate() === now.getDate()
}

const formatTimeOnly = (value) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

const formatActivityDate = (value) => {
  if (isToday(value)) return `Today, ${formatTimeOnly(value)}`
  return formatDate(value)
}

const formatActivityMethod = (method, status) => {
  const labels = {
    PASSWORD: 'Password sign-in',
    EMAIL_OTP: 'Email OTP sign-in',
    EMAIL_LINK: 'Email link sign-in',
    GOOGLE: 'Google sign-in',
    GITHUB: 'GitHub sign-in',
  }
  const label = labels[String(method || '').toUpperCase()] || 'Account activity'
  return String(status || '').toUpperCase() === 'FAILED' ? `${label} failed` : label
}

const activityClass = (status) => (
  String(status || '').toUpperCase() === 'FAILED' ? 'cell-activity-failed' : 'cell-activity-success'
)

const formatFullDate = (value) => {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString()
}

const formatStatus = (row, value) => {
  if (value === undefined || value === null || value === '') return '—'
  if (value === true || value === 1 || value === '1') return 'Active'
  if (value === false || value === 0 || value === '0') return 'Inactive'
  return String(value).replace(/\b\w/g, (char) => char.toUpperCase())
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
        loggedInToday: Number(meta.stats?.loggedInToday) || 0,
        loginsToday: Number(meta.stats?.loginsToday) || 0,
        oauthLoginsToday: Number(meta.stats?.oauthLoginsToday) || 0,
        emailLoginsToday: Number(meta.stats?.emailLoginsToday) || 0,
        newUsersToday: Number(meta.stats?.newUsersToday) || 0,
        failedLoginsToday: Number(meta.stats?.failedLoginsToday) || 0,
      }
    } else {
      totalRecords.value = rows.value.length
      totalPages.value = 1
    }
    endpointAvailable.value = true
  } catch (error) {
    rows.value = []
    if (moduleKey.value === 'users') {
      totalRecords.value = 0
      totalPages.value = 1
      userSummary.value = {
        active: 0,
        verified: 0,
        incomplete: 0,
        loggedInToday: 0,
        loginsToday: 0,
        oauthLoginsToday: 0,
        emailLoginsToday: 0,
        newUsersToday: 0,
        failedLoginsToday: 0,
      }
    }
    endpointAvailable.value = error?.status === 404 ? false : null
    if (error?.status !== 404) {
      errorMessage.value = error instanceof ApiError ? error.message : 'Unable to load Admin data.'
    }
  } finally {
    loading.value = false
  }
}

watch(searchQuery, () => {
  if (!isServerPaginated.value) {
    currentPage.value = 1
  }
})

watch(moduleKey, () => {
  currentPage.value = 1
  searchQuery.value = ''
  statusFilter.value = 'all'
  load(1)
})
onMounted(() => load(1))
</script>

<style scoped>
.admin-module-page {
  max-width: 1180px;
}

.admin-module-page .section-head {
  min-width: 0;
  flex-wrap: wrap;
}

.admin-module-page .section-head > div {
  min-width: 0;
}

.admin-refresh-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 36px;
  padding: 0 14px;
  border-radius: 9px;
  font-size: 13px;
  font-weight: 600;
  flex: 0 0 auto;
}

.admin-module-stats {
  margin-top: 22px;
}

.admin-table-card {
  margin-top: 24px;
  padding: 0;
  overflow: hidden;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  background: #ffffff;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
}

.admin-table-card :deep(.table-wrapper) {
  border: 0;
  border-radius: 0;
}

.admin-table-card :deep(.base-table th) {
  color: #101827;
}

.admin-table-card :deep(.base-table th:first-child),
.admin-table-card :deep(.base-table td:first-child) {
  padding-left: 20px;
}

.admin-table-card :deep(.base-table th:last-child),
.admin-table-card :deep(.base-table td:last-child) {
  padding-right: 20px;
}

.table-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 20px;
  border-bottom: 1px solid #e5e7eb;
  background: #ffffff;
  flex-wrap: wrap;
}

.table-toolbar-heading {
  display: grid;
  gap: 3px;
}

.table-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.table-title-row h2 {
  margin: 0;
  color: #111827;
  font-size: 15.5px;
  font-weight: 700;
  letter-spacing: -0.015em;
}

.table-count-pill {
  display: inline-flex;
  align-items: center;
  height: 20px;
  padding: 0 7px;
  border-radius: 999px;
  background: #f3f4f6;
  color: #4b5563;
  font-size: 11.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.table-subtitle {
  margin: 0;
  color: #6b7280;
  font-size: 12.5px;
}

.table-toolbar-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.table-search {
  position: relative;
  display: flex;
  align-items: center;
  width: 240px;
}

.table-search-icon {
  position: absolute;
  left: 11px;
  color: #9ca3af;
  pointer-events: none;
}

.table-search input {
  width: 100%;
  height: 34px;
  padding: 0 28px 0 32px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  background: #f9fafb;
  color: #111827;
  font-size: 13px;
  transition: border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;
}

.table-search input::placeholder {
  color: #9ca3af;
}

.table-search input:focus {
  outline: none;
  border-color: #6366f1;
  background: #ffffff;
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.12);
}

.table-search-clear {
  position: absolute;
  right: 8px;
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: #e5e7eb;
  color: #4b5563;
  cursor: pointer;
}

.table-search-clear:hover {
  background: #d1d5db;
  color: #111827;
}

.table-filter-select {
  height: 34px;
  padding: 0 28px 0 11px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  background: #ffffff;
  color: #374151;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}

.table-filter-select:focus {
  outline: none;
  border-color: #6366f1;
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.12);
}

.admin-profile-cell {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 210px;
}

.admin-profile-avatar,
.admin-avatar-fallback {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  flex-shrink: 0;
}

.admin-profile-avatar {
  border: 1px solid #e5e7eb;
  object-fit: cover;
}

.admin-avatar-fallback {
  display: grid;
  place-items: center;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.02em;
  border: 1px solid rgba(15, 23, 42, 0.06);
}

.admin-profile-copy {
  display: grid;
  gap: 1px;
  min-width: 0;
}

.admin-name-cell {
  color: #111827;
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.3;
}

.admin-profile-email {
  color: #6b7280;
  font-size: 12px;
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cell-empty {
  color: #9ca3af;
  font-weight: 500;
}

.cell-tabular {
  color: #374151;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.cell-text {
  color: #374151;
}

.cell-date {
  color: #4b5563;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.cell-activity {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 165px;
}

.cell-activity-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
  background: currentColor;
}

.cell-activity-copy {
  display: grid;
  gap: 2px;
  line-height: 1.2;
}

.cell-activity-copy strong {
  font-size: 12.5px;
  font-weight: 650;
  white-space: nowrap;
}

.cell-activity-copy small {
  color: #64748b;
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.cell-activity-success {
  color: #047857;
}

.cell-activity-failed {
  color: #b91c1c;
}

.cell-login-today {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #047857;
  font-size: 13px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.cell-login-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #10b981;
  flex-shrink: 0;
}

.admin-role-badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 9px;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  background: #f8fafc;
  color: #334155;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.3;
  white-space: nowrap;
}

.admin-role-admin {
  border-color: #c7d2fe;
  background: #eef2ff;
  color: #4338ca;
}

.admin-role-operator {
  border-color: #bae6fd;
  background: #f0f9ff;
  color: #0369a1;
}

.admin-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 400;
  line-height: 1.3;
  white-space: nowrap;
}

.admin-status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.admin-status-active {
  color: #047857;
  background: #ecfdf5;
}

.admin-status-inactive {
  color: #b91c1c;
  background: #fef2f2;
}

.admin-status-default {
  color: #4338ca;
  background: #eef2ff;
}

@media (max-width: 720px) {
  .table-toolbar {
    align-items: stretch;
  }

  .table-toolbar-actions {
    width: 100%;
  }

  .table-search {
    flex: 1;
    min-width: 0;
  }
}
</style>

<template>
  <DashboardLayout :recent-items="approvals">
    <section class="section-page">
      <div class="section-head">
        <div>
          <div class="eyebrow">Human in the loop</div>
          <h1>Approval queue</h1>
          <p>Review risky actions before they continue through a workflow.</p>
        </div>
        <button class="secondary-btn" type="button" :disabled="loading" :aria-busy="loading ? 'true' : undefined" @click="load">
          <span v-if="loading" class="btn-loading-spinner" aria-hidden="true"></span>
          <IconRefresh v-else :size="15" />
          <span>{{ loading ? 'Refreshing…' : 'Refresh' }}</span>
        </button>
      </div>

      <div v-if="errorMessage" class="inline-error">{{ errorMessage }}</div>
      <div v-if="loading" class="empty-state">Loading approval requests…</div>
      <div v-else-if="!approvals.length" class="empty-state">
        <strong>All clear.</strong> There are no pending approval requests.
      </div>
      <div v-else class="data-list">
        <article v-for="approval in paginatedApprovals" :key="approval.id" class="data-row">
          <div class="row-main">
            <div class="row-title">{{ approval.action_summary }}</div>
            <div class="row-meta">
              {{ approval.task_title }} · {{ approval.assigned_tool }} · {{ formatDate(approval.created_at) }}
            </div>
          </div>
          <div class="row-actions">
            <StatusPill status="AWAITING_APPROVAL" />
            <button class="secondary-btn" type="button" @click="openApproval(approval)">
              Review <IconArrowRight :size="13" />
            </button>
          </div>
        </article>
      </div>

      <BasePagination
        v-if="!loading && approvals.length"
        v-model:current-page="currentPage"
        :total-pages="totalPages"
        :total-items="approvals.length"
        :page-size="pageSize"
        item-label="approvals"
        aria-label="Approvals pagination"
      />

      <div v-if="selected" class="soft-card approval-detail">
        <button class="close-detail" type="button" @click="selected = null" aria-label="Close detail">
          <IconX :size="16" />
        </button>
        <div class="eyebrow">Approval request</div>
        <h2>{{ selected.action_summary }}</h2>
        <p>{{ selected.task_title }} · {{ selected.assigned_tool }}</p>
        <div class="approval-code">
          <strong>Tool input</strong>
          <code>{{ typeof selected.tool_input === 'string' ? selected.tool_input : JSON.stringify(selected.tool_input || {}, null, 2) }}</code>
        </div>
        <div class="field">
          <label for="rejection">
            Rejection reason <span>(required only when rejecting)</span>
          </label>
          <textarea
            id="rejection"
            v-model="rejectionReason"
            placeholder="Explain why this action should not continue…"
          ></textarea>
        </div>
        <div class="form-actions">
          <button class="danger-btn" type="button" :disabled="deciding" :aria-busy="deciding && decisionStatus === 'REJECTED' ? 'true' : undefined" @click="decide('REJECTED')">
            <span v-if="deciding && decisionStatus === 'REJECTED'" class="btn-loading-spinner" aria-hidden="true"></span>
            <span>{{ deciding && decisionStatus === 'REJECTED' ? 'Saving…' : 'Reject' }}</span>
          </button>
          <button class="primary-btn" type="button" :disabled="deciding" :aria-busy="deciding && decisionStatus === 'APPROVED' ? 'true' : undefined" @click="decide('APPROVED')">
            <span v-if="deciding && decisionStatus === 'APPROVED'" class="btn-loading-spinner" aria-hidden="true"></span>
            <IconCheck v-else :size="14" />
            <span>{{ deciding && decisionStatus === 'APPROVED' ? 'Saving…' : 'Approve' }}</span>
          </button>
        </div>
      </div>
    </section>
  </DashboardLayout>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import DashboardLayout from '@/components/layout/DashboardLayout.vue'
import { IconArrowRight, IconCheck, IconRefresh, IconX } from '@tabler/icons-vue'
import StatusPill from '@/components/common/StatusPill.vue'
import BasePagination from '@/components/common/BasePagination.vue'
import { api, ApiError } from '@/services/api'
import { formatDate } from '@/utils/formatters'
import { WORKFLOW_APPROVAL_SETTLE_DELAY_MS } from '@/utils/workflow'

const approvals = ref([])
const router = useRouter()
const selected = ref(null)
const loading = ref(true)
const deciding = ref(false)
const decisionStatus = ref('')
const rejectionReason = ref('')
const errorMessage = ref('')
const currentPage = ref(1)
const pageSize = 10

const totalPages = computed(() => Math.max(1, Math.ceil(approvals.value.length / pageSize)))
const paginatedApprovals = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return approvals.value.slice(start, start + pageSize)
})

const load = async () => {
  loading.value = true
  try {
    const response = await api.listApprovals()
    approvals.value = response?.data || []
    if (currentPage.value > totalPages.value) {
      currentPage.value = totalPages.value
    }
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : 'Unable to load approvals.'
  } finally {
    loading.value = false
  }
}

const openApproval = async (approval) => {
  const runId = approval?.run_id || approval?.runId
  if (runId) {
    const taskId = approval?.task_id || approval?.taskId
    const approvalId = approval?.id
    await router.push({
      name: 'run-detail',
      params: { runId: String(runId) },
      query: {
        review: '1',
        ...(approvalId ? { approvalId: String(approvalId) } : {}),
        ...(taskId ? { taskId: String(taskId) } : {}),
      },
    })
    return
  }

  try {
    const response = await api.getApproval(approval.id)
    selected.value = response?.data || approval
  } catch {
    selected.value = approval
  }
}

const decide = async (status) => {
  if (!selected.value || deciding.value) return
  if (status === 'REJECTED' && !rejectionReason.value.trim()) {
    errorMessage.value = 'A rejection reason is required.'
    return
  }

  deciding.value = true
  decisionStatus.value = status
  errorMessage.value = ''
  const startTime = Date.now()
  try {
    await api.decideApproval(selected.value.id, {
      status,
      ...(status === 'REJECTED' ? { rejectionReason: rejectionReason.value.trim() } : {}),
    })

    // A decision can be recorded without resuming the paused workflow on
    // some backend deployments, so explicitly resume approved runs too.
    const runId = selected.value.run_id || selected.value.runId
    if (status === 'APPROVED' && runId) {
      try {
        await api.resumeWorkflow(String(runId))
      } catch (resumeError) {
        if (resumeError?.status !== 409) throw resumeError
      }
    }

    // Keep a brief visual confirmation before closing the approval panel
    const elapsed = Date.now() - startTime
    if (elapsed < WORKFLOW_APPROVAL_SETTLE_DELAY_MS) {
      await new Promise((resolve) => window.setTimeout(resolve, WORKFLOW_APPROVAL_SETTLE_DELAY_MS - elapsed))
    }

    selected.value = null
    rejectionReason.value = ''
    await load()
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : 'Unable to update approval.'
  } finally {
    deciding.value = false
    decisionStatus.value = ''
  }
}

onMounted(load)
</script>

<style scoped>
.approval-detail {
  position: relative;
  width: min(650px, 100%);
  margin-top: 18px;
}

.approval-detail h2 {
  margin: 3px 0 6px;
  font-size: 19px;
  letter-spacing: -0.035em;
}

.approval-detail > p {
  margin: 0 0 17px;
  color: #9296a0;
  font-size: 12px;
}

.close-detail {
  position: absolute;
  top: 17px;
  right: 17px;
  padding: 5px;
  border-radius: 7px;
  color: #8d909b;
  background: #f5f6f8;
}

.approval-code {
  display: grid;
  gap: 8px;
  margin-bottom: 17px;
  padding: 12px;
  border-radius: 10px;
  background: #f7f8fa;
}

.approval-code strong {
  color: #696c77;
  font-size: 11px;
}

.approval-code code {
  max-height: 130px;
  overflow: auto;
  color: #696c77;
  font-size: 10px;
  white-space: pre-wrap;
}

.field label span {
  color: #aaaeb8;
  font-weight: 400;
}

.form-actions button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 94px;
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.form-actions button:disabled {
  cursor: wait;
  opacity: 0.65;
  pointer-events: none;
}
</style>

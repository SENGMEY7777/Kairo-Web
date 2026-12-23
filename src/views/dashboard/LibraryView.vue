<template>
  <DashboardLayout>
    <section class="section-page">
      <div class="section-head">
        <div>
          <div class="eyebrow">Library</div>
          <h1>Your workflows</h1>
          <p>Reusable instructions for the jobs you run more than once.</p>
        </div>
        <button class="primary-btn" type="button" @click="showCreate = !showCreate">
          <component :is="showCreate ? IconX : IconPlus" :size="15" />
          {{ showCreate ? 'Close' : 'New workflow' }}
        </button>
      </div>

      <div v-if="errorMessage" class="inline-error">{{ errorMessage }}</div>

      <form v-if="showCreate" class="form-card create-form" @submit.prevent="createWorkflow">
        <div class="field-grid">
          <div class="field">
            <label for="workflow-title">Title</label>
            <input id="workflow-title" v-model="form.title" required minlength="3" placeholder="Workspace audit" />
          </div>
          <div class="field">
            <label for="workflow-description">Description</label>
            <input id="workflow-description" v-model="form.description" placeholder="What this workflow is for" />
          </div>
          <div class="field full">
            <label for="workflow-prompt">System prompt</label>
            <textarea
              id="workflow-prompt"
              v-model="form.systemPrompt"
              required
              placeholder="Describe how SMAgen should approach this workflow…"
            ></textarea>
          </div>
        </div>
        <div class="form-actions">
          <button class="secondary-btn" type="button" @click="showCreate = false">Cancel</button>
          <button class="primary-btn" type="submit" :disabled="loading" :aria-busy="saving ? 'true' : undefined">
            <span v-if="saving" class="btn-loading-spinner" aria-hidden="true"></span>
            <span>{{ saving ? 'Saving…' : 'Save workflow' }}</span>
          </button>
        </div>
      </form>

      <div v-if="!workflows.length && !showCreate" class="empty-state">
        <strong>Your library is quiet.</strong>
        Create a workflow to turn a repeated task into a one-click run.
      </div>
      <div v-else class="data-list">
        <article v-for="workflow in paginatedWorkflows" :key="workflow.id" class="data-row">
          <div class="row-main">
            <div class="row-title">{{ workflow.title }}</div>
            <div class="row-meta">
              {{ workflow.description || 'No description' }} · {{ formatDateShort(workflow.created_at) }}
            </div>
          </div>
          <div class="row-actions">
            <button class="secondary-btn" type="button" @click="runTarget = workflow; runGoal = ''">Run</button>
          </div>
        </article>
      </div>

      <BasePagination
        v-if="workflows.length > 0"
        v-model:current-page="currentPage"
        :total-pages="totalPages"
        :total-items="workflows.length"
        :page-size="pageSize"
        item-label="workflow templates"
        aria-label="Workflow library pagination"
        :show-single-page="false"
      />

      <div v-if="runTarget" class="soft-card run-launcher">
        <div class="eyebrow">Run workflow</div>
        <h2>{{ runTarget.title }}</h2>
        <p>{{ runTarget.description || 'Give this workflow a goal and SMAgen will plan the task graph.' }}</p>
        <div class="field">
          <label for="run-goal">Goal prompt</label>
          <textarea
            id="run-goal"
            v-model="runGoal"
            maxlength="20000"
            placeholder="What should this run accomplish?"
            @keydown.enter.exact.prevent="runWorkflow"
          ></textarea>
        </div>
        <div class="form-actions">
          <button class="secondary-btn" type="button" @click="runTarget = null">Cancel</button>
          <button class="primary-btn" type="button" :disabled="loading || !runGoal.trim()" :aria-busy="startingRun ? 'true' : undefined" @click="runWorkflow">
            <span v-if="startingRun" class="btn-loading-spinner" aria-hidden="true"></span>
            <IconPlayerPlay v-else :size="14" />
            <span>{{ startingRun ? 'Starting…' : 'Start run' }}</span>
          </button>
        </div>
      </div>
    </section>
  </DashboardLayout>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import DashboardLayout from '@/components/layout/DashboardLayout.vue'
import BasePagination from '@/components/common/BasePagination.vue'
import { IconPlus, IconX, IconPlayerPlay } from '@tabler/icons-vue'
import { api, ApiError } from '@/services/api'
import { formatDateShort } from '@/utils/formatters'
import { formatWorkflowError, getWorkflowRunId } from '@/utils/workflow'
import { useChatStore } from '@/stores/chat'

const router = useRouter()
const chatStore = useChatStore()
const workflows = ref([])
const showCreate = ref(false)
const saving = ref(false)
const startingRun = ref(false)
const loading = computed(() => saving.value || startingRun.value)
const errorMessage = ref('')
const form = ref({ title: '', description: '', systemPrompt: '' })
const runTarget = ref(null)
const runGoal = ref('')
const currentPage = ref(1)
const pageSize = 10

const totalPages = computed(() => Math.max(1, Math.ceil(workflows.value.length / pageSize)))
const paginatedWorkflows = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return workflows.value.slice(start, start + pageSize)
})

watch(totalPages, (pageCount) => {
  if (currentPage.value > pageCount) currentPage.value = pageCount
})

const load = async () => {
  try {
    const response = await api.listWorkflows()
    workflows.value = response?.data || []
    currentPage.value = 1
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : 'Unable to load workflows.'
  }
}

const createWorkflow = async () => {
  errorMessage.value = ''
  saving.value = true
  try {
    await api.createWorkflow({ ...form.value, isPublic: false })
    form.value = { title: '', description: '', systemPrompt: '' }
    showCreate.value = false
    await load()
  } catch (error) {
    errorMessage.value = error instanceof ApiError ? error.message : 'Unable to create workflow.'
  } finally {
    saving.value = false
  }
}

const runWorkflow = async () => {
  if (!runGoal.value.trim() || !runTarget.value) return
  errorMessage.value = ''
  startingRun.value = true
  try {
    const goal = runGoal.value.trim()
    const response = await api.runWorkflow({
      workflowId: runTarget.value.id,
      goalPrompt: goal,
    })
    const runId = getWorkflowRunId(response)

    if (!runId) {
      throw new ApiError('The workflow started but no run ID was returned. Please try again.')
    }

    const newSession = {
      id: `chat_wf_${runId}`,
      title: goal || runTarget.value?.title || 'Workflow Run',
      type: 'chat',
      projectId: null,
      messages: [
        {
          id: `msg_user_${runId}`,
          role: 'user',
          content: goal,
          createdAt: new Date().toISOString(),
          requestMode: 'workflow',
        },
        {
          id: `msg_wf_${runId}`,
          role: 'assistant',
          content: '',
          createdAt: new Date().toISOString(),
          workflow: {
            runId: String(runId),
            goalPrompt: goal,
            status: 'RUNNING',
            startedAt: Date.now(),
            elapsedSeconds: 0,
            isStreamOpen: true,
          },
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    chatStore.sessions.unshift(newSession)
    chatStore.selectSession(newSession.id)
    await router.push({ name: 'chat' })
  } catch (error) {
    errorMessage.value = formatWorkflowError(error)
  } finally {
    startingRun.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.create-form { margin-bottom: 18px; }
.run-launcher { width: min(700px, 100%); margin-top: 18px; }
.run-launcher h2 { margin: 3px 0 5px; font-size: 20px; letter-spacing: -0.035em; }
.run-launcher p { margin: 0 0 18px; color: #9296a0; font-size: 13px; }
</style>

<template>
  <main v-if="!auth.isAuthenticated" class="guest-chat-page">
    <aside class="guest-chat-sidebar" aria-label="Guest navigation">
      <div class="guest-sidebar-header">
        <div class="guest-brand">
          <BrandMark />
          <span>KAIRO</span>
        </div>

        <label class="guest-search-box">
          <IconSearch :size="15" />
          <input
            ref="guestSearchInputRef"
            v-model="guestSearchQuery"
            type="text"
            placeholder="Search"
            aria-label="Search"
            @keydown.enter.prevent="openLoginModal"
          />
          <button
            v-if="guestSearchQuery"
            type="button"
            class="guest-search-clear"
            aria-label="Clear search"
            @click.stop="guestSearchQuery = ''"
          >
            <IconX :size="13" />
          </button>
          <span v-else class="guest-search-shortcut">⌘K</span>
        </label>
      </div>

      <nav class="guest-menu" aria-label="Guest menu">
        <button
          v-for="item in filteredGuestMenuItems"
          :key="item.label"
          class="guest-menu-item"
          type="button"
          @click="openLoginModal"
        >
          <component :is="item.icon" :size="20" stroke-width="1.8" />
          <span>{{ item.label }}</span>
        </button>
        <p v-if="!filteredGuestMenuItems.length" class="guest-menu-empty">No matching sections</p>
      </nav>

      <section class="guest-chat-prompt" aria-labelledby="guest-chat-title">
        <div class="guest-chat-copy">
          <h1 id="guest-chat-title">Get responses<br />tailored to you</h1>
          <p>Log in to get answers based on saved chats, plus create images and upload files.</p>
          <button type="button" class="guest-chat-login" @click="openLoginModal">Log in</button>
        </div>
      </section>
    </aside>

    <section class="guest-chat-main" aria-label="KAIRO Chatbot workspace">
      <header class="guest-main-header">
        <div class="guest-main-header-left">
          <div class="guest-mobile-brand">
            <BrandMark />
            <span>KAIRO</span>
          </div>
          <span class="guest-main-badge">KAIRO Chatbot</span>
        </div>

        <div class="guest-main-actions">
          <button type="button" class="guest-header-login" @click="openLoginModal">Log in</button>
        </div>
      </header>

      <div class="dashboard-page guest-dashboard-page">
        <div class="hero guest-hero">
          <div class="kairo-hero-logo" aria-hidden="true">
            <img :src="logoKairoUrl" alt="KAIRO Logo" class="kairo-hero-logo-img" />
          </div>
          <h1>{{ timeGreeting }}, <strong>there</strong><br />How Can I <span>Assist You Today?</span></h1>
          <p class="hero-subtitle">Ask anything, upload an image or code file, plan a workflow, or let KAIRO help you move faster.</p>

          <div class="guest-capabilities" aria-label="Chatbot capabilities">
            <button
              v-for="capability in guestCapabilities"
              :key="capability.title"
              type="button"
              class="guest-capability-card"
              @click="startGuestPrompt(capability.prompt)"
            >
              <span class="guest-capability-icon" aria-hidden="true">
                <component :is="capability.icon" :size="18" stroke-width="1.8" />
              </span>
              <span class="guest-capability-body">
                <strong>{{ capability.title }}</strong>
                <span>{{ capability.description }}</span>
              </span>
            </button>
          </div>

          <div class="prompt-suggestions">
            <button
              v-for="suggestion in chatPromptSuggestions"
              :key="suggestion.label"
              type="button"
              @click="startGuestPrompt(suggestion.prompt)"
            >
              {{ suggestion.label }}
            </button>
          </div>
        </div>

        <div class="composer-container guest-composer-container">
          <div class="composer" :class="{ 'workflow-composer': guestActiveMode === 'workflow' }">
            <div class="composer-input-wrapper">
              <textarea
                ref="guestTextareaRef"
                v-model="guestChatInput"
                class="composer-input"
                :class="{ 'workflow-goal-input': guestActiveMode === 'workflow' }"
                :aria-label="guestActiveMode === 'workflow' ? 'Workflow goal' : 'Message KAIRO Chatbot'"
                :maxlength="100000"
                :placeholder="guestActiveMode === 'workflow' ? 'Describe the workflow you want KAIRO to run...' : 'Ask KAIRO anything, or try a prompt above...'"
                rows="1"
                @keydown.enter.exact.prevent="submitGuestChat"
              ></textarea>
            </div>

            <div class="composer-actions-bar">
              <div class="composer-actions-left">
                <button
                  class="tool-circle-btn"
                  type="button"
                  title="Log in to attach files or images"
                  aria-label="Log in to attach files or images"
                  @click="openLoginModal"
                >
                  <IconPlus :size="18" stroke-width="2.2" />
                </button>
              </div>

              <div class="composer-actions-right">
                <button
                  class="tool-btn-pill"
                  type="button"
                  :class="{ active: guestActiveMode === 'workflow' }"
                  :aria-pressed="guestActiveMode === 'workflow'"
                  @click="guestActiveMode = guestActiveMode === 'workflow' ? 'chat' : 'workflow'"
                >
                  <IconBulb :size="13" />
                  <span>Workflow</span>
                </button>
                <button
                  class="send-button"
                  type="button"
                  :disabled="!guestChatInput.trim()"
                  title="Log in to send message"
                  aria-label="Send message"
                  @click="submitGuestChat"
                >
                  <IconArrowUp :size="16" stroke-width="2.5" />
                </button>
              </div>
            </div>
          </div>

          <p class="guest-composer-note">
            <button type="button" class="guest-note-login-link" @click="openLoginModal">Log in</button>
            to send messages, upload files, and save your chat history.
          </p>
        </div>
      </div>
    </section>

    <dialog
      ref="loginDialogRef"
      class="guest-login-modal"
      closedby="any"
      aria-labelledby="guest-login-title"
      @close="handleLoginDialogClose"
      @cancel="handleLoginDialogCancel"
      @pointerdown="handleLoginDialogPointerDown"
      @pointerup="handleLoginDialogPointerUp"
    >
      <div class="guest-login-card">
        <button
          type="button"
          class="guest-login-close"
          aria-label="Close login dialog"
          @click="closeLoginModal"
        >
          <IconX :size="18" stroke-width="2" />
        </button>

        <h1 id="guest-login-title" class="guest-login-title">Log in or sign up</h1>
        <p class="guest-login-description">You’ll get smarter responses and can upload files, images, and more.</p>

        <div class="guest-login-providers">
          <a
            class="guest-login-provider"
            :class="{ 'is-loading': pendingGuestOAuth === 'google' }"
            :href="`${oauthBaseUrl}/developer/auth/google`"
            :aria-busy="pendingGuestOAuth === 'google' ? 'true' : undefined"
            @click="handleGuestOAuthClick($event, 'google')"
          >
            <span v-if="pendingGuestOAuth === 'google'" class="btn-loading-spinner" aria-hidden="true"></span>
            <OAuthProviderIcon v-else provider="google" :size="20" />
            <span>{{ pendingGuestOAuth === 'google' ? 'Connecting to Google…' : 'Continue with Google' }}</span>
          </a>
          <a
            class="guest-login-provider"
            :class="{ 'is-loading': pendingGuestOAuth === 'github' }"
            :href="`${oauthBaseUrl}/developer/auth/github`"
            :aria-busy="pendingGuestOAuth === 'github' ? 'true' : undefined"
            @click="handleGuestOAuthClick($event, 'github')"
          >
            <span v-if="pendingGuestOAuth === 'github'" class="btn-loading-spinner" aria-hidden="true"></span>
            <OAuthProviderIcon v-else provider="github" :size="20" />
            <span>{{ pendingGuestOAuth === 'github' ? 'Connecting to GitHub…' : 'Continue with GitHub' }}</span>
          </a>
        </div>

        <div class="guest-login-divider" aria-hidden="true">
          <span></span>
          <strong>OR</strong>
          <span></span>
        </div>

        <form class="guest-email-login" @submit.prevent="continueWithEmail">
          <input
            v-model="emailLoginValue"
            type="email"
            autocomplete="email"
            required
            autofocus
            placeholder="Email address"
            aria-label="Email address"
          />
          <button type="submit" :disabled="emailLoginPending" :aria-busy="emailLoginPending ? 'true' : undefined">
            <span v-if="emailLoginPending" class="btn-loading-spinner" aria-hidden="true"></span>
            <span>{{ emailLoginPending ? 'Continuing…' : 'Continue' }}</span>
          </button>
        </form>
      </div>
    </dialog>
  </main>

  <DashboardLayout v-else :recent-items="runs">
    <div class="dashboard-page">
      <!-- Hidden File Picker (accepts code, docs, images, any files) -->
      <input
        ref="fileInputRef"
        type="file"
        multiple
        class="visually-hidden"
        @change="handleFileSelect"
      />

      <div v-if="!currentMessages.length" class="hero">
        <div class="kairo-hero-logo" aria-hidden="true">
          <img :src="logoKairoUrl" alt="KAIRO Logo" class="kairo-hero-logo-img" />
        </div>
        <h1>{{ timeGreeting }}, <strong>{{ auth.displayName }}</strong><br />How Can I <span>Assist You Today?</span></h1>
        <p class="hero-subtitle">Ask anything, upload an image or code file, plan a workflow, or let KAIRO help you move faster.</p>
        <div class="prompt-suggestions">
          <button
            v-for="suggestion in chatPromptSuggestions"
            :key="suggestion.label"
            type="button"
            @click="startPrompt(suggestion.prompt)"
          >
            {{ suggestion.label }}
          </button>
        </div>
      </div>

      <div v-else ref="chatThreadRef" class="chat-thread" aria-live="polite">
        <div class="chat-thread-inner">
          <div
            v-for="(message, index) in currentMessages"
            :key="`${chatStore.activeSessionId || 'draft'}-${message.id || `${message.role}-${index}`}`"
            class="message-row"
            :class="message.role"
          >
            <div class="message-content-box">
              <div v-if="message.role === 'assistant'" class="assistant-response-wrap">
                <WorkflowStream
                  v-if="message.workflow"
                  :workflow="message.workflow"
                  :message-index="index"
                  :timer-tick="timerTick"
                  :approval-options="workflowApprovalOptions"
                  :get-elapsed-text="getWorkflowElapsedText"
                  :get-plan-text="getWorkflowPlanText"
                  :get-current-working-text="getCurrentWorkingText"
                  :get-workflow-steps="getWorkflowSteps"
                  :is-step-expanded="isStepExpanded"
                  :render-markdown="renderMarkdown"
                  :stringify-value="stringifyWorkflowValue"
                  @toggle-stream="toggleStreamOpen(message.workflow)"
                  @toggle-step="toggleStepExpanded(message.workflow, $event)"
                  @skip-approval="skipWorkflowApproval(message)"
                  @submit-approval="submitWorkflowApproval(message)"
                  @update-approval-choice="updateWorkflowApproval(message, 'choice', $event)"
                  @update-approval-rejection="updateWorkflowApproval(message, 'rejectionReason', $event)"
                  @open-run="openWorkflowDestination($event || getWorkflowRunId(message.workflow))"
                  @open-workflow="openWorkflowDestination($event || getWorkflowRunId(message.workflow))"
                  @cancel-workflow="cancelWorkflowRun($event)"
                />

                <template v-else>
                  <div class="assistant-markdown" v-html="renderMarkdown(message.content)"></div>
                  <div class="message-actions" aria-label="Assistant response actions">
                    <button class="action-btn" type="button" @click="copyMessage(message.content, index)">
                      <component :is="copiedIndex === index ? IconCheck : IconCopy" :size="13" />
                      <span>{{ copiedIndex === index ? 'Copied' : 'Copy' }}</span>
                    </button>
                    <button
                      class="action-btn"
                      :class="{ active: message.reaction === 'like' }"
                      type="button"
                      :aria-pressed="message.reaction === 'like'"
                      title="Like response"
                      @click="setMessageReaction(index, 'like')"
                    >
                      <IconThumbUp :size="14" />
                      <span>Like</span>
                    </button>
                    <button
                      class="action-btn"
                      :class="{ active: message.reaction === 'unlike' }"
                      type="button"
                      :aria-pressed="message.reaction === 'unlike'"
                      title="Unlike response"
                      @click="setMessageReaction(index, 'unlike')"
                    >
                      <IconThumbDown :size="14" />
                      <span>Unlike</span>
                    </button>
                    <span v-if="messageTimeLabel(message.createdAt)" class="assistant-response-time">
                      {{ messageTimeLabel(message.createdAt) }}
                    </span>
                  </div>
                </template>
                </div>

              <div v-else class="user-message-container">
                <!-- Attached User Images Gallery -->
                <div v-if="message.images && message.images.length" class="message-images-gallery">
                  <img
                    v-for="(img, imgIdx) in message.images"
                    :key="imgIdx"
                    :src="img"
                    alt="User uploaded attachment"
                    class="message-thumbnail"
                    @click="previewImageUrl = img"
                  />
                </div>

                <!-- Attached User Files Gallery -->
                <div v-if="message.files && message.files.length" class="message-files-gallery">
                  <div
                    v-for="(file, fIdx) in message.files"
                    :key="fIdx"
                    class="message-file-chip"
                    :title="file.name"
                  >
                    <div class="file-chip-icon">
                      <IconFile :size="14" />
                    </div>
                    <div class="file-chip-info">
                      <span class="file-chip-name">{{ file.name }}</span>
                      <span v-if="file.size" class="file-chip-size">{{ formatFileSize(file.size) }}</span>
                    </div>
                  </div>
                </div>

                <!-- Inline Editing Box matching User Mockup -->
                <div v-if="editingIndex === index" class="user-inline-editor-wrapper">
                  <div class="user-inline-edit-bubble">
                    <textarea
                      v-model="editDraft"
                      class="edit-textarea"
                      rows="1"
                      placeholder="Edit message…"
                      @keydown.enter.exact.prevent="submitEditUserMessage(index)"
                      @keydown.esc="cancelEditUserMessage"
                    ></textarea>
                  </div>
                  <div class="user-edit-actions-row">
                    <span class="edit-info-icon" title="Press Enter to save, Esc to cancel">
                      <IconInfoCircle :size="15" />
                    </span>
                    <button class="edit-cancel-btn" type="button" @click="cancelEditUserMessage">
                      Cancel
                    </button>
                    <button class="edit-save-btn" type="button" @click="submitEditUserMessage(index)">
                      Save
                    </button>
                  </div>
                </div>

                <!-- Normal Bubble & Actions -->
                <div v-else class="user-bubble-wrapper">
                  <div v-if="message.content" class="user-bubble">{{ message.content }}</div>
                  <div class="user-meta-row">
                    <span class="user-time">{{ formatRelativeTime(message.createdAt) }}</span>
                    <button
                      class="user-action-btn"
                      type="button"
                      title="Retry response"
                      :disabled="loading"
                      @click="retryUserMessage(index)"
                    >
                      <IconRefresh :size="13" />
                    </button>
                    <button
                      class="user-action-btn"
                      type="button"
                      title="Edit message"
                      @click="startEditUserMessage(index, message.content)"
                    >
                      <IconPencil :size="13" />
                    </button>
                    <button
                      class="user-action-btn"
                      type="button"
                      :title="copiedUserIndex === index ? 'Copied!' : 'Copy message'"
                      @click="copyUserMessage(message.content, index)"
                    >
                      <component :is="copiedUserIndex === index ? IconCheck : IconCopy" :size="13" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div v-if="chatReconnection?.active" class="message-row assistant chat-reconnection-row">
            <div class="message-content-box">
              <div class="assistant-response-wrap">
                <div class="chat-reconnection-status" role="status" aria-live="polite">
                  <div
                    v-for="(line, lineIndex) in chatReconnection.lines"
                    :key="`${chatReconnection.attempt}-${lineIndex}`"
                    class="chat-reconnection-line"
                  >
                    <IconWifi :size="21" stroke-width="1.8" />
                    <span>{{ line }}</span>
                  </div>
                  <button
                    v-if="chatReconnection.exhausted && !loading"
                    class="chat-reconnection-retry"
                    type="button"
                    @click="retryPendingChat"
                  >
                    Try again
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div v-if="loading && activeMode === 'chat' && !chatReconnection?.active" class="message-row assistant">
            <div class="message-content-box">
              <div class="assistant-response-wrap">
                <div v-if="isImageGenerationLoading" class="image-generation-loading" role="status" aria-live="polite">
                  <div class="image-generation-loading-title">
                    <span class="image-generation-sparkles" aria-hidden="true">✣✣</span>
                    <span>Generating your image…</span>
                  </div>
                  <div class="image-generation-preview" aria-hidden="true">
                    <div class="image-generation-preview-glow"></div>
                    <div class="image-generation-preview-sheen"></div>
                  </div>
                  <span class="image-generation-loading-caption">Creating the image from your prompt…</span>
                </div>
                <template v-else>
                  <div v-if="streamingContent" class="assistant-markdown" v-html="renderMarkdown(streamingContent)"></div>
                  <div v-if="streamingContent" class="streaming-caret" aria-label="Generating response"></div>
                  <div v-else class="typing-dots"><i></i><i></i><i></i></div>
                </template>
              </div>
            </div>
          </div>

          <!-- Bottom spacer ensuring the last lines of messages can be scrolled well above composer -->
          <div class="chat-bottom-spacer" style="height: 160px; min-height: 160px; flex-shrink: 0;"></div>
        </div>
      </div>

      <div class="composer-container">
        <!-- Floating scroll down button placed safely above composer -->
        <button
          v-if="showScrollButton"
          class="scroll-down-btn"
          type="button"
          aria-label="Scroll to bottom"
          @click="scrollToBottom('smooth')"
        >
          <IconChevronDown :size="16" />
        </button>

        <div v-if="errorMessage" class="inline-error">{{ errorMessage }}</div>

        <div class="composer" :class="{ 'workflow-composer': activeMode === 'workflow' }">
          <!-- Attachments (Images & Files & Long Prompt Chips) Previews in Composer -->
          <div v-if="promptChips.length || attachedImages.length || attachedFiles.length" class="composer-attachments">
            <!-- Long Prompt File Card Attachment(s) matching User Mockup -->
            <div
              v-for="(chip, chipIdx) in promptChips"
              :key="chip.id"
              class="prompt-file-chip"
            >
              <div class="prompt-chip-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M4 8V6a2 2 0 0 1 2-2h2" />
                  <path d="M4 16v2a2 2 0 0 0 2 2h2" />
                  <path d="M16 4h2a2 2 0 0 1 2 2v2" />
                  <path d="M16 20h2a2 2 0 0 0 2-2v-2" />
                  <line x1="9" y1="10" x2="15" y2="10" />
                  <line x1="9" y1="14" x2="15" y2="14" />
                </svg>
              </div>
              <div class="prompt-chip-info">
                <span class="prompt-chip-title" :title="chip.title">{{ chip.title }}</span>
                <button
                  class="prompt-chip-action"
                  type="button"
                  title="Expand into text field"
                  @click="expandPromptToTextarea(chipIdx)"
                >
                  <span class="action-underline">Show in text field</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
              </div>
              <button
                class="prompt-chip-close"
                type="button"
                title="Remove prompt text"
                aria-label="Remove prompt text"
                @click="removePromptChip(chipIdx)"
              >
                <IconX :size="10" stroke-width="2.5" />
              </button>
            </div>

            <!-- Images -->
            <div
              v-for="(img, idx) in attachedImages"
              :key="img.id"
              class="attachment-chip"
            >
              <img :src="img.dataUrl" :alt="img.name" class="attachment-preview-img" />
              <button
                class="remove-attachment-btn"
                type="button"
                aria-label="Remove image"
                @click="removeAttachedImage(idx)"
              >
                <IconX :size="12" />
              </button>
            </div>

            <!-- Files -->
            <div
              v-for="(file, idx) in attachedFiles"
              :key="file.id"
              class="attachment-file-chip"
            >
              <div class="file-badge-icon">
                <IconFile :size="14" />
              </div>
              <div class="file-badge-text">
                <span class="file-badge-name">{{ file.name }}</span>
                <span v-if="file.size" class="file-badge-size">{{ formatFileSize(file.size) }}</span>
              </div>
              <button
                class="remove-file-btn"
                type="button"
                aria-label="Remove file"
                @click="removeAttachedFile(idx)"
              >
                <IconX :size="11" />
              </button>
            </div>
          </div>

          <!-- Textarea area spanning full width above bottom controls -->
          <div class="composer-input-wrapper">
            <textarea
              ref="textareaRef"
              v-model="input"
              class="composer-input"
              :class="{ 'workflow-goal-input': activeMode === 'workflow', 'expanded-input': isTextareaExpanded }"
              :aria-label="activeMode === 'workflow' ? 'Workflow goal' : 'Message'"
              :maxlength="100000"
              :placeholder="activeMode === 'workflow' ? 'Describe the workflow you want SMAgen to run...' : 'Write a message, attach files or images...'"
              rows="1"
              @paste="handlePaste"
              @keydown.enter.exact.prevent="send"
            ></textarea>

            <!-- Corner Expand/Collapse Icon Button matching user screenshot -->
            <button
              v-if="input.length >= 60 || isTextareaExpanded"
              class="composer-corner-expand-btn"
              type="button"
              :title="isTextareaExpanded ? 'Minimize editor' : 'Expand editor'"
              @click="toggleTextareaExpand"
            >
              <svg v-if="!isTextareaExpanded" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="15 3 21 3 21 9" />
                <polyline points="9 21 3 21 3 15" />
                <line x1="21" y1="3" x2="14" y2="10" />
                <line x1="3" y1="21" x2="10" y2="14" />
              </svg>
              <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="4 14 10 14 10 20" />
                <polyline points="20 10 14 10 14 4" />
                <line x1="14" y1="10" x2="21" y2="3" />
                <line x1="3" y1="21" x2="10" y2="14" />
              </svg>
            </button>
          </div>

          <!-- Bottom Actions Bar: Plus on the left, controls on the right -->
          <div class="composer-actions-bar">
            <div class="composer-actions-left">
              <button
                class="tool-circle-btn"
                type="button"
                title="Add attachment, code file, or image"
                @click="triggerFileUpload"
              >
                <IconPlus :size="18" stroke-width="2.2" />
              </button>
            </div>

            <div class="composer-actions-right">
              <button
                class="tool-btn-pill"
                type="button"
                :class="{ active: activeMode === 'workflow' }"
                :aria-pressed="activeMode === 'workflow'"
                @click="activeMode = activeMode === 'workflow' ? 'chat' : 'workflow'"
              >
                <IconBulb :size="13" />
                <span>Workflow</span>
              </button>
              <!-- Stop Button when generating vs Start/Send Button when idle -->
              <button
                v-if="loading || hasActiveWorkflowRun"
                class="stop-button"
                type="button"
                :title="hasActiveWorkflowRun ? 'Stop workflow' : 'Stop generating'"
                :aria-label="hasActiveWorkflowRun ? 'Stop workflow' : 'Stop generating'"
                @click="stopGeneration"
              >
                <IconPlayerStop :size="14" />
              </button>
              <button
                v-else
                class="send-button"
                type="button"
                :disabled="!input.trim() && !promptChips.length && !attachedImages.length && !attachedFiles.length"
                title="Send message"
                aria-label="Send message"
                @click="send"
              >
                <IconArrowUp :size="16" stroke-width="2.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Lightbox Image Modal -->
      <div v-if="previewImageUrl" class="image-lightbox-overlay" @click="previewImageUrl = null">
        <div class="image-lightbox-card" @click.stop>
          <button class="lightbox-close" type="button" @click="previewImageUrl = null" aria-label="Close image">
            <IconX :size="18" />
          </button>
          <img :src="previewImageUrl" alt="Enlarged view" class="lightbox-img" />
        </div>
      </div>
    </div>
  </DashboardLayout>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import logoKairoUrl from '@/assets/logo-kairo.png'
import DashboardLayout from '@/components/layout/DashboardLayout.vue'
import WorkflowStream from '@/components/workflow/WorkflowStream.vue'
import OAuthProviderIcon from '@/components/auth/OAuthProviderIcon.vue'
import BrandMark from '@/components/branding/BrandMark.vue'
import {
  IconCheck,
  IconCopy,
  IconFile,
  IconInfoCircle,
  IconRefresh,
  IconPencil,
  IconChevronDown,
  IconChevronRight,
  IconX,
  IconPlus,
  IconBulb,
  IconPlayerStop,
  IconArrowUp,
  IconThumbUp,
  IconThumbDown,
  IconWifi,
  IconSearch,
  IconHome,
  IconMessageCircle2,
  IconGitFork,
  IconFolder,
  IconTool,
  IconBook,
  IconChartBar,
} from '@tabler/icons-vue'
import { api, oauthBaseUrl, ApiError } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { useChatStore } from '@/stores/chat'
import { useProjectsStore } from '@/stores/projects'
import { useWorkflowRuntime } from '@/composables/useWorkflowRuntime'
import { renderMarkdown } from '@/utils/markdown'
import { formatRelativeTime } from '@/utils/formatters'
import { detectRequestMode } from '@/utils/requestRouting'
import {
  getWorkflowRunPayload,
  getWorkflowRunId,
  getWorkflowTaskStatus,
  isWorkflowRunning,
  parseWorkflowTimestamp,
  stringifyWorkflowValue,
} from '@/utils/workflow'

const router = useRouter()
const auth = useAuthStore()
const chatStore = useChatStore()
const projectsStore = useProjectsStore()
const loginDialogRef = ref(null)
const guestSearchInputRef = ref(null)
const guestTextareaRef = ref(null)
const guestSearchQuery = ref('')
const guestChatInput = ref('')
const guestActiveMode = ref('chat')
const emailLoginValue = ref('')
const pendingGuestOAuth = ref('')
const emailLoginPending = ref(false)

const PENDING_GUEST_PROMPT_KEY = 'kairo_pending_guest_prompt'

const chatPromptSuggestions = [
  {
    label: 'Understand my project',
    prompt: 'Help me understand this project and suggest the next best step.',
  },
  {
    label: 'Inspect my workspace',
    prompt: 'Create a safe workflow to inspect my workspace.',
  },
]

const guestCapabilities = [
  {
    title: 'AI Chat & Code Help',
    description: 'Get instant answers, debug issues, and review architecture cleanly.',
    prompt: 'Explain how to structure a clean backend service and highlight common bugs.',
    icon: IconMessageCircle2,
  },
  {
    title: 'Files & Image Analysis',
    description: 'Upload documents, source files, or screenshots for context-aware replies.',
    prompt: 'Review my uploaded files and highlight improvements or edge cases.',
    icon: IconFile,
  },
  {
    title: 'Autonomous Workflows',
    description: 'Plan multi-step DAG tasks with built-in security approval checkpoints.',
    prompt: 'Create a safe workflow to inspect my workspace.',
    icon: IconGitFork,
  },
]

const guestMenuItems = [
  { label: 'Dashboard', icon: IconHome },
  { label: 'AI Chat & Agent', icon: IconMessageCircle2 },
  { label: 'Workflows (DAG)', icon: IconGitFork },
  { label: 'Artifacts', icon: IconFolder },
  { label: 'Telemetry & Costs', icon: IconChartBar },
  { label: 'Tool Integrations', icon: IconTool },
  { label: 'Template Library', icon: IconBook },
]

const filteredGuestMenuItems = computed(() => {
  const query = guestSearchQuery.value.trim().toLowerCase()
  if (!query) return guestMenuItems
  return guestMenuItems.filter((item) => item.label.toLowerCase().includes(query))
})

const handleGuestSearchShortcut = (event) => {
  if (auth.isAuthenticated) return
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    guestSearchInputRef.value?.focus()
  }
}

let loginDialogPressedOutside = false
let supportsDisplayTransition

const canTransitionDisplay = () => {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition
  if (typeof window === 'undefined' || !window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false
  }
  const probe = document.createElement('div')
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;'
  document.body.appendChild(probe)
  window.getComputedStyle(probe).display
  probe.style.display = 'none'
  supportsDisplayTransition = window.getComputedStyle(probe).display === 'block'
  probe.remove()
  return supportsDisplayTransition
}

const supportsTopLayerExit = () => (
  typeof window !== 'undefined'
  && Boolean(window.CSS?.supports?.('overlay', 'auto'))
  && canTransitionDisplay()
)

const isPointerOutsideDialog = (event, dialog) => {
  const rect = dialog.getBoundingClientRect()
  return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom
}

const closeTopLayerDialog = async (dialog) => {
  if (!dialog?.open) return
  if (!supportsTopLayerExit()) {
    dialog.setAttribute('data-closing', '')
    const animations = dialog.getAnimations({ subtree: true })
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((animation) => animation.finished)),
        new Promise((resolve) => window.setTimeout(resolve, 400)),
      ])
    }
    if (!dialog.hasAttribute('data-closing')) return
    dialog.removeAttribute('data-closing')
  }
  if (dialog.open) dialog.close()
}

const resetGuestAuthLoading = () => {
  pendingGuestOAuth.value = ''
  emailLoginPending.value = false
}

const handleGuestOAuthClick = (event, provider) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
  if (pendingGuestOAuth.value || emailLoginPending.value) {
    event.preventDefault()
    return
  }
  pendingGuestOAuth.value = provider
}

const openLoginModal = () => {
  const dialog = loginDialogRef.value
  if (!dialog) return
  resetGuestAuthLoading()
  dialog.removeAttribute('data-closing')
  if (!dialog.open) dialog.showModal()
}

const closeLoginModal = () => {
  closeTopLayerDialog(loginDialogRef.value)
}

const handleLoginDialogCancel = (event) => {
  if (!supportsTopLayerExit()) {
    event.preventDefault()
    closeTopLayerDialog(loginDialogRef.value)
  }
}

const handleLoginDialogClose = () => {
  const dialog = loginDialogRef.value
  if (!dialog) return
  dialog.removeAttribute('data-closing')
  dialog.returnValue = ''
}

const handleLoginDialogPointerDown = (event) => {
  const dialog = loginDialogRef.value
  if (!dialog || (typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype)) return
  loginDialogPressedOutside = isPointerOutsideDialog(event, dialog)
}

const handleLoginDialogPointerUp = (event) => {
  const dialog = loginDialogRef.value
  if (!dialog || (typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype)) return
  const releasedOutside = isPointerOutsideDialog(event, dialog)
  if (loginDialogPressedOutside && releasedOutside) {
    closeLoginModal()
  }
  loginDialogPressedOutside = false
}

const continueWithEmail = async () => {
  const email = emailLoginValue.value.trim()
  if (!email || emailLoginPending.value) return
  emailLoginPending.value = true
  try {
    await router.push({ name: 'login', query: { redirect: '/chat', email } })
    if (loginDialogRef.value?.open) loginDialogRef.value.close()
  } finally {
    emailLoginPending.value = false
  }
}

const openWorkflowDestination = (runId) => {
  let targetRunId = runId
  if (!targetRunId || String(targetRunId) === 'null' || String(targetRunId) === 'undefined') {
    targetRunId = getWorkflowRunId(activeWorkflowMessage.value?.workflow)
  }
  if (!targetRunId || String(targetRunId) === 'null' || String(targetRunId) === 'undefined') {
    const latestWorkflowMsg = [...currentMessages.value].reverse().find((m) => m?.workflow && getWorkflowRunId(m.workflow))
    targetRunId = getWorkflowRunId(latestWorkflowMsg?.workflow)
  }
  if (!targetRunId || String(targetRunId) === 'null' || String(targetRunId) === 'undefined') {
    targetRunId = getWorkflowRunId(runs.value?.[0]) || runs.value?.[0]?.id
  }
  try {
    if (targetRunId && String(targetRunId).trim() && String(targetRunId) !== 'null' && String(targetRunId) !== 'undefined') {
      router.push(`/runs/${targetRunId}`)
      return
    }
    router.push('/workflows')
  } catch (err) {
    console.warn('Navigation to workflow destination failed:', err)
  }
}

const chatThreadRef = ref(null)
const showScrollButton = ref(false)
const textareaRef = ref(null)
const fileInputRef = ref(null)
const runs = ref([])
const input = ref('')
const promptChips = ref([])
const isTextareaExpanded = ref(false)
const activeMode = ref('chat')
const loading = ref(false)
const errorMessage = ref('')
const chatReconnection = ref(null)
const CHAT_RECONNECT_MAX_ATTEMPTS = 5
// A workflow start request must never leave the chat in an indefinite
// loading/awaiting state when the backend or an upstream model stops replying.
const WORKFLOW_START_TIMEOUT_MS = 45_000
const copiedIndex = ref(null)
const attachedImages = ref([])
const attachedFiles = ref([])
const previewImageUrl = ref(null)
const streamingContent = ref('')
let targetStreamingContent = ''
let streamingRafId = null
let pendingScrollRafId = null
let timeInterval = null
const currentTime = ref(new Date())

const timeGreeting = computed(() => {
  const hour = currentTime.value.getHours()
  if (hour >= 5 && hour < 12) return 'Good Morning'
  if (hour >= 12 && hour < 18) return 'Good Afternoon'
  if (hour >= 18 && hour < 22) return 'Good Evening'
  return 'Good Night'
})

const currentMessages = computed(() => chatStore.messages)
const IMAGE_GENERATION_PROMPT_PATTERN = /\b(?:generate|create|draw|design|make|render)\b[\s\S]{0,120}\b(?:image|logo|icon|banner|illustration|artwork|picture|poster)\b/i
const isImageGenerationLoading = computed(() => {
  if (!loading.value || activeMode.value !== 'chat') return false

  const latestUserMessage = [...currentMessages.value]
    .reverse()
    .find((message) => message?.role === 'user')

  return IMAGE_GENERATION_PROMPT_PATTERN.test(String(latestUserMessage?.content || ''))
})
const activeWorkflowMessage = computed(() => [...currentMessages.value].reverse().find((message) => (
  message?.workflow && isWorkflowRunning(message.workflow)
)) || null)
const hasActiveWorkflowRun = computed(() => Boolean(activeWorkflowMessage.value))

const workflowApprovalOptions = (tool = 'this action') => [
  { number: '1', value: 'allow_once', label: 'Yes, allow this time' },
  { number: '2', value: 'allow_conversation', label: `Yes, and always allow '${tool}' in this conversation` },
  { number: '3', value: 'allow_project', label: `Yes, and always allow '${tool}' in this project` },
  { number: '4', value: 'allow_always', label: `Yes, and always allow '${tool}'` },
  { number: '5', value: 'reject', label: 'No (tell SMAgen what to do instead)' },
]

const toggleStreamOpen = (workflow) => {
  if (workflow) {
    workflow.isStreamOpen = workflow.isStreamOpen === false ? true : false
  }
}

const isStepExpanded = (workflow, stepId) => {
  return Boolean(workflow?.expandedSteps?.[stepId])
}

const toggleStepExpanded = (workflow, stepId) => {
  if (!workflow) return
  if (!workflow.expandedSteps) workflow.expandedSteps = {}
  const shouldExpand = !workflow.expandedSteps[stepId]
  workflow.expandedSteps = shouldExpand ? { [stepId]: true } : {}
}

const getWorkflowSteps = (workflow) => {
  if (!workflow) return []
  const tasks = workflow.tasks || []
  if (tasks.length > 0) {
    return tasks.map((task, idx) => {
      const status = getWorkflowTaskStatus(task)
      const isRunning = status === 'RUNNING'
      const isCompleted = ['COMPLETED', 'SUCCESS'].includes(status)
      const isFailed = ['FAILED', 'CANCELLED'].includes(status)
      const isSkipped = status === 'SKIPPED'
      const isApproval = status === 'AWAITING_APPROVAL'

      const taskTitle = task.title || task.instruction || `Step ${idx + 1}`
      const tool = task.assigned_tool || task.assignedTool || ''
      const taskPrefix = tool ? `${tool}: ` : ''
      let label = `${taskPrefix}${taskTitle}`
      if (isRunning) label = `Running ${label}`
      else if (isCompleted) label = `Completed ${label}`
      else if (isFailed) label = `Failed ${label}`
      else if (isSkipped) label = `Skipped ${label}`
      else if (isApproval) label = `Awaiting approval: ${label}`
      else label = `Queued ${label}`

      return {
        id: task.id || `task_${idx}`,
        label,
        isRunning,
        isCompleted,
        isFailed,
        isSkipped,
        isApproval,
        statusClass: isRunning ? 'running' : (isCompleted ? 'completed' : (isFailed ? 'failed' : (isSkipped ? 'skipped' : (isApproval ? 'approval' : 'pending')))),
        toolInput: task.tool_input || task.toolInput
          ? (typeof (task.tool_input || task.toolInput) === 'string' ? (task.tool_input || task.toolInput) : JSON.stringify(task.tool_input || task.toolInput, null, 2))
          : null,
        output: task.output || task.error || task.error_message
          ? (typeof (task.output || task.error || task.error_message) === 'string' ? (task.output || task.error || task.error_message) : JSON.stringify(task.output || task.error || task.error_message, null, 2))
          : null,
        duration: task.duration_ms || task.durationMs ? `${((task.duration_ms || task.durationMs) / 1000).toFixed(1)}s` : '',
      }
    })
  }

  if (isWorkflowRunning(workflow)) {
    return [
      {
        id: 'init_plan',
        label: `Analyzing goal: "${(workflow.goalPrompt || '').slice(0, 48)}…"`,
        isRunning: true,
        isCompleted: false,
        statusClass: 'running',
      },
    ]
  }

  return []
}

const workflowFallbackStartedAtByRun = new Map()
const workflowFallbackStartedAtByObj = new WeakMap()
const workflowFallbackFinishedAtByRun = new Map()
const workflowFallbackFinishedAtByObj = new WeakMap()

const resolveWorkflowStartMs = (workflow) => {
  const explicit = parseWorkflowTimestamp(
    workflow?.startedAt
    ?? workflow?.started_at
    ?? workflow?.createdAt
    ?? workflow?.created_at,
  )
  if (explicit) return explicit

  const now = Date.now()

  if (workflow && typeof workflow === 'object') {
    if (!workflow.startedAt && !workflow.started_at) {
      workflow.startedAt = now
    }
    if (!workflowFallbackStartedAtByObj.has(workflow)) {
      workflowFallbackStartedAtByObj.set(workflow, workflow.startedAt || now)
    }
    return workflowFallbackStartedAtByObj.get(workflow) || workflow.startedAt || now
  }

  if (workflow?.runId) {
    const runKey = String(workflow.runId)
    if (!workflowFallbackStartedAtByRun.has(runKey)) {
      workflowFallbackStartedAtByRun.set(runKey, now)
    }
    return workflowFallbackStartedAtByRun.get(runKey) || now
  }

  return now
}

const resolveWorkflowFinishMs = (workflow) => {
  const explicit = parseWorkflowTimestamp(workflow?.completedAt ?? workflow?.completed_at)
  if (explicit) return explicit

  if (workflow?.runId) {
    const runKey = String(workflow.runId)
    if (!workflowFallbackFinishedAtByRun.has(runKey)) {
      workflowFallbackFinishedAtByRun.set(runKey, Date.now())
    }
    return workflowFallbackFinishedAtByRun.get(runKey)
  }

  if (workflow && typeof workflow === 'object') {
    if (!workflowFallbackFinishedAtByObj.has(workflow)) {
      workflowFallbackFinishedAtByObj.set(workflow, Date.now())
    }
    return workflowFallbackFinishedAtByObj.get(workflow)
  }

  return Date.now()
}

const getWorkflowElapsedText = (workflow) => {
  const status = String(workflow?.status || '').toUpperCase()

  if (workflow?.finalSeconds) {
    if (status === 'COMPLETED' || status === 'SUCCESS') {
      return `Completed in ${workflow.finalSeconds}s`
    }
    return `Stopped after ${workflow.finalSeconds}s`
  }

  if (status === 'COMPLETED' || status === 'SUCCESS') {
    const started = resolveWorkflowStartMs(workflow)
    const finished = resolveWorkflowFinishMs(workflow)
    const sec = started ? Math.max(1, Math.round((finished - started) / 1000)) : (workflow?.elapsedSeconds || 1)
    return `Completed in ${sec}s`
  }

  if (['FAILED', 'CANCELLED', 'REJECTED', 'STOPPED'].includes(status)) {
    // A rejected start request has no run to time. Do not show a misleading
    // "Stopped after 1s" label when the API rejected the workflow immediately.
    if (!workflow?.runId && workflow?.error) {
      return 'Unable to start workflow'
    }
    const started = resolveWorkflowStartMs(workflow)
    const finished = resolveWorkflowFinishMs(workflow)
    const sec = started ? Math.max(1, Math.round((finished - started) / 1000)) : (workflow?.elapsedSeconds || 1)
    return `Stopped after ${sec}s`
  }

  // Subscribe cleanly to reactive 1s heartbeat without mutating store state in render
  void timerTick.value
  const started = resolveWorkflowStartMs(workflow)
  const elapsedMs = Math.max(0, Date.now() - started)
  const seconds = Math.max(1, Math.floor((elapsedMs + 100) / 1000) + 1)

  if (status === 'AWAITING_APPROVAL' || status === 'WAITING_APPROVAL') {
    return `Paused for approval (${seconds}s)`
  }
  return `Working for ${seconds}s`
}

const getWorkflowPlanText = (workflow) => {
  if (!workflow) return ''
  const prompt = String(workflow.goalPrompt || '').replace(/\s+/g, ' ').trim()
  const summary = String(workflow.summary || workflow.plan || '').replace(/\s+/g, ' ').trim()
  const detailedSections = /\b(?:target location|folder structure|tech stack specifications|core features|architectural rules|verification requirements)\b/i
  const source = summary && (!detailedSections.test(summary) && summary.length <= 320)
    ? summary
    : prompt || summary

  if (!source) return "I'll execute the requested autonomous workflow."

  // Workflow summaries can accidentally contain the entire implementation
  // prompt. Keep the headline focused on the user's intent instead of showing
  // folder trees, stack specifications, and all acceptance criteria inline.
  let text = source
    .replace(/^plan\s+for:\s*/i, '')
    .replace(/^act\s+as\s+.+?\.\s*/i, '')
    .trim()

  const actionStart = text.search(/\b(?:generate|create|build|implement|add|remove|fix|set\s+up|setup|configure|update)\b/i)
  if (actionStart > 0 && actionStart < 180) {
    text = text.slice(actionStart)
  }

  const detailStart = text.search(/\b(?:target location|folder structure|tech stack specifications|core features|architectural rules|verification requirements)\b/i)
  if (detailStart > 0) {
    text = text.slice(0, detailStart).trim()
  }

  text = text.length > 280 ? `${text.slice(0, 277).trimEnd()}…` : text
  if (/^please\s+/i.test(text)) {
    text = "I'll " + text.slice(7).trim()
  } else if (!/^i'll\s+/i.test(text) && !/^i\s+will\s+/i.test(text)) {
    text = "I'll " + text.charAt(0).toLowerCase() + text.slice(1)
  }

  // Highlight paths with backticks
  text = text.replace(/([~/\w-]+\/[^\s",]+)/g, '`$1`')
  return text
}

const getWorkflowGoalPreview = (workflow) => {
  let goal = String(workflow?.goalPrompt || '').replace(/\s+/g, ' ').trim()
  if (!goal) return ''

  goal = goal
    .replace(/^(?:please\s+)?(?:can|could|would)\s+you\s+/i, '')
    .replace(/^i['’]?ll\s+/i, '')
    .replace(/^please\s+/i, '')
    .trim()

  return goal.length > 86 ? `${goal.slice(0, 86).trimEnd()}…` : goal
}

const getCurrentWorkingText = (workflow) => {
  const status = String(workflow?.status || '').toUpperCase()
  void timerTick.value
  const workflowElapsedSec = Math.max(0, Math.floor((Date.now() - resolveWorkflowStartMs(workflow)) / 1000))
  const phaseIndex = Math.floor(workflowElapsedSec / 3) % 4
  const connectionStatus = String(workflow?.connectionStatus || '').toUpperCase()
  const isConnectionRecovering = ['RECONNECTING', 'OFFLINE'].includes(connectionStatus)
  const reconnectAttempt = Math.min(
    Math.max(0, Number(workflow?.connectionAttempt) || 0),
    Number(workflow?.connectionMaxAttempts) || 5,
  )
  if (status === 'COMPLETED' || status === 'SUCCESS') {
    return ''
  }
  if (['FAILED', 'CANCELLED', 'REJECTED', 'STOPPED'].includes(status)) {
    return workflow?.runId ? 'Workflow stopped' : 'Unable to start workflow'
  }
  if (status === 'CANCELLING') {
    return 'Stopping workflow'
  }
  if (isConnectionRecovering && isWorkflowRunning(workflow)) {
    if (connectionStatus === 'OFFLINE') {
      return 'Waiting for internet connection · Retrying when connection returns'
    }
    return reconnectAttempt
      ? `Waiting for internet connection · Reconnecting ${reconnectAttempt}/${Number(workflow?.connectionMaxAttempts) || 5}`
      : 'Waiting for internet connection · Reconnecting…'
  }
  const currentActivity = String(workflow?.currentActivity || '').trim()
  if (currentActivity) {
    return currentActivity
  }
  const runningTask = (workflow?.tasks || []).find((t) => getWorkflowTaskStatus(t) === 'RUNNING')
  if (runningTask) {
    const tool = runningTask.assigned_tool || runningTask.assignedTool
    return `Running ${tool ? tool + ': ' : ''}${runningTask.title || runningTask.instruction || 'task execution'}`
  }
  const pendingTask = (workflow?.tasks || []).find((t) => ['PENDING', 'QUEUED', 'WAITING'].includes(getWorkflowTaskStatus(t)))
  if (pendingTask) {
    const tool = pendingTask.assigned_tool || pendingTask.assignedTool
    return `Queued ${tool ? tool + ': ' : ''}${pendingTask.title || pendingTask.instruction || 'step'}`
  }
  if (workflow?.approval || ['AWAITING_APPROVAL', 'WAITING_APPROVAL'].includes(status)) {
    return 'Paused: Awaiting security authorization'
  }
  if (['STARTING', 'PENDING', 'QUEUED', 'PLANNING', 'WAITING'].includes(status)) {
    const goal = getWorkflowGoalPreview(workflow)
    const phase = [
      'Preparing workflow',
      'Analyzing request',
      'Planning execution',
      'Connecting required tools',
    ][phaseIndex]
    return goal ? `${phase}: ${goal}` : phase
  }
  if (['RUNNING', 'EXECUTING', 'IN_PROGRESS'].includes(status)) {
    const goal = getWorkflowGoalPreview(workflow)
    const phase = [
      'Executing workflow',
      'Processing current step',
      'Updating live progress',
      'Checking the next action',
    ][phaseIndex]
    return goal ? `${phase}: ${goal}` : phase
  }
  return `Workflow status: ${status || 'UNKNOWN'}`
}

const updateWorkflowMessage = (index, patch) => {
  const message = currentMessages.value[index]
  if (!message?.workflow) return null

  const nextWorkflow = {
    ...message.workflow,
    ...patch,
  }

  if (patch && Object.prototype.hasOwnProperty.call(patch, 'approval')) {
    nextWorkflow.approval = patch.approval
      ? { ...message.workflow.approval, ...patch.approval }
      : null
  }

  return chatStore.updateMessage(index, { workflow: nextWorkflow })
}

const updateWorkflowApproval = (message, field, value) => {
  const index = currentMessages.value.indexOf(message)
  if (index === -1) return
  updateWorkflowMessage(index, {
    approval: { [field]: value },
    error: '',
  })
}

const formatFileSize = (bytes) => {
  if (!bytes || isNaN(bytes)) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const resizeElementHeight = (el) => {
  nextTick(() => {
    if (!el) return
    el.style.height = 'auto'
    const newHeight = Math.min(el.scrollHeight, 380)
    el.style.height = `${newHeight}px`
  })
}

const autoResizeTextarea = () => {
  resizeElementHeight(textareaRef.value)
}

watch(guestChatInput, () => {
  resizeElementHeight(guestTextareaRef.value)
  if (guestChatInput.value.trim()) {
    guestActiveMode.value = detectRequestMode(guestChatInput.value)
  }
})

const startGuestPrompt = (prompt) => {
  guestChatInput.value = prompt
  guestActiveMode.value = detectRequestMode(prompt)
  resizeElementHeight(guestTextareaRef.value)
  nextTick(() => {
    guestTextareaRef.value?.focus()
  })
}

const submitGuestChat = () => {
  const prompt = guestChatInput.value.trim()
  if (!prompt) return
  try {
    sessionStorage.setItem(
      PENDING_GUEST_PROMPT_KEY,
      JSON.stringify({ prompt, mode: guestActiveMode.value }),
    )
  } catch {}
  openLoginModal()
}

const restorePendingGuestPrompt = () => {
  if (!auth.isAuthenticated) return
  try {
    const raw = sessionStorage.getItem(PENDING_GUEST_PROMPT_KEY)
    if (!raw) return
    sessionStorage.removeItem(PENDING_GUEST_PROMPT_KEY)
    const parsed = JSON.parse(raw)
    if (typeof parsed?.prompt === 'string' && parsed.prompt.trim()) {
      input.value = parsed.prompt
      activeMode.value = parsed.mode === 'workflow' ? 'workflow' : 'chat'
      autoResizeTextarea()
    }
  } catch {}
}

watch(input, () => {
  autoResizeTextarea()

  // Keep the composer mode in sync with the user's intent. Informational
  // prompts stay in chat; direct workspace/task actions become workflows.
  if (input.value.trim()) {
    activeMode.value = detectRequestMode(input.value)
  }
})

watch(activeMode, async (mode) => {
  await nextTick()
  if (mode === 'workflow') {
    textareaRef.value?.focus()
  }
})

const userScrolledUp = ref(false)
let isProgrammaticScrolling = false
let programmaticScrollTimer = null
let lastProgrammaticScrollAt = 0
let lastScrollTop = 0
let isRestoringScroll = false
let restoreTimeout = null
let resizeObserver = null
let resizeRafId = null
let scrollSaveTimer = null

const markProgrammaticScroll = (durationMs = 100) => {
  isProgrammaticScrolling = true
  lastProgrammaticScrollAt = Date.now()
  if (programmaticScrollTimer) {
    clearTimeout(programmaticScrollTimer)
  }
  programmaticScrollTimer = setTimeout(() => {
    programmaticScrollTimer = null
    isProgrammaticScrolling = false
  }, durationMs)
}

const syncScrollToBottomNow = () => {
  const el = chatThreadRef.value
  if (!el) return
  markProgrammaticScroll(100)
  el.scrollTop = el.scrollHeight
  lastScrollTop = el.scrollTop
  showScrollButton.value = false
}

const SCROLL_STORAGE_PREFIX = 'kairo_chat_scroll_'
const getScrollStorageKey = () => `${SCROLL_STORAGE_PREFIX}${chatStore.activeSessionId || 'default'}`

const saveScrollState = (scrollTop, isAtBottom) => {
  try {
    sessionStorage.setItem(
      getScrollStorageKey(),
      JSON.stringify({
        scrollTop: Math.max(0, Math.round(scrollTop)),
        isAtBottom: Boolean(isAtBottom),
        savedAt: Date.now(),
      })
    )
  } catch {}
}

const getSavedScrollState = () => {
  try {
    const raw = sessionStorage.getItem(getScrollStorageKey())
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed.scrollTop === 'number') {
      return parsed
    }
  } catch {}
  return null
}

const handleScroll = () => {
  const el = chatThreadRef.value
  if (!el) return
  const { scrollTop, scrollHeight, clientHeight } = el
  const distanceToBottom = scrollHeight - scrollTop - clientHeight
  const movedUp = scrollTop < lastScrollTop - 2
  lastScrollTop = scrollTop

  if (isRestoringScroll) return

  if (isProgrammaticScrolling || Date.now() - lastProgrammaticScrollAt < 100) {
    if (distanceToBottom <= 40) {
      userScrolledUp.value = false
      showScrollButton.value = false
    } else if (!userScrolledUp.value) {
      showScrollButton.value = false
    }
    return
  }

  // Only pause auto-follow when the user actually scrolls upward away from the bottom.
  // Growing response height during streaming must never flip userScrolledUp = true.
  if (distanceToBottom <= 40) {
    userScrolledUp.value = false
    showScrollButton.value = false
  } else {
    if (movedUp) {
      userScrolledUp.value = true
    }
    showScrollButton.value = userScrolledUp.value
  }

  if (scrollSaveTimer) clearTimeout(scrollSaveTimer)
  scrollSaveTimer = setTimeout(() => {
    saveScrollState(scrollTop, distanceToBottom <= 40)
  }, 100)
}

const onUserScrollStart = (event) => {
  if (isRestoringScroll) {
    isRestoringScroll = false
    if (restoreTimeout) clearTimeout(restoreTimeout)
  }

  const el = chatThreadRef.value
  if (!el) return

  if (event?.type === 'wheel') {
    if (event.deltaY < 0 && el.scrollHeight > el.clientHeight + 8) {
      isProgrammaticScrolling = false
      lastProgrammaticScrollAt = 0
      if (programmaticScrollTimer) {
        clearTimeout(programmaticScrollTimer)
        programmaticScrollTimer = null
      }
      if (pendingScrollRafId !== null && typeof window !== 'undefined') {
        window.cancelAnimationFrame(pendingScrollRafId)
        pendingScrollRafId = null
      }
      userScrolledUp.value = true
      showScrollButton.value = el.scrollHeight - el.scrollTop - el.clientHeight > 40
    } else if (event.deltaY > 0) {
      const distanceToBottom = el.scrollHeight - el.scrollTop - el.clientHeight
      if (distanceToBottom <= 60) {
        userScrolledUp.value = false
        showScrollButton.value = false
      }
    }
    return
  }

  // Touch or pointer interaction (e.g., dragging scrollbar or mobile swipe)
  isProgrammaticScrolling = false
  lastProgrammaticScrollAt = 0
  if (programmaticScrollTimer) {
    clearTimeout(programmaticScrollTimer)
    programmaticScrollTimer = null
  }
}

const restoreScrollPosition = () => {
  if (!chatThreadRef.value) return
  const saved = getSavedScrollState()

  isRestoringScroll = true
  if (restoreTimeout) clearTimeout(restoreTimeout)
  restoreTimeout = setTimeout(() => {
    isRestoringScroll = false
  }, 1200)

  const applyRestore = () => {
    if (!chatThreadRef.value || !isRestoringScroll) return
    if (!saved) {
      chatThreadRef.value.scrollTop = chatThreadRef.value.scrollHeight
      lastScrollTop = chatThreadRef.value.scrollTop
      showScrollButton.value = false
      userScrolledUp.value = false
      return
    }

    if (saved.isAtBottom) {
      chatThreadRef.value.scrollTop = chatThreadRef.value.scrollHeight
      lastScrollTop = chatThreadRef.value.scrollTop
      showScrollButton.value = false
      userScrolledUp.value = false
    } else {
      chatThreadRef.value.scrollTop = saved.scrollTop
      lastScrollTop = chatThreadRef.value.scrollTop
      const { scrollTop, scrollHeight, clientHeight } = chatThreadRef.value
      const isUp = scrollHeight - scrollTop - clientHeight > 60
      showScrollButton.value = isUp
      userScrolledUp.value = isUp
    }
  }

  applyRestore()
  const restorePhases = [30, 80, 160, 300, 600, 1000]
  restorePhases.forEach((delay) => {
    setTimeout(() => {
      if (isRestoringScroll) {
        applyRestore()
      }
    }, delay)
  })
}

const handleBeforeUnload = () => {
  if (chatThreadRef.value) {
    const { scrollTop, scrollHeight, clientHeight } = chatThreadRef.value
    const isAtBottom = scrollHeight - scrollTop - clientHeight <= 60
    saveScrollState(scrollTop, isAtBottom)
  }
}

const scrollToBottom = async (behavior = 'auto', { force = true } = {}) => {
  if (!force && userScrolledUp.value) return
  if (force) {
    userScrolledUp.value = false
    showScrollButton.value = false
  }
  if (behavior === 'auto' && typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    if (pendingScrollRafId !== null) return
    pendingScrollRafId = window.requestAnimationFrame(async () => {
      pendingScrollRafId = null
      await nextTick()
      if (!chatThreadRef.value) return
      if (!force && userScrolledUp.value) return
      isRestoringScroll = false
      syncScrollToBottomNow()
      saveScrollState(chatThreadRef.value.scrollHeight, true)
    })
    return
  }
  await nextTick()
  if (chatThreadRef.value) {
    if (!force && userScrolledUp.value) return
    isRestoringScroll = false
    userScrolledUp.value = false
    showScrollButton.value = false
    markProgrammaticScroll(behavior === 'smooth' ? 500 : 100)
    if (typeof chatThreadRef.value.scrollTo === 'function') {
      chatThreadRef.value.scrollTo({
        top: chatThreadRef.value.scrollHeight,
        behavior,
      })
    } else {
      chatThreadRef.value.scrollTop = chatThreadRef.value.scrollHeight
    }
    lastScrollTop = chatThreadRef.value.scrollTop
    saveScrollState(chatThreadRef.value.scrollHeight, true)
    if (behavior === 'smooth') {
      window.setTimeout(() => {
        if (!chatThreadRef.value || userScrolledUp.value) return
        const { scrollTop, scrollHeight, clientHeight } = chatThreadRef.value
        if (scrollHeight - scrollTop - clientHeight > 40) {
          syncScrollToBottomNow()
        } else {
          lastScrollTop = scrollTop
          showScrollButton.value = false
        }
      }, 500)
    }
  }
}

const setupScrollObserver = () => {
  if (typeof ResizeObserver === 'undefined') return
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
  const target = chatThreadRef.value?.querySelector('.chat-thread-inner') || chatThreadRef.value
  if (!target) return
  resizeObserver = new ResizeObserver(() => {
    if (!chatThreadRef.value) return
    if (isRestoringScroll) {
      const saved = getSavedScrollState()
      if (saved) {
        if (saved.isAtBottom) {
          chatThreadRef.value.scrollTop = chatThreadRef.value.scrollHeight
        } else {
          chatThreadRef.value.scrollTop = saved.scrollTop
        }
      } else {
        chatThreadRef.value.scrollTop = chatThreadRef.value.scrollHeight
      }
      lastScrollTop = chatThreadRef.value.scrollTop
    } else if (!userScrolledUp.value) {
      if (resizeRafId !== null) return
      resizeRafId = window.requestAnimationFrame(() => {
        resizeRafId = null
        if (!chatThreadRef.value || userScrolledUp.value) return
        syncScrollToBottomNow()
      })
    }
  })
  resizeObserver.observe(target)
}

watch(chatThreadRef, (el, prevEl) => {
  if (prevEl && prevEl !== el) {
    prevEl.removeEventListener('scroll', handleScroll)
    prevEl.removeEventListener('wheel', onUserScrollStart)
    prevEl.removeEventListener('touchmove', onUserScrollStart)
    prevEl.removeEventListener('pointerdown', onUserScrollStart)
  }
  if (el) {
    el.addEventListener('scroll', handleScroll, { passive: true })
    el.addEventListener('wheel', onUserScrollStart, { passive: true })
    el.addEventListener('touchmove', onUserScrollStart, { passive: true })
    el.addEventListener('pointerdown', onUserScrollStart, { passive: true })
    setupScrollObserver()
    restoreScrollPosition()
  } else if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
})

watch(() => chatStore.activeSessionId, async () => {
  errorMessage.value = ''
  editingIndex.value = null
  showScrollButton.value = false
  userScrolledUp.value = false
  await nextTick()
  restoreScrollPosition()
})

const {
  timerTick,
  startWorkflowPolling,
  skipWorkflowApproval,
  submitWorkflowApproval,
  cancelWorkflowRun,
} = useWorkflowRuntime({
  chatStore,
  currentMessages,
  updateWorkflowMessage,
  scrollToBottom,
})

watch([() => currentMessages.value.length, loading], () => {
  if (!userScrolledUp.value) {
    scrollToBottom('auto', { force: false })
  }
})

// Upload and Paste Handling for Images and Code/Document Files
const processUploadedFile = (file) => {
  if (!file) return
  const isImg = file.type?.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg|bmp|ico)$/i.test(file.name)
  if (isImg) {
    const reader = new FileReader()
    reader.onload = (e) => {
      attachedImages.value.push({
        id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: file.name || 'Pasted Image',
        dataUrl: e.target.result,
        size: file.size,
      })
    }
    reader.readAsDataURL(file)
  } else {
    // Read code / text / document file content
    const reader = new FileReader()
    reader.onload = (e) => {
      const ext = file.name ? file.name.split('.').pop().toLowerCase() : ''
      attachedFiles.value.push({
        id: `file_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: file.name || 'uploaded_file',
        size: file.size,
        ext,
        content: e.target.result,
      })
    }
    reader.readAsText(file)
  }
}

const extractPromptChipTitle = (text = '') => {
  const trimmed = text.trim()
  if (!trimmed) return '~/Desktop/Project...'

  // 1. Look for explicit desktop or file/folder paths like ~/Desktop/... or Desktop/...
  const pathMatch = trimmed.match(/(?:~|\/|[A-Za-z]:[\\/])?[A-Za-z0-9_.-]*[\\/](?:Desktop|Documents|Projects?|workspace)[\\/][A-Za-z0-9_.-]+/i)
    || trimmed.match(/(?:~[\\/])?Desktop[\\/][A-Za-z0-9_.-]+/i)
    || trimmed.match(/`([^`\n]*(?:[\\/]|test\.js|controller|model)[^`\n]*)`/i)
    || trimmed.match(/(?:inside|in|to|at)\s+`?([A-Za-z0-9_.~/-]+)`?/i)

  if (pathMatch) {
    let p = pathMatch[1] || pathMatch[0]
    p = p.replace(/^[`'"]+|[`'"]+$/g, '').trim()
    if (!p.startsWith('~') && !p.startsWith('/')) {
      p = `~/${p}`
    }
    return p.length > 21 ? p.slice(0, 19) + '...' : p
  }

  // 2. Check active project name
  const activeProjName = projectsStore?.activeProject?.name
  if (activeProjName && !['SMAgen Workspace', 'Default Project', 'KAIRO Workspace'].includes(activeProjName)) {
    const cleanName = activeProjName.replace(/\s+/g, '-')
    const formatted = `~/Desktop/${cleanName}`
    return formatted.length > 21 ? formatted.slice(0, 19) + '...' : formatted
  }

  // 3. Look for bold title or markdown header
  const boldMatch = trimmed.match(/\*\*([^*]+)\*\*/)
  if (boldMatch && boldMatch[1]) {
    const clean = boldMatch[1].trim().replace(/\s+/g, '-')
    const formatted = `~/Desktop/${clean}`
    return formatted.length > 21 ? formatted.slice(0, 19) + '...' : formatted
  }

  const h1Match = trimmed.match(/^#+\s+(.+)$/m)
  if (h1Match && h1Match[1]) {
    const clean = h1Match[1].trim().replace(/\s+/g, '-')
    const formatted = `~/Desktop/${clean}`
    return formatted.length > 21 ? formatted.slice(0, 19) + '...' : formatted
  }

  // 4. Fallback to first line
  const firstLine = trimmed.split('\n')[0].replace(/^[#*`\s-]+/, '').trim()
  if (firstLine) {
    const clean = firstLine.split(/\s+/)[0].replace(/[^A-Za-z0-9_.-]/g, '') || 'Prompt'
    const formatted = `~/Desktop/${clean}`
    return formatted.length > 21 ? formatted.slice(0, 19) + '...' : formatted
  }

  return '~/Desktop/Prompt...'
}

const createPromptChip = (text) => {
  if (!text || typeof text !== 'string') return
  const trimmed = text.trim()
  if (!trimmed) return
  promptChips.value.push({
    id: `chip_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: extractPromptChipTitle(trimmed),
    content: trimmed,
  })
  activeMode.value = 'workflow'
  input.value = ''
  nextTick(() => {
    if (textareaRef.value) {
      textareaRef.value.style.height = 'auto'
      textareaRef.value.focus()
    }
  })
}

const expandPromptToTextarea = (index = 0) => {
  const chip = promptChips.value[index]
  if (!chip?.content) return
  const fullText = chip.content
  promptChips.value.splice(index, 1)
  activeMode.value = 'workflow'
  if (input.value.trim()) {
    input.value = `${input.value.trim()}\n\n${fullText}`
  } else {
    input.value = fullText
  }
  isTextareaExpanded.value = true
  nextTick(() => {
    if (textareaRef.value) {
      textareaRef.value.style.height = 'auto'
      const scrollH = textareaRef.value.scrollHeight
      const targetHeight = Math.min(scrollH, 380)
      textareaRef.value.style.height = `${Math.max(targetHeight, 140)}px`
      textareaRef.value.scrollTop = 0
      textareaRef.value.focus()
    }
  })
}

const toggleTextareaExpand = () => {
  isTextareaExpanded.value = !isTextareaExpanded.value
  nextTick(() => {
    if (textareaRef.value) {
      if (isTextareaExpanded.value) {
        const scrollH = textareaRef.value.scrollHeight
        textareaRef.value.style.height = `${Math.min(Math.max(scrollH, 220), 400)}px`
      } else {
        autoResizeTextarea()
      }
      textareaRef.value.focus()
    }
  })
}

const collapseTextToChip = () => {
  if (!input.value.trim()) return
  createPromptChip(input.value)
  input.value = ''
  isTextareaExpanded.value = false
  autoResizeTextarea()
}

const removePromptChip = (index) => {
  promptChips.value.splice(index, 1)
}

const clearPromptChips = () => {
  promptChips.value = []
}

const handlePaste = (e) => {
  const items = e.clipboardData?.items || []
  for (const item of items) {
    if (item.kind === 'file') {
      const file = item.getAsFile()
      if (file) {
        e.preventDefault()
        processUploadedFile(file)
        return
      }
    }
  }

  // Allow all text prompts (short or long, JSON, code, multi-line) to paste
  // directly into the input goal textarea without being intercepted or blocked.
  nextTick(() => {
    autoResizeTextarea()
  })
}

const handleFileSelect = (e) => {
  const files = Array.from(e.target.files || [])
  files.forEach(processUploadedFile)
  e.target.value = ''
}

const triggerFileUpload = () => {
  fileInputRef.value?.click()
}

const removeAttachedImage = (index) => {
  attachedImages.value.splice(index, 1)
}

const removeAttachedFile = (index) => {
  attachedFiles.value.splice(index, 1)
}

const copiedUserIndex = ref(null)
const editingIndex = ref(null)
const editDraft = ref('')

const fallbackCopyText = (text) => {
  if (!text) return
  const ta = document.createElement('textarea')
  ta.value = text
  ta.style.position = 'fixed'
  ta.style.top = '0'
  ta.style.left = '0'
  ta.style.width = '2em'
  ta.style.height = '2em'
  ta.style.padding = '0'
  ta.style.border = 'none'
  ta.style.outline = 'none'
  ta.style.boxShadow = 'none'
  ta.style.background = 'transparent'
  document.body.appendChild(ta)
  ta.focus()
  ta.select()
  ta.setSelectionRange(0, text.length)
  try {
    document.execCommand('copy')
  } catch (e) {
    console.error('execCommand copy failed:', e)
  } finally {
    document.body.removeChild(ta)
  }
}

const copyUserMessage = async (content, index) => {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(content).catch(() => {
        fallbackCopyText(content)
      })
    } else {
      fallbackCopyText(content)
    }
  } catch {
    fallbackCopyText(content)
  }
  copiedUserIndex.value = index
  setTimeout(() => {
    if (copiedUserIndex.value === index) copiedUserIndex.value = null
  }, 2000)
}

const formatPromptWithFiles = (text, files = []) => {
  if (!files || files.length === 0) return text
  const filesContentPrompt = files
    .map((f) => `### Uploaded File: \`${f.name}\`\n\`\`\`${f.ext || ''}\n${f.content}\n\`\`\``)
    .join('\n\n')
  return text
    ? `${text}\n\n${filesContentPrompt}`
    : `I have uploaded the following file(s). Please review, inspect, and analyze:\n\n${filesContentPrompt}`
}

const normalizeLocalFolderName = (value) => {
  const folder = String(value || '')
    .trim()
    .replace(/^['“”`]|['“”`]$/g, '')
    .replace(/[.,;!?]+$/, '')
    .trim()

  if (!folder || folder === '.' || folder === '..' || folder.includes('..')) return ''
  if (!/^[A-Za-z0-9][A-Za-z0-9 _-]{0,79}$/.test(folder)) return ''
  return folder
}

const extractLocalDestination = (text) => {
  const value = String(text || '').replace(/\s+/g, ' ').trim()
  if (!value || !/\b(?:desktop|downloads?|local\s+computer|local\s+folder)\b/i.test(value)) return ''

  const pathMatch = value.match(/\b(desktop|downloads?)\s*[/\\]\s*([A-Za-z0-9._-]+(?:[/\\][A-Za-z0-9._-]+)*)/i)
  if (pathMatch) {
    let extracted = pathMatch[2]
      .replace(/:\d+(?::\d+)?\)*$/g, '')
      .replace(/[.,;!?]+$/, '')
      .replace(/\\/g, '/')
    const segments = extracted.split('/').filter(Boolean)
    const internalCutoffIdx = segments.findIndex((seg, idx) => (
      idx > 0
      && /^(?:node_modules|src|controllers?|routes?|models?|services?|middlewares?|configs?|config|utils?|helpers?|validators?|schemas?|database|migrations|seeders|tests?|public|dist|build)$/i.test(seg)
    ))
    if (internalCutoffIdx > 0) {
      extracted = segments.slice(0, internalCutoffIdx).join('/')
    } else if (segments.length > 1 && /\.[A-Za-z0-9]{1,8}$/.test(segments[segments.length - 1])) {
      extracted = segments.slice(0, -1).join('/')
    }
    return extracted ? `${/^downloads?$/i.test(pathMatch[1]) ? 'Downloads' : 'Desktop'}/${extracted}` : ''
  }

  const quotedFolder = value.match(/\b(?:folder|directory|project)\s+(?:name(?:\s+is)?|named|called)\s*["“']([^"”']+)["”']/i)
  const unquotedFolder = value.match(/\b(?:folder|directory|project)\s+(?:name(?:\s+is)?|named|called)\s+([A-Za-z0-9][A-Za-z0-9_-]{0,79})(?=\s|[.,;!?]|$)/i)
  const folder = normalizeLocalFolderName(quotedFolder?.[1] || unquotedFolder?.[1])
  if (!folder) return ''

  return `${/\bdownloads?\b/i.test(value) ? 'Downloads' : 'Desktop'}/${folder}`
}

const extractWorkflowDestination = (message) => {
  const tasks = Array.isArray(message?.workflow?.tasks) ? message.workflow.tasks : []

  for (let index = tasks.length - 1; index >= 0; index -= 1) {
    const task = tasks[index]
    const input = task?.toolInput || task?.tool_input || {}
    const action = String(input.action || '').toLowerCase().replace(/[_-]/g, '')
    const rawCwd = String(input.cwd || input.workingDirectory || '').trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '')
    if (!action && rawCwd && !rawCwd.includes('..') && !rawCwd.startsWith('~') && rawCwd !== '.') {
      const cleanCwd = rawCwd.replace(/^desktop\/+/i, '')
      if (cleanCwd && cleanCwd !== '.') {
        return `Desktop/${cleanCwd}`
      }
    }
    const path = String(input.path || '').trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '')
    if (!path || path.includes('..') || path.startsWith('~')) continue

    if (action === 'createdesktopdirectory' || action === 'exportworkspacetodesktop') {
      const segments = path.split('/').filter(Boolean)
      let projPath = path
      if (segments.length > 2 && segments[0].toLowerCase().includes('production')) {
        projPath = `${segments[0]}/${segments[1]}`
      } else if (segments.length > 1 && !segments[0].toLowerCase().includes('desktop')) {
        projPath = segments[0]
      }
      return `Desktop/${projPath}`
    }
    if (action === 'exportworkspacetodownloads') {
      return `Downloads/${path}`
    }
    if (action === 'createdesktopfile' || action === 'createdesktopfiles' || action === 'deletedesktoppath' || action === 'renamedesktoppath') {
      const rootFolder = path.split('/')[0]
      if (rootFolder && rootFolder !== '.' && rootFolder !== '..') {
        return `Desktop/${rootFolder}`
      }
    }
  }

  if (message?.workflow?.goalPrompt) {
    const promptDestination = extractLocalDestination(message.workflow.goalPrompt)
    if (promptDestination) return promptDestination
  }

  return ''
}

const requestsPreviousLocalDestination = (text) => {
  const value = String(text || '').replace(/\s+/g, ' ').trim()
  if (!value) return false

  // Reuse the previous local project when the user explicitly refers to it.
  const explicitlyReferencesPreviousProject = /\b(?:same|that|this|existing|current|previous)\s+(?:project|folder|directory|workspace)\b/i.test(value)
    || /\b(?:continue|keep\s+working|work|add|update|modify|extend|install|configure)\b.{0,50}\b(?:in|inside|within|to)\s+(?:the\s+)?(?:same|that|this|existing|current|previous)\s+(?:project|folder|directory|workspace)\b/i.test(value)

  if (explicitlyReferencesPreviousProject) return true

  // Short feature follow-ups commonly omit the project name (for example,
  // "add MVC + Service layer", "please remove gitkeep"). Carry the last workflow
  // destination only when the prompt clearly modifies existing work and does
  // not request a new project, folder, or explicit destination.
  const hasContinuationIntent = /\b(?:add|install|configure|fix|update|modify|edit|extend|refactor|remove|delete|clean\s*up|clear|strip|build|push|commit|deploy|publish)\b/i.test(value)
  const requestsNewTarget = /\b(?:new|another|different)\s+(?:project|folder|directory|workspace|app(?:lication)?)\b/i.test(value)
    || /\b(?:create|setup|set\s+up|initialize|scaffold|start)\b[\s\S]{0,60}\b(?:project|folder|directory|workspace|app(?:lication)?)\b/i.test(value)
    || /\b(?:folder|directory|project)\s+(?:name|named|called)\b/i.test(value)

  return hasContinuationIntent
    && !requestsNewTarget
    && !extractLocalDestination(value)
}

const inferWorkflowLocalDestination = (goalPrompt, contextMessages = []) => {
  const directDestination = extractLocalDestination(goalPrompt)
  if (directDestination) return directDestination

  // A deployment/repository URL is the source of truth for project selection.
  // Do not attach the workflow to a stale sidebar project (for example,
  // Computer-Api) when the request is about another repository such as
  // computer-shop-backend.
  if (/https?:\/\/[^\s]+/i.test(String(goalPrompt || ''))) {
    return ''
  }

  // 1. Check conversation context messages (most recent first)
  for (let index = contextMessages.length - 1; index >= 0; index -= 1) {
    const message = contextMessages[index]
    const workflowDestination = extractWorkflowDestination(message)
    if (workflowDestination) return workflowDestination
    if (message?.role === 'user') {
      const destination = extractLocalDestination(message.content)
      if (destination) return destination
    }
  }

  // 2. Check active project from sidebar (remember project folder)
  const activeProj = projectsStore?.activeProject
  if (activeProj && activeProj.name && activeProj.id !== 'proj_default_smagen') {
    const workspacePath = String(activeProj.workspacePath || '').trim()
    if (/desktop[\\/]/i.test(workspacePath)) {
      const sub = workspacePath.replace(/^[~\\/]*desktop[\\/]+/i, '').replace(/^[\\/]+/, '')
      if (sub) return `Desktop/${sub}`
    }
    const folder = normalizeLocalFolderName(activeProj.name)
    if (folder) return `Desktop/${folder}`
  }

  return ''
}

const startEditUserMessage = (index, content) => {
  editingIndex.value = index
  editDraft.value = content
}

const cancelEditUserMessage = () => {
  editingIndex.value = null
  editDraft.value = ''
}

let activeAbortController = null
let workflowStopRequested = false

const stopGeneration = async () => {
  loading.value = false
  workflowStopRequested = true

  if (activeAbortController) {
    try {
      activeAbortController.abort()
    } catch {}
    activeAbortController = null
  }

  // Find any active/running workflow message
  const runningWorkflowMsg = [...currentMessages.value].reverse().find((m) => {
    if (!m?.workflow) return false
    const s = String(m.workflow.status || '').toUpperCase()
    return isWorkflowRunning(m.workflow) || !['COMPLETED', 'SUCCESS', 'FAILED', 'CANCELLED', 'REJECTED', 'STOPPED'].includes(s)
  })

  if (runningWorkflowMsg) {
    await cancelWorkflowRun(runningWorkflowMsg)
  }
}

const stopStreamingReveal = () => {
  if (streamingRafId !== null && typeof window !== 'undefined') {
    window.cancelAnimationFrame(streamingRafId)
    streamingRafId = null
  }
}

const scheduleStreamingReveal = () => {
  if (streamingRafId !== null || typeof window === 'undefined') return
  const step = () => {
    streamingRafId = null
    const target = targetStreamingContent
    const currentLen = streamingContent.value.length
    if (currentLen >= target.length) return

    const backlog = target.length - currentLen
    const stepSize = backlog > 240
      ? Math.ceil(backlog * 0.3)
      : backlog > 48
        ? Math.ceil(backlog * 0.22)
        : Math.max(2, Math.ceil(backlog * 0.35))

    let nextEnd = Math.min(target.length, currentLen + stepSize)
    if (nextEnd < target.length) {
      const spaceIdx = target.indexOf(' ', nextEnd)
      if (spaceIdx !== -1 && spaceIdx - nextEnd <= 6) {
        nextEnd = spaceIdx + 1
      }
    }

    streamingContent.value = target.slice(0, nextEnd)
    scrollToBottom('auto', { force: false })

    if (nextEnd < targetStreamingContent.length) {
      streamingRafId = window.requestAnimationFrame(step)
    }
  }
  streamingRafId = window.requestAnimationFrame(step)
}

const commitStreamingResponse = () => {
  stopStreamingReveal()
  const content = targetStreamingContent || streamingContent.value
  if (content) {
    chatStore.addMessage({ role: 'assistant', content })
  }
  targetStreamingContent = ''
  streamingContent.value = ''
}

const isChatConnectionError = (error) => {
  const message = String(error?.message || '').toLowerCase()
  const status = Number(error?.status || 0)
  return error?.code === 'NETWORK_ERROR'
    || (typeof navigator !== 'undefined' && navigator.onLine === false)
    || (status >= 500 && status <= 599)
    || /failed to fetch|network error|unable to connect|gemini stream failed|service is temporarily unavailable/.test(message)
}

const updateChatReconnection = (attempt, exhausted = false) => {
  const waitingLines = Array.from(
    { length: Math.min(4, Math.max(0, attempt - 1)) },
    () => 'Reconnecting... waiting for network',
  )
  chatReconnection.value = {
    active: true,
    attempt,
    exhausted,
    lines: [`Reconnecting ${attempt}/${CHAT_RECONNECT_MAX_ATTEMPTS}`, ...waitingLines],
  }
  nextTick(() => scrollToBottom('auto', { force: false }))
}

const waitForChatReconnect = (signal, attempt, options = {}) => new Promise((resolve, reject) => {
  if (signal.aborted) {
    reject(Object.assign(new Error('The response stream was stopped.'), { name: 'AbortError' }))
    return
  }

  const waitForNetwork = options.waitForNetwork === true
  let settled = false
  const delay = typeof navigator !== 'undefined' && navigator.onLine === false
    ? 2500
    : Math.min(1000 * attempt, 4000)
  let timer = null

  const cleanup = () => {
    window.removeEventListener('online', onOnline)
    signal.removeEventListener('abort', onAbort)
    if (timer !== null) window.clearTimeout(timer)
  }
  const finish = () => {
    if (settled) return
    settled = true
    cleanup()
    resolve()
  }
  const onOnline = () => finish()
  const onAbort = () => {
    if (settled) return
    settled = true
    cleanup()
    reject(Object.assign(new Error('The response stream was stopped.'), { name: 'AbortError' }))
  }
  if (!waitForNetwork) {
    timer = window.setTimeout(finish, delay)
  }

  window.addEventListener('online', onOnline, { once: true })
  signal.addEventListener('abort', onAbort, { once: true })
})

const requestChatReply = async (prompt, history, signal, images = []) => {
  stopStreamingReveal()
  targetStreamingContent = ''
  streamingContent.value = ''

  const activeProj = projectsStore?.activeProject
  const localDest = inferWorkflowLocalDestination(prompt, currentMessages.value)
  const projectContext = activeProj ? {
    id: activeProj.id,
    name: activeProj.name,
    workspacePath: activeProj.workspacePath,
  } : null

  let attempt = 0
  while (true) {
    let receivedChunk = false
    try {
      await api.chatStream(prompt, history, {
        signal,
        projectContext,
        localDestination: localDest,
        images,
        onChunk: (chunk) => {
          if (!chunk) return
          receivedChunk = true
          targetStreamingContent += chunk
          scheduleStreamingReveal()
        },
      })
      chatReconnection.value = null
      break
    } catch (streamError) {
      if (streamError.name === 'AbortError' || signal.aborted) throw streamError

      if (isChatConnectionError(streamError)) {
        attempt += 1
        stopStreamingReveal()
        targetStreamingContent = ''
        streamingContent.value = ''
        updateChatReconnection(attempt, attempt >= CHAT_RECONNECT_MAX_ATTEMPTS)
        if (attempt >= CHAT_RECONNECT_MAX_ATTEMPTS) {
          if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            await waitForChatReconnect(signal, attempt, { waitForNetwork: true })
            attempt = 0
            continue
          }
          return
        }
        await waitForChatReconnect(signal, attempt)
        continue
      }

      // Preserve the existing history-validation fallback for older API deployments.
      if (history.length > 0 && !receivedChunk) {
        const response = await api.chat(prompt, [], { signal, projectContext, localDestination: localDest, images })
        targetStreamingContent = response?.data?.message || 'I could not generate a response.'
        streamingContent.value = targetStreamingContent
        break
      }
      throw streamError
    }
  }

  if (!targetStreamingContent && !streamingContent.value) {
    targetStreamingContent = 'I could not generate a response.'
    streamingContent.value = targetStreamingContent
  }
}

const isWorkflowUserMessage = (index, message) => {
  const nextMessage = currentMessages.value[index + 1]
  return message?.requestMode === 'workflow'
    || Boolean(nextMessage?.workflow)
    || detectRequestMode(message?.content || '') === 'workflow'
}

const addWorkflowPlaceholder = (goalPrompt) => {
  const workflowMessageIndex = currentMessages.value.length
  chatStore.addMessage({
    role: 'assistant',
    content: '',
    requestMode: 'workflow',
    workflow: {
      runId: null,
      goalPrompt,
      status: 'STARTING',
      startedAt: Date.now(),
      currentActivity: 'Starting workflow…',
      elapsedSeconds: 0,
      approval: null,
      decisionPending: false,
      cancellationPending: false,
      tasks: [],
      logs: [],
      isStreamOpen: false,
      expandedSteps: {},
      error: '',
    },
  })
  return workflowMessageIndex
}

const startWorkflowRun = async (workflowMessageIndex, goalPrompt, contextMessages = [], images = []) => {
  workflowStopRequested = false
  if (activeAbortController) {
    activeAbortController.abort()
  }
  activeAbortController = new AbortController()
  const workflowController = activeAbortController
  const signal = workflowController.signal

  const activeProj = projectsStore?.activeProject
  const projectContext = activeProj ? {
    id: activeProj.id,
    name: activeProj.name,
    workspacePath: activeProj.workspacePath,
  } : null
  const localDestination = inferWorkflowLocalDestination(goalPrompt, contextMessages)
  let response = null
  let startTimedOut = false
  let startTimeoutId = null
  const clearStartTimeout = () => {
    if (startTimeoutId !== null && typeof window !== 'undefined') {
      window.clearTimeout(startTimeoutId)
      startTimeoutId = null
    }
  }

  if (typeof window !== 'undefined') {
    startTimeoutId = window.setTimeout(() => {
      startTimedOut = true
      try {
        workflowController.abort()
      } catch {}
    }, WORKFLOW_START_TIMEOUT_MS)
  }

  try {
    response = await api.runWorkflow({
      goalPrompt,
      ...(localDestination ? { localDestination } : {}),
      ...(projectContext ? { projectContext } : {}),
      ...(images && images.length > 0 ? { images } : {}),
    }, { signal })
  } catch (err) {
    clearStartTimeout()
    if (startTimedOut) {
      updateWorkflowMessage(workflowMessageIndex, {
        status: 'FAILED',
        cancellationPending: false,
        error: 'Workflow start timed out after 45 seconds. The request was cancelled; please try again.',
      })
      return
    }
    if (err.name === 'AbortError' || signal.aborted || workflowStopRequested) {
      updateWorkflowMessage(workflowMessageIndex, {
        status: 'CANCELLED',
        cancellationPending: false,
        error: 'Workflow stopped by user.',
      })
      return
    }
    throw err
  }
  clearStartTimeout()

  const runId = getWorkflowRunId(response)
  if (!runId) throw new ApiError('The workflow started without a run ID.')

  if (workflowStopRequested || signal.aborted) {
    workflowStopRequested = false
    updateWorkflowMessage(workflowMessageIndex, {
      runId: String(runId),
      status: 'CANCELLED',
      cancellationPending: false,
      error: 'Workflow stopped by user.',
    })
    try {
      await api.cancelWorkflow(String(runId))
    } catch {}
    return
  }

  const startedWorkflow = getWorkflowRunPayload(response) || {}
  updateWorkflowMessage(workflowMessageIndex, {
    runId: String(runId),
    // Planning now continues in the API background after the run ID is
    // returned. Keep the UI in a real planning state instead of waiting on a
    // request that may take as long as the AI planner.
    status: startedWorkflow.status || 'PLANNING',
    error: '',
  })

  startWorkflowPolling(workflowMessageIndex, String(runId))
}

const submitEditUserMessage = async (index) => {
  const newText = editDraft.value.trim()
  if (!newText || loading.value) return

  const originalMessage = currentMessages.value[index]
  const messageFiles = originalMessage?.files || []
  const shouldRunWorkflow = isWorkflowUserMessage(index, originalMessage)

  editingIndex.value = null
  editDraft.value = ''

  // Truncate and update in store
  chatStore.editMessage(index, newText)

  // Calculate sanitized history prior to this message
  const messagesSoFar = currentMessages.value.slice(0, index)
  const history = messagesSoFar
    .filter((item) => item.content && typeof item.content === 'string' && item.content.trim())
    .slice(-10)
    .map((item) => ({
      role: item.role === 'user' ? 'user' : 'assistant',
      content: String(item.content).slice(0, 10000),
    }))

  if (activeAbortController) {
    activeAbortController.abort()
  }
  activeAbortController = new AbortController()
  const signal = activeAbortController.signal

  loading.value = true
  errorMessage.value = ''
  chatReconnection.value = null
  scrollToBottom()

  if (shouldRunWorkflow) {
    activeMode.value = 'workflow'
    const workflowPrompt = formatPromptWithFiles(newText, messageFiles)
    const workflowMessageIndex = addWorkflowPlaceholder(newText)

    try {
      await startWorkflowRun(workflowMessageIndex, workflowPrompt, currentMessages.value.slice(0, index), originalMessage?.images || [])
    } catch (error) {
      updateWorkflowMessage(workflowMessageIndex, {
        status: 'FAILED',
        error: error instanceof ApiError ? error.message : 'Unable to start the workflow.',
      })
    } finally {
      activeAbortController = null
      loading.value = false
      scrollToBottom()
    }
    return
  }

  try {
    const fullPrompt = formatPromptWithFiles(newText, messageFiles)
    await requestChatReply(fullPrompt, history, signal, originalMessage?.images || [])
  } catch (error) {
    if (error.name === 'AbortError' || signal.aborted) {
      return
    }
    errorMessage.value = error instanceof ApiError ? error.message : 'Failed to generate a reply.'
  } finally {
    commitStreamingResponse()
    activeAbortController = null
    loading.value = false
    scrollToBottom()
  }
}

const retryUserMessage = async (index) => {
  const message = currentMessages.value[index]
  if (!message || loading.value) return
  const shouldRunWorkflow = isWorkflowUserMessage(index, message)
  const messageFiles = message.files || []

  chatStore.editMessage(index, message.content)

  if (shouldRunWorkflow) {
    activeMode.value = 'workflow'
    loading.value = true
    errorMessage.value = ''
    scrollToBottom()

    const workflowMessageIndex = addWorkflowPlaceholder(message.content)
    try {
      const workflowPrompt = formatPromptWithFiles(message.content, messageFiles)
      await startWorkflowRun(workflowMessageIndex, workflowPrompt, currentMessages.value.slice(0, index), message?.images || [])
    } catch (error) {
      updateWorkflowMessage(workflowMessageIndex, {
        status: 'FAILED',
        error: error instanceof ApiError ? error.message : 'Unable to start the workflow.',
      })
    } finally {
      loading.value = false
      scrollToBottom()
    }
    return
  }

  const messagesSoFar = currentMessages.value.slice(0, index)
  const history = messagesSoFar
    .filter((item) => item.content && typeof item.content === 'string' && item.content.trim())
    .slice(-10)
    .map((item) => ({
      role: item.role === 'user' ? 'user' : 'assistant',
      content: String(item.content).slice(0, 10000),
    }))

  if (activeAbortController) {
    activeAbortController.abort()
  }
  activeAbortController = new AbortController()
  const signal = activeAbortController.signal

  loading.value = true
  errorMessage.value = ''
  chatReconnection.value = null
  scrollToBottom()

  try {
    const fullPrompt = formatPromptWithFiles(message.content, message.files || [])
    await requestChatReply(fullPrompt, history, signal, message?.images || [])
  } catch (error) {
    if (error.name === 'AbortError' || signal.aborted) {
      return
    }
    errorMessage.value = error instanceof ApiError ? error.message : 'Failed to generate a reply.'
  } finally {
    commitStreamingResponse()
    activeAbortController = null
    loading.value = false
    scrollToBottom()
  }
}

const retryPendingChat = () => {
  const lastUserIndex = [...currentMessages.value]
    .map((message, index) => (message?.role === 'user' ? index : -1))
    .filter((index) => index >= 0)
    .pop()
  if (lastUserIndex !== undefined) retryUserMessage(lastUserIndex)
}

const copyMessage = async (content, index) => {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(content).catch(() => {
        fallbackCopyText(content)
      })
    } else {
      fallbackCopyText(content)
    }
  } catch {
    fallbackCopyText(content)
  }
  copiedIndex.value = index
  setTimeout(() => {
    if (copiedIndex.value === index) copiedIndex.value = null
  }, 2000)
}

const setMessageReaction = (index, nextReaction) => {
  const message = currentMessages.value[index]
  if (!message || message.role !== 'assistant') return
  chatStore.updateMessage(index, {
    reaction: message.reaction === nextReaction ? null : nextReaction,
  })
}

const messageTimeLabel = (value) => {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

const loadRuns = async () => {
  if (!auth.isAuthenticated) return
  try {
    const response = await api.listRuns()
    const hiddenSet = new Set(
      (() => {
        try {
          const raw = localStorage.getItem('hidden_workflow_runs')
          const parsed = raw ? JSON.parse(raw) : []
          return Array.isArray(parsed) ? parsed.map(String) : []
        } catch {
          return []
        }
      })()
    )
    const rawRuns = response?.data || []
    runs.value = Array.isArray(rawRuns)
      ? rawRuns.filter((r) => !hiddenSet.has(String(getWorkflowRunId(r) || r?.id)))
      : []
  } catch {
    runs.value = []
  }
}

const send = async () => {
  let rawText = input.value.trim()
  if (promptChips.value.length > 0) {
    const chipsContent = promptChips.value.map((c) => c.content).join('\n\n')
    rawText = rawText ? `${rawText}\n\n${chipsContent}` : chipsContent
    promptChips.value = []
  }
  isTextareaExpanded.value = false
  const message = rawText
  const images = [...attachedImages.value.map((img) => img.dataUrl)]
  const files = [...attachedFiles.value]

  if ((!message && images.length === 0 && files.length === 0) || loading.value) return
  errorMessage.value = ''
  chatReconnection.value = null

  // Respect an explicit Workflow toggle. Otherwise classify the prompt so
  // action requests such as "please fix this URL" reach the workflow runner
  // instead of being answered as ordinary chat.
  const requestMode = activeMode.value === 'workflow' || detectRequestMode(message) === 'workflow'
    ? 'workflow'
    : 'chat'
  activeMode.value = requestMode

  // Format code/file contents into full prompt for AI analysis
  let fullPrompt = message
  if (files.length > 0) {
    const filesContentPrompt = files
      .map((f) => `### Uploaded File: \`${f.name}\`\n\`\`\`${f.ext || ''}\n${f.content}\n\`\`\``)
      .join('\n\n')
    if (fullPrompt) {
      fullPrompt = `${fullPrompt}\n\n${filesContentPrompt}`
    } else {
      fullPrompt = `I have uploaded the following file(s). Please review, inspect, and analyze:\n\n${filesContentPrompt}`
    }
  }

  if (requestMode === 'workflow') {
    chatStore.addMessage({
      role: 'user',
      content: message,
      images,
      files,
      requestMode: 'workflow',
    })

    const goalPrompt = message || (files.length ? 'Run a workflow using the uploaded file(s).' : 'Run workflow')
    const workflowMessageIndex = addWorkflowPlaceholder(goalPrompt)

    input.value = ''
    attachedImages.value = []
    attachedFiles.value = []
    autoResizeTextarea()
    loading.value = true
    scrollToBottom()
    try {
      // The current user message and the workflow placeholder are both already
      // in the store; only earlier messages should provide follow-up context.
      await startWorkflowRun(workflowMessageIndex, fullPrompt, currentMessages.value.slice(0, -2), images)
    } catch (error) {
      updateWorkflowMessage(workflowMessageIndex, {
        status: 'FAILED',
        error: error instanceof ApiError ? error.message : 'Unable to start the workflow.',
      })
    } finally {
      loading.value = false
      scrollToBottom()
    }
    return
  }

  // Get sanitized history before appending current message
  const history = currentMessages.value
    .filter((item) => item.content && typeof item.content === 'string' && item.content.trim())
    .slice(-10)
    .map((item) => ({
      role: item.role === 'user' ? 'user' : 'assistant',
      content: String(item.content).slice(0, 10000),
    }))

  // Add user message to active chat session
  chatStore.addMessage({
    role: 'user',
    content: message,
    images,
    files,
    requestMode: 'chat',
  })

  input.value = ''
  attachedImages.value = []
  attachedFiles.value = []
  autoResizeTextarea()
  loading.value = true
  scrollToBottom()

  if (activeAbortController) {
    activeAbortController.abort()
  }
  activeAbortController = new AbortController()
  const signal = activeAbortController.signal

  try {
    const promptToSend = fullPrompt || (images.length ? 'I have attached an image. Please review it.' : '')
    await requestChatReply(promptToSend, history, signal, images)
  } catch (error) {
    if (error.name === 'AbortError' || signal.aborted) {
      return
    }
    errorMessage.value = error instanceof ApiError ? error.message : 'Unable to generate a response.'
  } finally {
    commitStreamingResponse()
    activeAbortController = null
    loading.value = false
    scrollToBottom()
  }
}

const startPrompt = (prompt) => {
  input.value = prompt
  autoResizeTextarea()
}

const onWorkflowRunsUpdated = (event) => {
  const deletedId = event?.detail?.deletedRunId
  if (deletedId) {
    runs.value = runs.value.filter((r) => String(getWorkflowRunId(r) || r?.id) !== String(deletedId))
  }
}

watch(() => auth.isAuthenticated, (isAuthed) => {
  if (isAuthed) {
    loadRuns()
    restorePendingGuestPrompt()
  }
})

onMounted(() => {
  loadRuns()
  restorePendingGuestPrompt()
  window.addEventListener('workflow-runs-updated', onWorkflowRunsUpdated)
  window.addEventListener('keydown', handleGuestSearchShortcut)
  window.addEventListener('pageshow', resetGuestAuthLoading)
  currentTime.value = new Date()
  timeInterval = window.setInterval(() => {
    currentTime.value = new Date()
  }, 60 * 1000)
  if (chatThreadRef.value) {
    chatThreadRef.value.addEventListener('scroll', handleScroll, { passive: true })
    chatThreadRef.value.addEventListener('wheel', onUserScrollStart, { passive: true })
    chatThreadRef.value.addEventListener('touchmove', onUserScrollStart, { passive: true })
    chatThreadRef.value.addEventListener('pointerdown', onUserScrollStart, { passive: true })
    setupScrollObserver()
  }
  window.addEventListener('beforeunload', handleBeforeUnload)
  restoreScrollPosition()
})

onUnmounted(() => {
  if (activeAbortController) activeAbortController.abort()
  stopStreamingReveal()
  if (pendingScrollRafId !== null && typeof window !== 'undefined') {
    window.cancelAnimationFrame(pendingScrollRafId)
    pendingScrollRafId = null
  }
  if (resizeRafId !== null && typeof window !== 'undefined') {
    window.cancelAnimationFrame(resizeRafId)
    resizeRafId = null
  }
  window.removeEventListener('workflow-runs-updated', onWorkflowRunsUpdated)
  window.removeEventListener('keydown', handleGuestSearchShortcut)
  window.removeEventListener('pageshow', resetGuestAuthLoading)
  if (timeInterval) {
    window.clearInterval(timeInterval)
    timeInterval = null
  }
  if (chatThreadRef.value) {
    chatThreadRef.value.removeEventListener('scroll', handleScroll)
    chatThreadRef.value.removeEventListener('wheel', onUserScrollStart)
    chatThreadRef.value.removeEventListener('touchmove', onUserScrollStart)
    chatThreadRef.value.removeEventListener('pointerdown', onUserScrollStart)
  }
  window.removeEventListener('beforeunload', handleBeforeUnload)
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
  if (programmaticScrollTimer) clearTimeout(programmaticScrollTimer)
  if (restoreTimeout) clearTimeout(restoreTimeout)
  if (scrollSaveTimer) clearTimeout(scrollSaveTimer)
})
</script>

<style scoped>

.guest-chat-page {
  display: grid;
  grid-template-columns: 260px minmax(0, 1fr);
  height: 100vh;
  min-height: 100vh;
  width: 100%;
  background: #ffffff;
  color: #111827;
}

.guest-chat-sidebar {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  border-right: 1px solid #e5e7eb;
  background: #fbfcfd;
}

.guest-sidebar-header {
  flex: 0 0 auto;
  padding: 14px 12px 10px;
}

.guest-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 4px 6px 14px;
  color: #111827;
  font-size: 18px;
  font-weight: 750;
  letter-spacing: -0.035em;
}

.guest-search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  padding: 0 10px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  color: #9ca3af;
  background: #ffffff;
  cursor: text;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.guest-search-box:focus-within {
  border-color: #6366f1;
  box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.1);
}

.guest-search-box input {
  min-width: 0;
  flex: 1;
  border: 0;
  outline: 0;
  color: #111827;
  background: transparent;
  font-size: 13px;
}

.guest-search-box input::placeholder {
  color: #9ca3af;
}

.guest-search-shortcut {
  padding: 2px 5px;
  border: 1px solid #e5e7eb;
  border-radius: 4px;
  color: #6b7280;
  background: #f3f4f6;
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
}

.guest-search-clear {
  display: inline-grid;
  place-items: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  color: #6b7280;
  background: transparent;
  cursor: pointer;
}

.guest-search-clear:hover {
  color: #111827;
  background: #f3f4f6;
}

.guest-menu {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1 1 auto;
  min-height: 0;
  padding: 6px 12px 16px;
  overflow-y: auto;
}

.guest-menu-item {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 38px;
  padding: 0 10px;
  border-radius: 8px;
  color: #17181d;
  background: transparent;
  font-size: 14px;
  font-weight: 500;
  text-align: left;
  transition: background-color 0.15s ease;
}

.guest-menu-empty {
  margin: 8px 10px;
  color: #71717a;
  font-size: 13px;
}

.guest-menu-item:hover {
  background: #f3f4f6;
}

.guest-menu-item span:nth-child(2) {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.guest-menu-external {
  margin-left: auto;
  color: #6b7280;
  font-size: 22px;
  line-height: 1;
}

.guest-chat-main {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  height: 100%;
  overflow: hidden;
  background: #ffffff;
}

.guest-main-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  height: 56px;
  padding: 0 24px;
  border-bottom: 1px solid #f1f5f9;
  flex-shrink: 0;
}

.guest-main-header-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.guest-mobile-brand {
  display: none;
  align-items: center;
  gap: 8px;
  color: #111827;
  font-size: 16px;
  font-weight: 750;
  letter-spacing: -0.03em;
}

.guest-main-badge {
  display: inline-flex;
  align-items: center;
  height: 28px;
  padding: 0 11px;
  border: 1px solid #e5e7eb;
  border-radius: 999px;
  color: #4b5563;
  background: #f9fafb;
  font-size: 12.5px;
  font-weight: 600;
}

.guest-main-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.guest-header-login {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 34px;
  padding: 0 15px;
  border: 1px solid #111827;
  border-radius: 999px;
  color: #ffffff;
  background: #111827;
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.guest-header-login:hover {
  background: #27272a;
}

.guest-dashboard-page {
  flex: 1 1 auto;
  height: auto;
  min-height: 0;
}

.guest-hero {
  justify-content: safe center;
  padding: 32px 24px 190px;
}

.guest-capabilities {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  width: min(768px, 100%);
  margin-top: 26px;
}

.guest-capability-card {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  padding: 14px 15px;
  border: 1px solid #e5e7eb;
  border-radius: 14px;
  color: #111827;
  background: #ffffff;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease;
}

.guest-capability-card:hover {
  border-color: #c7d2fe;
  box-shadow: 0 6px 20px rgba(79, 70, 229, 0.08);
  transform: translateY(-1px);
}

.guest-capability-icon {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 9px;
  color: #4f46e5;
  background: #eef2ff;
  flex-shrink: 0;
}

.guest-capability-body {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.guest-capability-body strong {
  color: #111827;
  font-size: 13px;
  font-weight: 650;
  line-height: 1.3;
}

.guest-capability-body span {
  color: #6b7280;
  font-size: 12px;
  line-height: 1.45;
}

.guest-composer-note {
  margin: 8px 0 0;
  color: #71717a;
  font-size: 12px;
  text-align: center;
}

.guest-note-login-link {
  padding: 0;
  border: 0;
  background: transparent;
  color: #111827;
  font: inherit;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 2px;
  cursor: pointer;
}

.guest-note-login-link:hover {
  color: #4f46e5;
}

.guest-chat-prompt {
  display: flex;
  flex-direction: column;
  flex: 0 0 auto;
  padding: 16px;
  border-top: 1px solid #e5e7eb;
  background: #ffffff;
  box-sizing: border-box;
}

.guest-chat-copy {
  width: 100%;
}

.guest-chat-copy h1 {
  margin: 0;
  color: #0f172a;
  font-size: 15px;
  font-weight: 650;
  line-height: 1.35;
  letter-spacing: -0.015em;
}

.guest-chat-copy p {
  margin: 6px 0 14px;
  color: #64748b;
  font-size: 12.5px;
  line-height: 1.5;
}

.guest-chat-login {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 38px;
  border: 1px solid #e2e8f0;
  border-radius: 999px;
  color: #0f172a;
  background: #f8fafc;
  font: inherit;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.guest-chat-login:hover {
  border-color: #cbd5e1;
  background: #f1f5f9;
}

.guest-chat-login:active {
  transform: scale(0.99);
}

.guest-login-modal {
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(calc(100vw - 32px), 420px);
  max-height: calc(100dvh - 32px);
  padding: 0;
  border: 1px solid rgba(17, 24, 39, 0.08);
  border-radius: 20px;
  background: #ffffff;
  color: #111827;
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.22);
  box-sizing: border-box;
  overflow-y: auto;
  text-align: center;
}

.guest-login-modal:modal {
  overscroll-behavior: contain;
}

.guest-login-modal::backdrop {
  overflow: hidden;
  overscroll-behavior: contain;
  background: rgba(17, 17, 17, 0.48);
  backdrop-filter: blur(4px);
}

.guest-login-card {
  position: relative;
  padding: 36px 28px 28px;
}

.guest-login-close {
  position: absolute;
  top: 14px;
  right: 14px;
  display: inline-grid;
  place-items: center;
  width: 34px;
  height: 34px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 50%;
  color: #52525b;
  background: transparent;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.guest-login-close:hover {
  color: #111827;
  background: #f4f4f5;
}

.guest-login-close:focus-visible {
  outline: 2px solid #2563eb;
  outline-offset: 2px;
}

.guest-login-title {
  margin: 0;
  color: #0f172a;
  font-size: 26px;
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: -0.025em;
}

.guest-login-description {
  margin: 10px auto 24px;
  max-width: 320px;
  color: #52525b;
  font-size: 14px;
  line-height: 1.5;
}

.guest-login-providers,
.guest-email-login {
  display: grid;
  gap: 10px;
}

.guest-login-provider,
.guest-email-login input,
.guest-email-login button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 46px;
  border: 1px solid #d4d4d8;
  border-radius: 999px;
  color: #111827;
  background: #ffffff;
  box-sizing: border-box;
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  text-decoration: none;
}

.guest-login-provider {
  gap: 10px;
  padding: 0 18px;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.guest-login-provider:hover {
  border-color: #a1a1aa;
  background: #f8fafc;
}

.guest-login-provider.is-loading {
  cursor: wait;
  opacity: 0.85;
}

.guest-login-provider:focus-visible,
.guest-email-login button:focus-visible {
  outline: 2px solid #2563eb;
  outline-offset: 2px;
}

.guest-login-divider {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 20px 0;
  color: #71717a;
  font-size: 12px;
}

.guest-login-divider span {
  height: 1px;
  flex: 1;
  background: #e4e4e7;
}

.guest-login-divider strong {
  font-weight: 600;
  letter-spacing: 0.04em;
}

.guest-email-login {
  gap: 12px;
}

.guest-email-login input {
  justify-content: flex-start;
  padding: 0 18px;
  font-weight: 400;
  outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.guest-email-login input::placeholder {
  color: #71717a;
}

.guest-email-login input:focus {
  border-color: #111827;
  box-shadow: 0 0 0 3px rgba(17, 24, 39, 0.08);
}

.guest-email-login button {
  gap: 8px;
  border-color: #111827;
  color: #ffffff;
  background: #111827;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease, opacity 0.15s ease;
}

.guest-email-login button:hover:not(:disabled) {
  background: #27272a;
}

.guest-email-login button:disabled {
  cursor: wait;
  opacity: 0.82;
}

@media (max-width: 960px) {
  .guest-capabilities {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 700px) {
  .guest-chat-page {
    grid-template-columns: minmax(0, 1fr);
    min-height: 100dvh;
    height: auto;
  }

  .guest-chat-sidebar {
    display: none;
  }

  .guest-chat-main {
    display: flex;
    min-height: 100dvh;
  }

  .guest-main-header {
    padding: 0 16px;
  }

  .guest-mobile-brand {
    display: inline-flex;
  }

  .guest-main-badge {
    display: none;
  }

  .guest-hero {
    padding: 24px 16px 180px;
  }

  .guest-login-modal {
    border-radius: 18px;
  }

  .guest-login-card {
    padding: 32px 20px 24px;
  }
}

.kairo-hero-logo {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 76px;
  height: 76px;
  margin-bottom: 24px;
  border-radius: 20px;
  overflow: hidden;
  background: #09090b;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.16), 0 0 0 1px rgba(0, 0, 0, 0.08);
  transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.3s ease;
  cursor: pointer;
}

.kairo-hero-logo:hover {
  transform: scale(1.06) translateY(-2px);
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.24);
}

.kairo-hero-logo-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
}
.user-message-container {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  width: fit-content;
  max-width: 85%;
  align-self: flex-end;
}

.user-bubble-wrapper {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 5px;
  width: fit-content;
  max-width: 100%;
}

.user-bubble {
  background: #f3f4f6;
  color: #18181b;
  border-radius: 18px;
  padding: 10px 18px;
  font-size: 14.5px;
  line-height: 1.45;
  letter-spacing: -0.01em;
  display: inline-block;
  white-space: pre-wrap;
  word-break: normal;
  overflow-wrap: break-word;
  width: fit-content;
  max-width: 100%;
}

.user-meta-row {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  padding: 0 4px;
  white-space: nowrap;
  flex-shrink: 0;
  width: fit-content;
}

.user-time {
  font-size: 12px;
  color: #71717a;
  font-weight: 400;
  margin-right: 2px;
  white-space: nowrap;
  flex-shrink: 0;
}

.user-action-btn {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 4px;
  border: none;
  background: transparent;
  color: #71717a;
  cursor: pointer;
  padding: 0;
  transition: color 0.12s ease, background 0.12s ease;
}

.user-action-btn:hover {
  color: #18181b;
  background: #f4f4f5;
}

.user-action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.user-inline-editor-wrapper {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  width: fit-content;
  max-width: 85%;
}

.user-inline-edit-bubble {
  background: #ffffff;
  border: 1.5px solid #2563eb;
  border-radius: 18px;
  padding: 10px 18px;
  display: flex;
  align-items: center;
  width: fit-content;
  min-width: 180px;
  max-width: 100%;
  box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.12);
}

.edit-textarea {
  width: 100%;
  border: none;
  outline: none;
  background: transparent;
  font-family: inherit;
  font-size: 14.5px;
  line-height: 1.45;
  color: #18181b;
  resize: none;
  padding: 0;
  margin: 0;
}

.user-edit-actions-row {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  padding: 0 4px;
}

.edit-info-icon {
  display: grid;
  place-items: center;
  color: #71717a;
  cursor: help;
}

.edit-cancel-btn {
  border: none;
  background: transparent;
  padding: 0;
  font-size: 13.5px;
  font-weight: 500;
  color: #18181b;
  cursor: pointer;
  transition: opacity 0.12s ease;
}

.edit-cancel-btn:hover {
  opacity: 0.7;
}

.edit-save-btn {
  border: none;
  background: #71717a;
  color: #ffffff;
  padding: 5px 16px;
  font-size: 13px;
  font-weight: 500;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.15s ease;
}

.edit-save-btn:hover {
  background: #52525b;
}

.message-images-gallery {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;
}

.message-thumbnail {
  width: 140px;
  height: 140px;
  object-fit: cover;
  border-radius: 12px;
  border: 1px solid #e5e7eb;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.message-thumbnail:hover {
  transform: scale(1.03);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.12);
}

.composer-attachments {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  padding: 10px 14px 4px;
}

/* Long Prompt File Chip Matching User Mockup */
.prompt-file-chip {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 12px;
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 14px;
  padding: 8px 16px 8px 10px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  width: fit-content;
  min-width: 220px;
  max-width: 340px;
  flex-shrink: 0;
  user-select: none;
  animation: prompt-chip-fade-in 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes prompt-chip-fade-in {
  from {
    opacity: 0;
    transform: scale(0.96) translateY(2px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

.prompt-chip-icon {
  width: 38px;
  height: 38px;
  min-width: 38px;
  border-radius: 10px;
  background: #f4f4f5;
  color: #52525b;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.prompt-chip-info {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  flex: 1;
  line-height: 1.25;
}

.prompt-chip-title {
  font-size: 13.5px;
  font-weight: 600;
  color: #111827;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  letter-spacing: -0.01em;
}

.prompt-chip-action {
  border: none;
  background: transparent;
  padding: 0;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 12px;
  font-weight: 500;
  color: #4b5563;
  cursor: pointer;
  text-align: left;
  transition: color 0.15s ease;
}

.prompt-chip-action:hover {
  color: #111827;
}

.action-underline {
  text-decoration: underline;
  text-underline-offset: 2px;
}

.prompt-chip-close {
  position: absolute;
  top: -6px;
  right: -6px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #111827;
  color: #ffffff;
  border: 2px solid #ffffff;
  display: grid;
  place-items: center;
  cursor: pointer;
  padding: 0;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.2);
  transition: transform 0.12s ease, background 0.12s ease;
  z-index: 2;
}

.prompt-chip-close:hover {
  background: #000000;
  transform: scale(1.08);
}

.attachment-chip {
  position: relative;
  width: 54px;
  height: 54px;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #e5e7eb;
  background: #f3f4f6;
}

.attachment-preview-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.remove-attachment-btn {
  position: absolute;
  top: 2px;
  right: 2px;
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  border: none;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.65);
  color: #ffffff;
  cursor: pointer;
  padding: 0;
  transition: background 0.15s ease;
}

.remove-attachment-btn:hover {
  background: rgba(220, 38, 38, 0.9);
}

.message-files-gallery {
  display: flex;
  flex-direction: column;
  gap: 6px;
  align-items: flex-end;
}

.message-file-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: #f4f4f5;
  border: 1px solid #e4e4e7;
  border-radius: 10px;
  padding: 6px 12px;
  color: #18181b;
  font-size: 13px;
  max-width: 280px;
}

.file-chip-icon {
  display: grid;
  place-items: center;
  color: #3b82f6;
}

.file-chip-info {
  display: flex;
  align-items: baseline;
  gap: 6px;
  overflow: hidden;
}

.file-chip-name {
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.file-chip-size {
  font-size: 11px;
  color: #71717a;
  white-space: nowrap;
}

.attachment-file-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 6px 10px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
  font-size: 12.5px;
  max-width: 220px;
}

.file-badge-icon {
  display: grid;
  place-items: center;
  color: #2563eb;
  flex-shrink: 0;
}

.file-badge-text {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  line-height: 1.2;
}

.file-badge-name {
  font-weight: 500;
  color: #1e293b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.file-badge-size {
  font-size: 10.5px;
  color: #64748b;
}

.remove-file-btn {
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  border: none;
  border-radius: 50%;
  background: #f1f5f9;
  color: #64748b;
  cursor: pointer;
  padding: 0;
  margin-left: 2px;
  flex-shrink: 0;
  transition: all 0.15s ease;
}

.remove-file-btn:hover {
  background: #fee2e2;
  color: #dc2626;
}

/* Lightbox Modal */
.image-lightbox-overlay {
  position: fixed;
  inset: 0;
  z-index: 999;
  display: grid;
  place-items: center;
  background: rgba(17, 24, 39, 0.75);
  backdrop-filter: blur(4px);
  padding: 20px;
}

.image-lightbox-card {
  position: relative;
  max-width: 90vw;
  max-height: 85vh;
  display: flex;
  justify-content: center;
  align-items: center;
}

.lightbox-img {
  max-width: 100%;
  max-height: 85vh;
  border-radius: 12px;
  object-fit: contain;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.35);
}

.lightbox-close {
  position: absolute;
  top: -12px;
  right: -12px;
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  border: none;
  border-radius: 50%;
  background: #ffffff;
  color: #111827;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.composer-input {
  scrollbar-width: none !important;
  -ms-overflow-style: none !important;
  padding: 2px 36px 4px 0 !important;
}

.composer-input::-webkit-scrollbar {
  display: none !important;
  width: 0 !important;
  height: 0 !important;
}

@media (max-width: 560px) {
  .workflow-approval-panel {
    margin-top: 14px;
    padding: 14px;
    border-radius: 14px;
  }

  .workflow-approval-meta {
    font-size: 14px;
  }

  .workflow-choice {
    align-items: flex-start;
    min-height: 0;
    padding: 10px;
  }

  .workflow-choice input {
    margin-top: 2px;
  }

  .workflow-approval-actions {
    justify-content: stretch;
  }

  .workflow-skip-btn,
  .workflow-submit-btn {
    flex: 1;
  }
}
</style>

<style>
dialog.guest-login-modal {
  opacity: 0;
  transition-property: opacity, transform, display, overlay;
  transition-duration: 0.2s;
  transition-timing-function: ease-out;
  transition-behavior: allow-discrete;
}

@media (prefers-reduced-motion: no-preference) {
  dialog.guest-login-modal {
    transform: scale(0.96);
  }
}

dialog.guest-login-modal[open]:where(:not([data-closing])) {
  opacity: 1;

  @starting-style {
    opacity: 0;
  }

  @media (prefers-reduced-motion: no-preference) {
    transform: scale(1);

    @starting-style {
      transform: scale(0.96);
    }
  }
}

dialog.guest-login-modal::backdrop {
  background-color: rgba(17, 17, 17, 0);
  transition-property: background-color, display, overlay;
  transition-duration: 0.2s;
  transition-timing-function: ease-out;
  transition-behavior: allow-discrete;
}

dialog.guest-login-modal[open]:where(:not([data-closing]))::backdrop {
  background-color: rgba(17, 17, 17, 0.48);

  @starting-style {
    background-color: rgba(17, 17, 17, 0);
  }
}

@media (prefers-reduced-motion: reduce) {
  dialog.guest-login-modal {
    transition-duration: 0.1s;
  }
}
</style>

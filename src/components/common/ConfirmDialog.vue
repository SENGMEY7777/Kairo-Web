<template>
  <dialog
    ref="dialogRef"
    class="confirm-dialog"
    :closedby="loading ? 'none' : 'any'"
    :aria-labelledby="titleId"
    :aria-describedby="messageId"
    @close="handleDialogClose"
    @cancel="handleDialogCancel"
    @pointerdown="handlePointerDown"
    @pointerup="handlePointerUp"
  >
    <div class="confirm-dialog-card">
      <button
        class="confirm-dialog-close"
        type="button"
        aria-label="Close"
        :disabled="loading"
        @click="closeDialog('cancel')"
      >
        <IconX :size="17" stroke-width="2" />
      </button>

      <div class="confirm-dialog-icon" aria-hidden="true">
        <IconLogout v-if="variant === 'logout'" :size="22" stroke-width="1.9" />
        <IconTrash v-else :size="22" stroke-width="1.9" />
      </div>

      <h1 :id="titleId" class="confirm-dialog-title">{{ title }}</h1>
      <p :id="messageId" class="confirm-dialog-message">{{ message }}</p>

      <form method="dialog" class="confirm-dialog-actions" @submit="handleFormSubmit">
        <button
          class="confirm-dialog-cancel"
          type="submit"
          value="cancel"
          :disabled="loading"
          autofocus
        >
          {{ cancelLabel }}
        </button>
        <button
          class="confirm-dialog-confirm"
          :type="closeOnConfirm ? 'submit' : 'button'"
          value="confirm"
          :disabled="loading"
          :aria-busy="loading ? 'true' : undefined"
          @click="handleConfirmClick"
        >
          <span v-if="loading" class="confirm-dialog-spinner" aria-hidden="true"></span>
          <span>{{ loading ? (loadingLabel || confirmLabel) : confirmLabel }}</span>
        </button>
      </form>
    </div>
  </dialog>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { IconLogout, IconTrash, IconX } from '@tabler/icons-vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: 'Delete project?' },
  message: { type: String, default: 'This action cannot be undone.' },
  confirmLabel: { type: String, default: 'Delete Project' },
  loadingLabel: { type: String, default: '' },
  cancelLabel: { type: String, default: 'Cancel' },
  variant: { type: String, default: 'danger' },
  loading: { type: Boolean, default: false },
  closeOnConfirm: { type: Boolean, default: true },
})

const emit = defineEmits(['confirm', 'cancel'])

const dialogRef = ref(null)
const baseId = useId()
const titleId = `${baseId}-title`
const messageId = `${baseId}-message`

let supportsDisplayTransition
let pressedOutside = false
let pendingReturnValue = ''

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

const openDialog = () => {
  const dialog = dialogRef.value
  if (!dialog) return
  dialog.removeAttribute('data-closing')
  pendingReturnValue = ''
  pressedOutside = false
  if (!dialog.open) dialog.showModal()
}

const closeDialog = async (returnValue = '') => {
  const dialog = dialogRef.value
  if (!dialog?.open) return
  if (!supportsTopLayerExit()) {
    if (dialog.hasAttribute('data-closing')) return
    pendingReturnValue = returnValue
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
  if (dialog.open) dialog.close(returnValue)
}

const handleFormSubmit = (event) => {
  if (props.loading) {
    event.preventDefault()
    return
  }
  if (supportsTopLayerExit()) return
  event.preventDefault()
  closeDialog(event.submitter?.value || 'cancel')
}

const handleConfirmClick = () => {
  if (props.closeOnConfirm || props.loading) return
  emit('confirm')
}

const handleDialogCancel = (event) => {
  if (props.loading) {
    event.preventDefault()
    return
  }
  if (supportsTopLayerExit()) return
  event.preventDefault()
  closeDialog('cancel')
}

const handleDialogClose = () => {
  const dialog = dialogRef.value
  if (!dialog) return
  const result = dialog.returnValue || pendingReturnValue
  dialog.returnValue = ''
  pendingReturnValue = ''
  dialog.removeAttribute('data-closing')
  pressedOutside = false

  if (result === 'confirm') {
    emit('confirm')
  } else if (props.open) {
    emit('cancel')
  }
}

const handlePointerDown = (event) => {
  const dialog = dialogRef.value
  if (props.loading || !dialog || (typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype)) return
  pressedOutside = isPointerOutsideDialog(event, dialog)
}

const handlePointerUp = (event) => {
  const dialog = dialogRef.value
  if (props.loading || !dialog || (typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype)) return
  const releasedOutside = isPointerOutsideDialog(event, dialog)
  if (pressedOutside && releasedOutside) {
    closeDialog('cancel')
  }
  pressedOutside = false
}

onMounted(() => {
  if (props.open) openDialog()
})

onBeforeUnmount(() => {
  if (dialogRef.value?.open) dialogRef.value.close()
})

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      openDialog()
    } else {
      closeDialog('')
    }
  },
  { flush: 'post' },
)
</script>

<style scoped>
.confirm-dialog {
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(calc(100vw - 32px), 388px);
  max-height: calc(100dvh - 32px);
  padding: 0;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  background: #ffffff;
  color: #0f172a;
  box-shadow: 0 20px 50px rgba(15, 23, 42, 0.16), 0 4px 12px rgba(15, 23, 42, 0.05);
  box-sizing: border-box;
  overflow-y: auto;
}

.confirm-dialog:modal {
  overscroll-behavior: contain;
}

.confirm-dialog::backdrop {
  overflow: hidden;
  overscroll-behavior: contain;
  backdrop-filter: blur(3px);
}

.confirm-dialog-card {
  position: relative;
  padding: 28px 24px 24px;
  text-align: center;
}

.confirm-dialog-close {
  position: absolute;
  top: 14px;
  right: 14px;
  display: inline-grid;
  place-items: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: #94a3b8;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.confirm-dialog-close:hover {
  background: #f1f5f9;
  color: #0f172a;
}

.confirm-dialog-icon {
  display: inline-grid;
  place-items: center;
  width: 48px;
  height: 48px;
  margin: 0 auto 14px;
  border: 1px solid rgba(220, 38, 38, 0.14);
  border-radius: 50%;
  background: #fef2f2;
  color: #dc2626;
}

.confirm-dialog-title {
  margin: 0;
  color: #0f172a;
  font-size: 18px;
  font-weight: 600;
  line-height: 1.35;
  letter-spacing: -0.015em;
}

.confirm-dialog-close:focus:not(:focus-visible),
.confirm-dialog-actions button:focus:not(:focus-visible) {
  outline: none;
}

.confirm-dialog-close:focus-visible {
  outline: 2px solid rgba(15, 23, 42, 0.28);
  outline-offset: 2px;
}

.confirm-dialog-message {
  margin: 8px auto 0;
  max-width: 310px;
  color: #64748b;
  font-size: 13.5px;
  line-height: 1.55;
  overflow-wrap: anywhere;
}

.confirm-dialog-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-top: 24px;
}

.confirm-dialog-actions button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 40px;
  padding: 0 16px;
  border-radius: 10px;
  font: inherit;
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease, opacity 0.15s ease;
}

.confirm-dialog-cancel {
  border: 1px solid #e2e8f0;
  background: #ffffff;
  color: #334155;
  font-weight: 550;
}

.confirm-dialog-cancel:hover:not(:disabled) {
  border-color: #cbd5e1;
  background: #f8fafc;
  color: #0f172a;
}

.confirm-dialog-cancel:disabled,
.confirm-dialog-close:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.confirm-dialog-cancel:focus-visible {
  outline: none;
  border-color: #94a3b8;
  box-shadow: 0 0 0 3px rgba(148, 163, 184, 0.22);
}

.confirm-dialog-confirm {
  border: 1px solid #dc2626;
  background: #dc2626;
  color: #ffffff;
  font-weight: 600;
}

.confirm-dialog-confirm:hover:not(:disabled) {
  border-color: #b91c1c;
  background: #b91c1c;
}

.confirm-dialog-confirm:active:not(:disabled) {
  border-color: #991b1b;
  background: #991b1b;
}

.confirm-dialog-confirm:disabled {
  opacity: 0.9;
  cursor: wait;
}

.confirm-dialog-confirm:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.24);
}

.confirm-dialog-spinner {
  width: 15px;
  height: 15px;
  border: 2px solid rgba(255, 255, 255, 0.35);
  border-top-color: #ffffff;
  border-radius: 50%;
  flex-shrink: 0;
  animation: confirm-dialog-spin 0.65s linear infinite;
}

@keyframes confirm-dialog-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .confirm-dialog-spinner {
    animation-duration: 1.4s;
  }
}
</style>

<style>
dialog.confirm-dialog {
  opacity: 0;
  transition-property: opacity, transform, display, overlay;
  transition-duration: 0.18s;
  transition-timing-function: ease-out;
  transition-behavior: allow-discrete;
}

@media (prefers-reduced-motion: no-preference) {
  dialog.confirm-dialog {
    transform: translateY(6px) scale(0.98);
  }
}

dialog.confirm-dialog[open]:where(:not([data-closing])) {
  opacity: 1;

  @starting-style {
    opacity: 0;
  }

  @media (prefers-reduced-motion: no-preference) {
    transform: translateY(0) scale(1);

    @starting-style {
      transform: translateY(6px) scale(0.98);
    }
  }
}

dialog.confirm-dialog::backdrop {
  background-color: rgba(15, 23, 42, 0);
  transition-property: background-color, display, overlay;
  transition-duration: 0.18s;
  transition-timing-function: ease-out;
  transition-behavior: allow-discrete;
}

dialog.confirm-dialog[open]:where(:not([data-closing]))::backdrop {
  background-color: rgba(15, 23, 42, 0.45);

  @starting-style {
    background-color: rgba(15, 23, 42, 0);
  }
}

@media (prefers-reduced-motion: reduce) {
  dialog.confirm-dialog,
  dialog.confirm-dialog::backdrop {
    transition-duration: 0.1s;
  }
}
</style>

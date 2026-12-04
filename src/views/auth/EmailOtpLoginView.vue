<template>
  <div class="auth-page auth-page--split">
    <AuthShowcase />

    <section class="auth-panel">
      <form class="auth-form email-otp-form" @submit.prevent="verifyOtp">
        <div class="auth-form-logo">
          <BrandMark />
        </div>

        <h1>Check your email</h1>
        <p class="lead">Enter the 6-character sign-in code sent to</p>

        <div class="email-otp-recipient">
          <IconMail :size="14" stroke-width="1.9" aria-hidden="true" />
          <span>{{ email || 'your email address' }}</span>
        </div>

        <div v-if="formError" class="auth-error" role="alert" aria-live="polite">
          {{ formError }}
        </div>
        <div v-if="message" class="auth-success" role="status" aria-live="polite">
          {{ message }}
        </div>

        <fieldset class="otp-fieldset">
          <legend class="visually-hidden">Verification code</legend>
          <div class="otp-label-row" aria-hidden="true">
            <span class="otp-label-text">Verification code</span>
            <span class="otp-format-hint">6 characters</span>
          </div>

          <div class="otp-cells" @paste.prevent="handleOtpPaste">
            <input
              v-for="(_, index) in otpCells"
              :key="index"
              :ref="(el) => setOtpCellRef(el, index)"
              :value="otpCells[index]"
              type="text"
              inputmode="text"
              autocapitalize="characters"
              spellcheck="false"
              maxlength="1"
              :autocomplete="index === 0 ? 'one-time-code' : 'off'"
              :autofocus="index === 0"
              :enterkeyhint="index === OTP_LENGTH - 1 ? 'done' : 'next'"
              :aria-label="`Verification code character ${index + 1} of ${OTP_LENGTH}`"
              :aria-invalid="Boolean(otpError)"
              :aria-describedby="otpError ? 'email-login-otp-error' : undefined"
              class="otp-cell"
              :class="{ 'is-filled': Boolean(otpCells[index]), 'input-invalid': Boolean(otpError) }"
              @input="handleCellInput($event, index)"
              @keydown="handleCellKeydown($event, index)"
              @focus="handleCellFocus"
            />
          </div>

          <small v-if="otpError" id="email-login-otp-error" class="field-error" role="alert">
            {{ otpError }}
          </small>
        </fieldset>

        <button
          class="auth-submit"
          type="submit"
          :disabled="auth.loading || isSubmitting || isResending"
          :aria-busy="(auth.loading || isSubmitting) ? 'true' : undefined"
        >
          <span v-if="auth.loading || isSubmitting" class="btn-loading-spinner" aria-hidden="true"></span>
          <span>{{ auth.loading || isSubmitting ? 'Verifying…' : 'Verify & sign in' }}</span>
        </button>

        <div class="email-otp-actions">
          <button
            class="otp-action-btn"
            type="button"
            :disabled="isSubmitting || isResending || resendCooldown > 0"
            :aria-busy="isResending ? 'true' : undefined"
            @click="resendLink"
          >
            <span v-if="isResending" class="btn-loading-spinner btn-loading-spinner--sm" aria-hidden="true"></span>
            <span>{{ resendCooldown > 0 ? `Resend code (${resendCooldown}s)` : (isResending ? 'Sending…' : 'Resend code') }}</span>
          </button>
          <span class="email-otp-sep" aria-hidden="true">·</span>
          <RouterLink class="otp-action-link" to="/login">Use a different email</RouterLink>
        </div>

        <p class="email-otp-hint">
          Prefer one click? Open your inbox and select <strong>Sign in to KAIRO</strong>.
        </p>
      </form>
    </section>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { IconMail } from '@tabler/icons-vue'
import BrandMark from '@/components/branding/BrandMark.vue'
import AuthShowcase from '@/components/auth/AuthShowcase.vue'
import { isInternalRedirect } from '@/app/router'
import { api, ApiError } from '@/services/api'
import { useAuthStore } from '@/stores/auth'

const OTP_LENGTH = 6
const RESEND_COOLDOWN_SECONDS = 30

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const email = ref(String(route.query.email || '').trim().toLowerCase())
const otpCells = ref(Array(OTP_LENGTH).fill(''))
const otpCellRefs = ref([])
const otpError = ref('')
const formError = ref('')
const message = ref('')
const isSubmitting = ref(false)
const isResending = ref(false)
const resendCooldown = ref(0)
let cooldownTimer = null

const otpCode = computed(() => otpCells.value.join('').trim().toUpperCase())

const setOtpCellRef = (el, index) => {
  if (el) otpCellRefs.value[index] = el
}

const focusCell = (index) => {
  nextTick(() => {
    const target = otpCellRefs.value[index]
    if (target) {
      target.focus()
      target.select?.()
    }
  })
}

const applyOtpString = (raw, startIndex = 0) => {
  const cleaned = String(raw || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase()
  if (!cleaned) return
  otpError.value = ''

  const next = [...otpCells.value]
  const start = cleaned.length >= OTP_LENGTH ? 0 : startIndex
  let cursor = start

  for (const ch of cleaned) {
    if (cursor >= OTP_LENGTH) break
    next[cursor] = ch
    cursor += 1
  }

  otpCells.value = next
  focusCell(Math.min(cursor, OTP_LENGTH - 1))
}

const handleCellInput = (event, index) => {
  const raw = event.target.value
  const cleaned = String(raw || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase()
  otpError.value = ''

  if (!cleaned) {
    const next = [...otpCells.value]
    next[index] = ''
    otpCells.value = next
    event.target.value = ''
    return
  }

  if (cleaned.length > 1) {
    applyOtpString(cleaned, index)
    return
  }

  const next = [...otpCells.value]
  next[index] = cleaned
  otpCells.value = next
  event.target.value = cleaned

  if (index < OTP_LENGTH - 1) {
    focusCell(index + 1)
  }
}

const handleCellKeydown = (event, index) => {
  if (event.key === 'Backspace') {
    otpError.value = ''
    if (otpCells.value[index]) {
      const next = [...otpCells.value]
      next[index] = ''
      otpCells.value = next
      return
    }
    if (index > 0) {
      event.preventDefault()
      const next = [...otpCells.value]
      next[index - 1] = ''
      otpCells.value = next
      focusCell(index - 1)
    }
    return
  }

  if (event.key === 'ArrowLeft' && index > 0) {
    event.preventDefault()
    focusCell(index - 1)
  } else if (event.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
    event.preventDefault()
    focusCell(index + 1)
  }
}

const handleCellFocus = (event) => {
  event.target.select?.()
}

const handleOtpPaste = (event) => {
  const pasted = event.clipboardData?.getData('text') || ''
  if (!pasted) return
  const activeIndex = Math.max(0, otpCellRefs.value.indexOf(document.activeElement))
  applyOtpString(pasted, activeIndex)
}

const clearOtpCells = () => {
  otpCells.value = Array(OTP_LENGTH).fill('')
  focusCell(0)
}

const startResendCooldown = () => {
  if (cooldownTimer) clearInterval(cooldownTimer)
  resendCooldown.value = RESEND_COOLDOWN_SECONDS
  cooldownTimer = window.setInterval(() => {
    resendCooldown.value -= 1
    if (resendCooldown.value <= 0) {
      clearInterval(cooldownTimer)
      cooldownTimer = null
    }
  }, 1000)
}

onMounted(() => {
  focusCell(0)
})

onBeforeUnmount(() => {
  if (cooldownTimer) clearInterval(cooldownTimer)
})

const verifyOtp = async () => {
  formError.value = ''
  message.value = ''
  otpError.value = ''

  if (!email.value) {
    formError.value = 'Your email address is missing. Please return to sign in.'
    return
  }

  const code = otpCode.value
  if (!/^[A-Za-z0-9]{6}$/.test(code)) {
    otpError.value = 'Please enter all 6 characters from your verification email.'
    const firstEmpty = otpCells.value.findIndex((cell) => !cell)
    focusCell(firstEmpty >= 0 ? firstEmpty : 0)
    return
  }

  isSubmitting.value = true
  try {
    await auth.loginWithEmailOtp({ email: email.value, otp: code })
    const redirect = String(route.query.redirect || '')
    router.replace(isInternalRedirect(redirect) ? redirect : { name: 'chat' })
  } catch (error) {
    otpError.value = error instanceof ApiError ? error.message : 'The verification code is invalid or expired.'
  } finally {
    isSubmitting.value = false
  }
}

const resendLink = async () => {
  if (resendCooldown.value > 0 || isResending.value) return
  formError.value = ''
  message.value = ''
  otpError.value = ''

  if (!email.value) {
    formError.value = 'Your email address is missing. Please return to sign in.'
    return
  }

  isResending.value = true
  try {
    await api.requestEmailLogin(email.value)
    clearOtpCells()
    message.value = 'A fresh 6-character code and sign-in button have been sent to your email.'
    startResendCooldown()
  } catch (error) {
    formError.value = error instanceof ApiError ? error.message : 'Unable to send a new sign-in email.'
  } finally {
    isResending.value = false
  }
}
</script>

<style scoped>
.email-otp-form {
  width: min(390px, 100%);
}

.email-otp-form .lead {
  margin-bottom: 12px;
}

.email-otp-recipient {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  max-width: 100%;
  margin: 0 auto 22px;
  padding: 6px 13px;
  border: 1px solid #e2e8f0;
  border-radius: 999px;
  color: #0f172a;
  background: #f8fafc;
  font-size: 13px;
  font-weight: 550;
}

.email-otp-form :deep(.auth-form-logo) {
  display: flex;
  justify-content: center;
}

.email-otp-form {
  display: flex;
  flex-direction: column;
}

.email-otp-recipient span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.otp-fieldset {
  margin: 0;
  padding: 0;
  border: 0;
  min-width: 0;
}

.otp-label-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  margin-bottom: 8px;
}

.otp-label-text {
  color: #111827;
  font-size: 13px;
  font-weight: 550;
  white-space: nowrap;
}

.otp-format-hint {
  color: #94a3b8;
  font-size: 11.5px;
  font-weight: 500;
  white-space: nowrap;
  flex-shrink: 0;
}

.otp-cells {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 8px;
  width: 100%;
}

.otp-cell {
  width: 100%;
  height: 52px;
  padding: 0;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  color: #0f172a;
  background: #ffffff;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 19px;
  font-weight: 650;
  text-align: center;
  text-transform: uppercase;
  outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
}

.otp-cell.is-filled {
  border-color: #cbd5e1;
  background: #fcfcfd;
}

.otp-cell:focus {
  border-color: #111827;
  box-shadow: 0 0 0 3px rgba(17, 24, 39, 0.08);
}

.otp-cell.input-invalid {
  border-color: #ef4444;
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.08);
}

.email-otp-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-top: 16px;
}

.otp-action-btn,
.otp-action-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0;
  border: 0;
  background: transparent;
  color: #475569;
  font: inherit;
  font-size: 13px;
  font-weight: 550;
  text-decoration: none;
  cursor: pointer;
  transition: color 0.15s ease;
}

.otp-action-btn:hover:not(:disabled),
.otp-action-link:hover {
  color: #0f172a;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.otp-action-btn:disabled {
  color: #94a3b8;
  cursor: not-allowed;
}

.email-otp-sep {
  color: #cbd5e1;
  font-size: 14px;
  line-height: 1;
}

.email-otp-hint {
  margin: 18px 0 0;
  padding-top: 14px;
  border-top: 1px solid #f1f5f9;
  color: #64748b;
  font-size: 12px;
  line-height: 1.5;
  text-align: center;
}

.email-otp-hint strong {
  color: #334155;
  font-weight: 600;
}
</style>

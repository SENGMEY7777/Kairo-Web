<template>
  <div class="auth-page auth-page--split" :class="{ 'auth-page--recovery': isPasswordRecovery }">
    <aside class="auth-showcase" aria-label="KAIRO Workspace overview">
      <div class="auth-orb auth-orb--blue" aria-hidden="true"></div>
      <div class="auth-orb auth-orb--glass-lg" aria-hidden="true"></div>
      <div class="auth-orb auth-orb--glass-sm" aria-hidden="true"></div>
      <div class="auth-orb auth-orb--edge" aria-hidden="true"></div>

      <div class="auth-showcase-brand">
        <BrandMark />
        <span>KAIRO</span>
      </div>

      <div class="auth-showcase-bottom">
        <div class="auth-showcase-copy">
          <h2>Build reliable workflows, one step at a time</h2>
          <p>
            Your workspace, code context, and chats stay protected.<br />
            Approve tool execution and file edits before changes apply.<br />
            Monitor workflow runs, artifacts, and usage anytime.
          </p>
        </div>

        <div class="auth-showcase-pill">
          <div class="auth-pill-badges" aria-hidden="true">
            <span class="auth-pill-badge auth-pill-badge--kairo">
              <img :src="logoKairoUrl" alt="" />
            </span>
            <span class="auth-pill-badge auth-pill-badge--chat">
              <IconMessageCircle2 :size="15" stroke-width="2" />
            </span>
            <span class="auth-pill-badge auth-pill-badge--dag">
              <IconGitFork :size="15" stroke-width="2" />
            </span>
          </div>
          <div class="auth-pill-text">
            <strong>KAIRO AI Workspace</strong>
            <span>Real-time chat, file analysis, and governed workflows.</span>
          </div>
        </div>
      </div>
    </aside>

    <section class="auth-panel">
      <form class="auth-form" @submit.prevent="submit">
        <div class="auth-form-logo">
          <BrandMark />
        </div>
        <h1>{{ isOtpStep ? 'Enter verification code' : isForgotPasswordStep ? 'Choose a new password' : isForgot ? 'Forgot your password?' : isReset ? 'Choose a new password' : 'Welcome to KAIRO' }}</h1>
        <p class="lead">
          {{ isOtpStep
            ? 'Enter the 6-character code sent to your email address.'
            : isForgotPasswordStep
              ? 'Create a new password with at least 8 characters, including uppercase, lowercase, number, and symbol.'
              : isForgot
                ? 'Enter your email and we will send a verification code if an account exists.'
                : isReset
                  ? 'Create a new password with at least 8 characters, including uppercase, lowercase, number, and symbol.'
                  : 'Sign in to your account to get started' }}
        </p>

        <div v-if="(formError || auth.authError) && countdownSeconds > 0" class="auth-error countdown-box" role="status" aria-live="polite">
          <IconClock :size="15" class="countdown-icon" />
          <span>Too many authentication attempts. Please try again in <strong>{{ formatCountdown(countdownSeconds) }}</strong>.</span>
        </div>
        <div v-else-if="formError || auth.authError" class="auth-error" role="alert" aria-live="polite">
          {{ formError || auth.authError }}
        </div>
        <div v-if="verificationMessage" class="auth-success" role="status" aria-live="polite">
          {{ verificationMessage }}
        </div>

        <div v-if="passwordResetCompleted" class="reset-complete">
          <RouterLink class="auth-submit reset-link-button" to="/login">Back to sign in</RouterLink>
        </div>

        <template v-else>
          <div v-if="!isPasswordRecovery" class="oauth-stack">
            <a class="oauth-button" :href="`${apiBaseUrl}/developer/auth/google`">
              <OAuthProviderIcon provider="google" :size="18" />
              <span>Continue with Google</span>
            </a>
            <a class="oauth-button" :href="`${apiBaseUrl}/developer/auth/github`">
              <OAuthProviderIcon provider="github" :size="18" />
              <span>Continue with GitHub</span>
            </a>
          </div>

          <div v-if="!isPasswordRecovery" class="oauth-divider">
            <span>Or</span>
          </div>

          <div v-if="!isReset && !isOtpStep && !isForgotPasswordStep" class="field">
            <label for="email">Email</label>
            <input
              id="email"
              v-model="email"
              name="email"
              required
              type="email"
              autocomplete="email"
              spellcheck="false"
              enterkeyhint="done"
              placeholder="Enter your email"
              :aria-invalid="Boolean(emailError)"
              aria-describedby="email-error"
              :class="{ 'input-invalid': emailError }"
            />
            <small v-if="emailError" id="email-error" class="field-error">{{ emailError }}</small>
          </div>

          <div v-if="emailLinkSent && !isPasswordRecovery" class="email-link-sent" role="status" aria-live="polite">
            <strong>Check your email</strong>
            <span>We sent a secure KAIRO sign-in link to <b>{{ email }}</b>.</span>
          </div>

          <div v-if="isOtpStep" class="otp-email-note">
            Code sent to <strong>{{ email }}</strong>
          </div>

          <div v-if="isOtpStep" class="field" style="margin-top: 12px">
            <label for="otp">Verification code</label>
            <input
              id="otp"
              v-model="otp"
              name="otp"
              required
              inputmode="text"
              autocomplete="one-time-code"
              maxlength="6"
              enterkeyhint="done"
              placeholder="ABC123"
              :aria-invalid="Boolean(otpError)"
              aria-describedby="otp-error"
              :class="{ 'input-invalid': otpError }"
            />
            <small v-if="otpError" id="otp-error" class="field-error">{{ otpError }}</small>
          </div>

          <div v-if="isReset || isForgotPasswordStep" class="field" style="margin-top: 12px">
            <label for="password">New password</label>
            <div class="password-input">
              <input
                id="password"
                v-model="password"
                name="password"
                required
                :type="showPassword ? 'text' : 'password'"
                autocomplete="new-password"
                enterkeyhint="next"
                placeholder="Enter new password"
                :aria-invalid="Boolean(passwordError)"
                aria-describedby="password-error"
                :class="{ 'input-invalid': passwordError }"
              />
              <button type="button" :aria-label="showPassword ? 'Hide password' : 'Show password'" @click="showPassword = !showPassword">
                {{ showPassword ? 'Hide' : 'Show' }}
              </button>
            </div>
            <small v-if="passwordError" id="password-error" class="field-error">{{ passwordError }}</small>
          </div>

          <div v-if="isReset || isForgotPasswordStep" class="field" style="margin-top: 12px">
            <label for="confirm">Confirm password</label>
            <input
              id="confirm"
              v-model="confirmPassword"
              name="confirm-password"
              required
              type="password"
              autocomplete="new-password"
              enterkeyhint="done"
              placeholder="Confirm your password"
              :aria-invalid="Boolean(confirmPasswordError)"
              aria-describedby="confirm-password-error"
              :class="{ 'input-invalid': confirmPasswordError }"
            />
            <small v-if="confirmPasswordError" id="confirm-password-error" class="field-error">{{ confirmPasswordError }}</small>
          </div>

          <div v-if="isOtpStep" class="otp-actions">
            <button class="text-btn" type="button" :disabled="isSubmitting" @click="useDifferentEmail">Use a different email</button>
            <button class="text-btn" type="button" :disabled="isSubmitting" @click="requestOtp">Resend code</button>
          </div>

          <button class="auth-submit" type="submit" :disabled="auth.loading || isSubmitting || countdownSeconds > 0">
            {{ auth.loading || isSubmitting ? 'Please wait…' : (countdownSeconds > 0 ? `Try again in ${formatCountdown(countdownSeconds)}` : (isOtpStep ? 'Verify code' : isForgotPasswordStep ? 'Reset password' : isForgot ? 'Send verification code' : isReset ? 'Reset password' : emailLinkSent ? 'Send link again' : 'Continue')) }}
          </button>
        </template>

        <p v-if="isPasswordRecovery" class="auth-switch">
          Remembered your credentials?
          <RouterLink to="/login">Back to sign in</RouterLink>
        </p>

        <p class="auth-legal-note">
          Secure authentication for your KAIRO workspace —
          <RouterLink to="/chat">Return to KAIRO Chat</RouterLink>
        </p>
      </form>
    </section>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { IconClock, IconMessageCircle2, IconGitFork } from '@tabler/icons-vue'
import logoKairoUrl from '@/assets/logo-kairo.png'
import BrandMark from '@/components/branding/BrandMark.vue'
import OAuthProviderIcon from '@/components/auth/OAuthProviderIcon.vue'
import { api, apiBaseUrl, ApiError } from '@/services/api'
import { useAuthStore } from '@/stores/auth'

const props = defineProps({
  mode: { type: String, default: 'login' },
})

const route = useRoute()
const auth = useAuthStore()

const email = ref(String(route.query.email || ''))
const password = ref('')
const confirmPassword = ref('')
const showPassword = ref(false)
const verificationMessage = ref('')
const formError = ref('')
const emailError = ref('')
const passwordError = ref('')
const confirmPasswordError = ref('')
const otp = ref('')
const otpError = ref('')
const otpResetToken = ref('')
const recoveryStep = ref('email')
const isSubmitting = ref(false)
const passwordResetCompleted = ref(false)
const emailLinkSent = ref(false)

const countdownSeconds = ref(0)
let countdownTimer = null

const startCountdown = (seconds = 900) => {
  if (countdownTimer) clearInterval(countdownTimer)
  countdownSeconds.value = Math.max(1, Math.round(seconds))
  countdownTimer = setInterval(() => {
    countdownSeconds.value -= 1
    if (countdownSeconds.value <= 0) {
      clearInterval(countdownTimer)
      countdownTimer = null
      formError.value = ''
      auth.resetError()
    }
  }, 1000)
}

const formatCountdown = (totalSeconds) => {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  if (m > 0) {
    return `${m}m ${s < 10 ? '0' : ''}${s}s`
  }
  return `${s}s`
}

const parseSecondsFromText = (text) => {
  if (!text || typeof text !== 'string') return null
  const match = text.match(/(\d+)\s*(?:seconds?|secs?|s)\b/i)
  if (match) return Number.parseInt(match[1], 10)
  return null
}

watch(
  () => formError.value || auth.authError,
  (newVal) => {
    if (newVal && (newVal.includes('Too many authentication attempts') || newVal.includes('rate limit'))) {
      if (countdownSeconds.value <= 0) {
        const parsed = parseSecondsFromText(newVal)
        startCountdown(parsed || 900)
      }
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  if (countdownTimer) clearInterval(countdownTimer)
})

const isForgot = computed(() => props.mode === 'forgot')
const isReset = computed(() => props.mode === 'reset')
const isOtpStep = computed(() => isForgot.value && recoveryStep.value === 'otp')
const isForgotPasswordStep = computed(() => isForgot.value && recoveryStep.value === 'password')
const isPasswordRecovery = computed(() => isForgot.value || isReset.value)
const resetToken = computed(() => String(route.query.token || route.query.reset_token || '').trim())

const passwordPolicy = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,128}$/

const validatePasswordField = () => {
  if (!isReset.value && !isForgotPasswordStep.value) return true

  passwordError.value = passwordPolicy.test(password.value)
    ? ''
    : 'Password must be 8–128 characters and include uppercase, lowercase, number, and one of @$!%*?&.'

  return !passwordError.value
}

const validateForm = () => {
  emailError.value = ''
  passwordError.value = ''
  confirmPasswordError.value = ''
  otpError.value = ''

  if (!isReset.value && !isForgotPasswordStep.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) {
    emailError.value = 'Please enter a valid email address.'
  }

  if (isReset.value || isForgotPasswordStep.value) validatePasswordField()

  if ((isReset.value || isForgotPasswordStep.value) && password.value !== confirmPassword.value) {
    confirmPasswordError.value = 'Passwords do not match.'
  }

  if (isOtpStep.value && !/^[A-Za-z0-9]{6}$/.test(otp.value.trim())) {
    otpError.value = 'Enter the 6-character verification code.'
  }

  return !emailError.value && !passwordError.value && !confirmPasswordError.value && !otpError.value
}

const requestOtp = async () => {
  email.value = email.value.trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) {
    emailError.value = 'Please enter a valid email address.'
    return
  }

  formError.value = ''
  verificationMessage.value = ''
  isSubmitting.value = true
  try {
    await api.sendPasswordResetOtp({ email: email.value })
    recoveryStep.value = 'otp'
    otp.value = ''
    verificationMessage.value = 'If an account exists for this email, a verification code will be sent shortly.'
  } catch (error) {
    if (error?.status === 429 || error?.retryAfter) {
      startCountdown(error.retryAfter || parseSecondsFromText(error.message) || 300)
    }
    formError.value = error instanceof ApiError ? error.message : 'Unable to send the verification code.'
  } finally {
    isSubmitting.value = false
  }
}

const verifyOtp = async () => {
  formError.value = ''
  verificationMessage.value = ''
  otp.value = otp.value.trim()
  if (!/^[A-Za-z0-9]{6}$/.test(otp.value)) {
    otpError.value = 'Enter the 6-character verification code.'
    return
  }

  isSubmitting.value = true
  try {
    const response = await api.verifyPasswordResetOtp({ email: email.value, otp: otp.value })
    const data = response?.data || response || {}
    otpResetToken.value = data.reset_token || data.resetToken || ''
    if (!otpResetToken.value) {
      throw new Error('The verification code was accepted, but no reset token was returned.')
    }
    recoveryStep.value = 'password'
    verificationMessage.value = 'Code verified. Choose a new password.'
  } catch (error) {
    formError.value = error instanceof ApiError ? error.message : 'The verification code is invalid or expired.'
  } finally {
    isSubmitting.value = false
  }
}

const completePasswordReset = async (token) => {
  if (!token) {
    formError.value = 'This password reset session is missing its token. Please request a new code.'
    return
  }

  isSubmitting.value = true
  try {
    await api.resetPassword({
      token,
      password: password.value,
      confirm_password: confirmPassword.value,
    })
    passwordResetCompleted.value = true
    verificationMessage.value = 'Password reset successfully. You can sign in with your new password.'
    password.value = ''
    confirmPassword.value = ''
  } catch (error) {
    formError.value = error instanceof ApiError ? error.message : 'Unable to reset your password.'
  } finally {
    isSubmitting.value = false
  }
}

const useDifferentEmail = () => {
  recoveryStep.value = 'email'
  otp.value = ''
  otpResetToken.value = ''
  verificationMessage.value = ''
  formError.value = ''
}

const submit = async () => {
  if (countdownSeconds.value > 0) return
  formError.value = ''
  verificationMessage.value = ''
  auth.resetError()
  email.value = email.value.trim()

  if (!validateForm()) return

  if (isForgot.value && recoveryStep.value === 'email') {
    await requestOtp()
    return
  }

  if (isOtpStep.value) {
    await verifyOtp()
    return
  }

  if (isForgotPasswordStep.value) {
    await completePasswordReset(otpResetToken.value)
    return
  }

  if (isReset.value) {
    await completePasswordReset(resetToken.value)
    return
  }

  isSubmitting.value = true
  try {
    await api.requestEmailLogin(email.value)
    emailLinkSent.value = true
    verificationMessage.value = 'If an account exists for this email, a secure sign-in link will be sent shortly.'
  } catch (error) {
    if (error?.status === 429 || error?.retryAfter) {
      startCountdown(error.retryAfter || parseSecondsFromText(error.message) || 900)
    }
    formError.value = error instanceof ApiError ? error.message : 'Unable to send the sign-in link.'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<style scoped>
.auth-showcase {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 0;
  padding: 28px;
  border: 1px solid #e6ecf7;
  border-radius: 20px;
  background: linear-gradient(160deg, #fafcff 0%, #eff4ff 48%, #dce7ff 100%);
  overflow: hidden;
}

.auth-orb {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
}

.auth-orb--blue {
  top: 28%;
  right: 2%;
  width: 156px;
  height: 156px;
  background: radial-gradient(circle at 35% 30%, #93c5fd 0%, #3b82f6 58%, #2563eb 100%);
  filter: blur(2px);
  opacity: 0.9;
}

.auth-orb--glass-lg {
  top: -120px;
  right: -70px;
  width: 470px;
  height: 470px;
  border: 1px solid rgba(255, 255, 255, 0.88);
  background: radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.85) 0%, rgba(241, 245, 255, 0.45) 68%, rgba(219, 234, 254, 0.35) 100%);
  backdrop-filter: blur(18px);
}

.auth-orb--glass-sm {
  bottom: -90px;
  right: -130px;
  width: 440px;
  height: 440px;
  border: 1px solid rgba(255, 255, 255, 0.82);
  background: radial-gradient(circle at 28% 28%, rgba(255, 255, 255, 0.72) 0%, rgba(235, 243, 255, 0.35) 65%, rgba(191, 219, 254, 0.3) 100%);
  backdrop-filter: blur(22px);
}

.auth-orb--edge {
  bottom: 24%;
  left: -34px;
  width: 68px;
  height: 68px;
  background: radial-gradient(circle at 70% 35%, #60a5fa 0%, #2563eb 78%);
  filter: blur(2px);
  opacity: 0.75;
}

.auth-showcase-brand {
  position: relative;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: #0f172a;
  font-size: 16px;
  font-weight: 750;
  letter-spacing: -0.03em;
}

.auth-showcase-bottom {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.auth-showcase-copy h2 {
  margin: 0 0 10px;
  color: #0f172a;
  font-size: clamp(20px, 2vw, 24px);
  font-weight: 650;
  line-height: 1.25;
  letter-spacing: -0.025em;
}

.auth-showcase-copy p {
  margin: 0;
  color: #475569;
  font-size: 13.5px;
  line-height: 1.65;
}

.auth-showcase-pill {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid rgba(255, 255, 255, 0.85);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.56);
  backdrop-filter: blur(14px);
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
}

.auth-pill-badges {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}

.auth-pill-badge {
  display: inline-grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border: 2px solid #ffffff;
  border-radius: 50%;
  overflow: hidden;
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08);
}

.auth-pill-badge + .auth-pill-badge {
  margin-left: -8px;
}

.auth-pill-badge--kairo {
  background: #09090b;
}

.auth-pill-badge--kairo img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.auth-pill-badge--chat {
  color: #4f46e5;
  background: #eef2ff;
}

.auth-pill-badge--dag {
  color: #0f172a;
  background: #e2e8f0;
}

.auth-pill-text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.auth-pill-text strong {
  color: #0f172a;
  font-size: 13px;
  font-weight: 650;
  line-height: 1.3;
}

.auth-pill-text span {
  color: #64748b;
  font-size: 12px;
  line-height: 1.35;
}

.auth-form-logo {
  display: flex;
  justify-content: center;
  margin-bottom: 14px;
}

.auth-panel .field {
  margin-top: 0;
}

.oauth-stack {
  display: grid;
  gap: 10px;
}

.oauth-button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 44px;
  padding: 0 16px;
  border: 1px solid transparent;
  border-radius: 10px;
  color: #111827;
  background: #f3f4f6;
  font-size: 13.5px;
  font-weight: 550;
  text-decoration: none;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.oauth-button:hover {
  border-color: #e5e7eb;
  background: #eaecef;
}

.oauth-divider {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 18px 0;
  color: #94a3b8;
  font-size: 12px;
  font-weight: 500;
}

.oauth-divider::before,
.oauth-divider::after {
  content: '';
  height: 1px;
  flex: 1;
  background: #e5e7eb;
}

.reset-complete {
  display: grid;
  gap: 14px;
}

.reset-link-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
}

.otp-email-note {
  margin-top: 12px;
  color: #64748b;
  font-size: 13px;
  line-height: 1.5;
}

.otp-email-note strong {
  color: #1e293b;
  font-weight: 700;
}

.otp-actions {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-top: 12px;
}

.text-btn {
  padding: 0;
  color: #4f46e5;
  background: transparent;
  font-size: 12px;
  font-weight: 650;
}

.text-btn:hover {
  text-decoration: underline;
}

.text-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.password-input {
  display: flex;
  align-items: center;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #ffffff;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.password-input:focus-within {
  border-color: #111827;
  box-shadow: 0 0 0 3px rgba(17, 24, 39, 0.08);
}

.auth-form .password-input input {
  min-width: 0;
  flex: 1;
  border: 0;
  background: transparent;
  box-shadow: none;
}

.auth-form .password-input input:focus {
  border: 0;
  box-shadow: none;
}

.password-input button {
  padding: 10px 12px;
  color: #4b5563;
  background: transparent;
  font-size: 11.5px;
  font-weight: 650;
  cursor: pointer;
}

.password-input button:hover {
  color: #111827;
}

.auth-form input.input-invalid {
  border-color: #ef4444;
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.08);
}

.field-error {
  display: block;
  margin-top: 5px;
  color: #dc2626;
  font-size: 11.5px;
  line-height: 1.4;
}

.countdown-box {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #fff1f2;
  border-color: #fecdd3;
  color: #be123c;
  font-weight: 500;
  line-height: 1.45;
}

.countdown-icon {
  flex-shrink: 0;
  color: #e11d48;
}

.countdown-box strong {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: #9f1239;
}

.auth-legal-note {
  margin: 14px 0 0;
  color: #64748b;
  font-size: 11.5px;
  line-height: 1.5;
  text-align: center;
}

.auth-legal-note a {
  color: #2563eb;
  font-weight: 550;
  text-decoration: none;
}

.auth-legal-note a:hover {
  text-decoration: underline;
}

.auth-submit:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

@media (max-width: 900px) {
  .auth-showcase {
    display: none;
  }
}
</style>
